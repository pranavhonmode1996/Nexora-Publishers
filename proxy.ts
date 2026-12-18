import { NextResponse, type NextRequest } from 'next/server';

// This is an optimistic redirect only. Dashboard layouts verify the signed Firebase cookie server-side.
export function proxy(request: NextRequest) {
  if (request.cookies.has('firebase_session')) return NextResponse.next();

  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('callbackUrl', `${request.nextUrl.pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = { matcher: ['/dashboard/:path*'] };
