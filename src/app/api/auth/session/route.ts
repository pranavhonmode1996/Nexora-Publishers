import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getFirebaseAdminAuth } from '@/lib/firebase/admin';
import { FIREBASE_SESSION_COOKIE } from '@/lib/firebase/session';

export const runtime = 'nodejs';

const sessionRequestSchema = z.object({
  idToken: z.string().min(1),
  rememberMe: z.boolean().optional(),
});

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  return !origin || origin === request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });

  const parsed = sessionRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid sign-in request.' }, { status: 400 });

  try {
    const adminAuth = getFirebaseAdminAuth();
    const decoded = await adminAuth.verifyIdToken(parsed.data.idToken);
    if (!decoded.email_verified) return NextResponse.json({ error: 'Verify your email before signing in.' }, { status: 403 });

    // Require a recent Firebase sign-in before exchanging an ID token for an httpOnly session.
    if (Date.now() / 1000 - decoded.auth_time > 5 * 60) {
      return NextResponse.json({ error: 'Please sign in again to continue.' }, { status: 401 });
    }

    const user = await adminAuth.getUser(decoded.uid);
    if (!user.customClaims?.role) {
      await adminAuth.setCustomUserClaims(decoded.uid, { ...user.customClaims, role: 'AUTHOR' });
      return NextResponse.json({ refreshIdToken: true }, { status: 409 });
    }

    const expiresIn = parsed.data.rememberMe === false ? 24 * 60 * 60 * 1000 : 5 * 24 * 60 * 60 * 1000;
    const sessionCookie = await adminAuth.createSessionCookie(parsed.data.idToken, { expiresIn });
    (await cookies()).set(FIREBASE_SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: Math.floor(expiresIn / 1000),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Firebase session creation failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Unable to start a secure session. Check the Firebase server configuration.' }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  (await cookies()).set(FIREBASE_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return NextResponse.json({ ok: true });
}
