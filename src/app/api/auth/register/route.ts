import { NextResponse, type NextRequest } from 'next/server';
import { getFirebaseAdminAuth, getFirebaseAdminFirestore } from '@/lib/firebase/admin';
import { registerProfileSchema } from '@/lib/validations/auth';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const parsed = registerProfileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Check the registration details and try again.' }, { status: 400 });
  }

  try {
    const { idToken, ...profile } = parsed.data;
    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifyIdToken(idToken);
    const user = await adminAuth.getUser(decoded.uid);
    const existingRole = user.customClaims?.role;

    // Public registration may choose author or reviewer; elevated staff roles are never accepted here.
    if (!existingRole) {
      await adminAuth.setCustomUserClaims(decoded.uid, { ...user.customClaims, role: profile.requestedRole });
    }

    const now = Date.now();
    const profileRecord = {
      name: profile.name,
      username: profile.username,
      email: decoded.email?.toLowerCase() ?? null,
      affiliation: profile.affiliation,
      country: profile.country,
      selectedJournal: profile.selectedJournal,
      requestedRole: existingRole ?? profile.requestedRole,
      roles: profile.roles,
      interests: profile.interests,
      issueNotifications: profile.issueNotifications,
      journalPrivacyConsent: profile.journalPrivacyConsent,
      termsAcceptedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const userDocument = getFirebaseAdminFirestore().collection('users').doc(decoded.uid);
    const existingDocument = await userDocument.get();
    const existingProfile = existingDocument.data()?.profile;
    const existingCreatedAt = existingProfile && typeof existingProfile.createdAt === 'number'
      ? existingProfile.createdAt
      : now;
    await userDocument.set({ profile: { ...profileRecord, createdAt: existingCreatedAt } }, { merge: true });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('Firebase profile registration failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Your account was created, but its profile could not be saved. Please contact support.' }, { status: 503 });
  }
}
