import { NextResponse, type NextRequest } from 'next/server';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token') || request.nextUrl.searchParams.get('oobCode') || '';
  const email = request.nextUrl.searchParams.get('email')?.trim().toLowerCase();
  if (!token || token.length > 4096) {
    return NextResponse.json({ valid: false }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return NextResponse.json({ valid: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } });

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ oobCode: token }),
      },
    );
    if (!response.ok) return NextResponse.json({ valid: false }, { headers: { 'Cache-Control': 'no-store' } });
    const result = await response.json() as { email?: string };
    const valid = Boolean(result.email)
      && (!email || result.email?.trim().toLowerCase() === email);
    return NextResponse.json({ valid, ...(valid && result.email ? { email: result.email } : {}) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ valid: false }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
