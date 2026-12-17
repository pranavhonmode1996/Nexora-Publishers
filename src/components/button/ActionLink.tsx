import Link from 'next/link';
import './ActionLink.scss';

export function ActionLink({ href, children, variant = 'primary' }: { href: string; children: React.ReactNode; variant?: 'primary' | 'outline' }) {
  return <Link className={`action-link action-link--${variant}`} href={href}>{children}</Link>;
}
