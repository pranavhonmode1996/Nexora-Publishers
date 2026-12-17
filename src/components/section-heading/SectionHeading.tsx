import Link from 'next/link';
import './SectionHeading.scss';
export function SectionHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: string }) {
  return <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2>{description && <p className="section-heading__description">{description}</p>}</div>{action && <Link className="section-heading__action" href="#journals">{action}<span aria-hidden="true"> →</span></Link>}</div>;
}
