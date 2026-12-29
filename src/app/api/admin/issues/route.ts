import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { assignArticleToIssue, createAdminIssue, publishAdminIssue, scheduleAdminIssue } from '@/lib/data/admin-issues';
import { getAdminApiUser } from '@/lib/server/admin-api';

export const runtime = 'nodejs';

const createSchema = z.object({
  action: z.literal('CREATE'),
  journalName: z.string().trim().min(2).max(160),
  volume: z.number().int().min(1).max(999),
  issue: z.number().int().min(1).max(99),
  title: z.string().trim().min(2).max(160),
});
const assignSchema = z.object({ action: z.literal('ASSIGN'), issueId: z.string().min(8).max(128).regex(/^[A-Za-z0-9_-]+$/), submissionId: z.string().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/) });
const scheduleSchema = z.object({ action: z.literal('SCHEDULE'), issueId: z.string().min(8).max(128).regex(/^[A-Za-z0-9_-]+$/), scheduledAt: z.number().int().positive() });
const publishSchema = z.object({ action: z.literal('PUBLISH'), issueId: z.string().min(8).max(128).regex(/^[A-Za-z0-9_-]+$/) });
const bodySchema = z.discriminatedUnion('action', [createSchema, assignSchema, scheduleSchema, publishSchema]);

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ error: 'Request origin is not allowed.' }, { status: 403 });
  const auth = await getAdminApiUser();
  if (!auth.ok) return auth.response;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Check the issue details and try again.' }, { status: 400 });
  try {
    const input = parsed.data;
    if (input.action === 'CREATE') {
      const result = await createAdminIssue({ ...input, adminId: auth.userId });
      if (result.result === 'DUPLICATE') return NextResponse.json({ error: 'An issue with this journal, volume, and issue number already exists.' }, { status: 409 });
      return NextResponse.json({ ok: true, issue: result.issue }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
    }
    if (input.action === 'ASSIGN') {
      const result = await assignArticleToIssue({ adminId: auth.userId, issueId: input.issueId, submissionId: input.submissionId });
      if (result.result === 'NOT_FOUND') return NextResponse.json({ error: 'Issue not found.' }, { status: 404 });
      if (result.result === 'ARTICLE_NOT_READY') return NextResponse.json({ error: 'Only accepted articles that are ready to publish can be assigned.' }, { status: 409 });
      if (result.result === 'ALREADY_ASSIGNED') return NextResponse.json({ error: 'This article already belongs to an issue.' }, { status: 409 });
      if (result.result === 'ISSUE_LOCKED') return NextResponse.json({ error: 'Articles can only be added to a draft issue.' }, { status: 409 });
      if (result.result === 'JOURNAL_MISMATCH') return NextResponse.json({ error: 'Choose an article from the same journal as this issue.' }, { status: 409 });
      return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    if (input.action === 'SCHEDULE') {
      if (input.scheduledAt < Date.now() - 60_000 || input.scheduledAt > Date.now() + 2 * 365 * 24 * 60 * 60 * 1000) return NextResponse.json({ error: 'Choose a publication date within the next two years.' }, { status: 400 });
      const result = await scheduleAdminIssue(input);
      if (result.result === 'NOT_FOUND') return NextResponse.json({ error: 'Issue not found.' }, { status: 404 });
      if (result.result === 'EMPTY') return NextResponse.json({ error: 'Add at least one article before scheduling this issue.' }, { status: 409 });
      if (result.result === 'JOURNAL_MISMATCH') return NextResponse.json({ error: 'All articles must belong to this issue journal.' }, { status: 409 });
      if (result.result === 'CONFLICT') return NextResponse.json({ error: 'Only draft issues can be scheduled.' }, { status: 409 });
      return NextResponse.json({ ok: true, status: 'SCHEDULED' }, { headers: { 'Cache-Control': 'private, no-store' } });
    }
    const result = await publishAdminIssue({ issueId: input.issueId, adminId: auth.userId });
    if (result.result === 'NOT_FOUND') return NextResponse.json({ error: 'Issue not found.' }, { status: 404 });
    if (result.result === 'CONFLICT') return NextResponse.json({ error: 'Only scheduled issues can be published.' }, { status: 409 });
    if (result.result === 'NOT_DUE') return NextResponse.json({ error: 'This issue has not reached its scheduled publication date.' }, { status: 409 });
    if (result.result === 'EMPTY') return NextResponse.json({ error: 'This issue has no articles to publish.' }, { status: 409 });
    if (result.result === 'ARTICLE_CONFLICT') return NextResponse.json({ error: `${result.manuscriptNumber} is no longer ready to publish. Resolve the article state and retry.` }, { status: 409 });
    return NextResponse.json({ ok: true, status: 'PUBLISHED' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Admin issue operation failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not complete this issue action.' }, { status: 503 });
  }
}
