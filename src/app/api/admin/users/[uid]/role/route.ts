import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { updateUserPlatformRole } from '@/lib/data/admin-users';
import { getAdminApiUser } from '@/lib/server/admin-api';

export const runtime = 'nodejs';

const roleSchema = z.object({ role: z.enum(['AUTHOR', 'REVIEWER', 'EDITOR', 'ADMIN']) });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ uid: string }> }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  }

  const auth = await getAdminApiUser();
  if (!auth.ok) return auth.response;
  const parsed = roleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Choose a valid platform role.' }, { status: 400 });

  const { uid } = await params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  try {
    const result = await updateUserPlatformRole(auth.userId, uid, parsed.data.role);
    if (result === 'CANNOT_CHANGE_SELF') return NextResponse.json({ error: 'You cannot change your own administrator role.' }, { status: 409 });
    return NextResponse.json({ ok: true, role: parsed.data.role }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'auth/user-not-found') return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    console.error('Admin user role update failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not update the Firebase user role.' }, { status: 503 });
  }
}
