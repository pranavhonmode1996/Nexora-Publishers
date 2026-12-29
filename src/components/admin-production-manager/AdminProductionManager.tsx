'use client';

import { useState } from 'react';
import type { AdminProductionItem } from '@/lib/data/admin-production';
import type { ProductionStage } from '@/lib/data/editor';
import './AdminProductionManager.scss';

const stages: ProductionStage[] = ['COPYEDITING', 'TYPESETTING', 'AUTHOR_PROOF', 'READY_TO_PUBLISH', 'PUBLISHED'];
const labels: Record<ProductionStage, string> = {
  COPYEDITING: 'Copyediting',
  TYPESETTING: 'Typesetting',
  AUTHOR_PROOF: 'Author proof',
  READY_TO_PUBLISH: 'Ready to publish',
  PUBLISHED: 'Published',
};

export function AdminProductionManager({ initialItems }: { initialItems: AdminProductionItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(false);
  const currentCount = items.filter((item) => item.productionStage !== 'PUBLISHED').length;
  const publishedCount = items.length - currentCount;

  const advance = async (item: AdminProductionItem) => {
    if (busyId) return;
    setBusyId(item.id);
    setNotice('');
    try {
      const response = await fetch('/api/admin/production', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ submissionId: item.id, expectedStage: item.productionStage }),
      });
      const result = await response.json().catch(() => null) as { error?: string; stage?: ProductionStage } | null;
      if (!response.ok || !result?.stage) throw new Error(result?.error || 'Could not update this production stage.');
      setItems((current) => current.map((row) => row.id === item.id
        ? { ...row, productionStage: result.stage!, status: result.stage === 'PUBLISHED' ? 'PUBLISHED' : row.status }
        : row));
      setNotice(`${item.manuscriptNumber} moved to ${labels[result.stage]}.`);
      setError(false);
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : 'Could not update this production stage.');
      setError(true);
    } finally {
      setBusyId('');
    }
  };

  return <div className="admin-production">
    <section className="admin-production__summary" aria-label="Production totals">
      <article><span>In production</span><strong>{currentCount}</strong></article>
      <article><span>Published</span><strong>{publishedCount}</strong></article>
      <article><span>Tracked articles</span><strong>{items.length}</strong></article>
    </section>
    {notice && <p className={`admin-production__notice${error ? ' is-error' : ''}`} role={error ? 'alert' : 'status'}>{notice}</p>}
    <section className="admin-production__queue" aria-labelledby="production-queue-title">
      <header><div><h2 id="production-queue-title">Accepted manuscripts</h2><p>Move each article through production. Authors receive an update after every stage.</p></div></header>
      {items.map((item) => {
        const index = stages.indexOf(item.productionStage);
        const nextStage = stages[index + 1];
        return <article className="admin-production__item" key={item.id}>
          <div className="admin-production__item-heading"><div><span className="admin-production__number">{item.manuscriptNumber}</span><h3>{item.title}</h3><p>{item.journalName} · {item.authorName}{item.authorEmail ? ` · ${item.authorEmail}` : ''}</p></div><span className={`admin-production__badge${nextStage ? '' : ' is-published'}`}>{labels[item.productionStage]}</span></div>
          <ol className="admin-production__steps" aria-label={`Production progress for ${item.manuscriptNumber}`}>
            {stages.map((stage, stageIndex) => <li key={stage} className={stageIndex < index ? 'is-complete' : stageIndex === index ? 'is-current' : ''} aria-current={stageIndex === index ? 'step' : undefined}><span aria-hidden="true">{stageIndex < index ? '✓' : stageIndex + 1}</span>{labels[stage]}</li>)}
          </ol>
          {nextStage && <button type="button" disabled={Boolean(busyId)} onClick={() => void advance(item)}>{busyId === item.id ? 'Saving…' : `Mark ${labels[item.productionStage].toLowerCase()} complete`}</button>}
          {!nextStage && <p className="admin-production__published-note">This article has been published.</p>}
        </article>;
      })}
      {!items.length && <p className="admin-production__empty">There are no accepted manuscripts in production yet.</p>}
    </section>
  </div>;
}
