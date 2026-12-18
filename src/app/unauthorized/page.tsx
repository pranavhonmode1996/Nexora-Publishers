import Link from 'next/link';
import type { Metadata } from 'next';
import './unauthorized.scss';

export const metadata: Metadata = { title: 'Access not available — Scholara' };

export default function UnauthorizedPage() {
  return <main className="unauthorized-page"><section aria-labelledby="unauthorized-title"><span aria-hidden="true">!</span><h1 id="unauthorized-title">This area is not available to your account</h1><p>Sign in with an account that has the right Scholara role, or return to the home page.</p><div><Link href="/">Go to home</Link><Link href="/login">Switch account</Link></div></section></main>;
}
