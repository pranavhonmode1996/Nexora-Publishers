import { NextResponse } from 'next/server';
import { getAuthorManuscriptFile } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';
import { createPrivateRawDownloadUrl } from '@/lib/storage/cloudinary';

export const runtime = 'nodejs';

export async function GET(_request: Request, context: RouteContext<'/api/author/submissions/[id]/files/[fileId]'>) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { id, fileId } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id) || !/^[A-Za-z0-9_-]{1,128}$/.test(fileId)) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }
  const file = await getAuthorManuscriptFile(auth.userId, id, fileId);
  if (!file || file.storageProvider !== 'cloudinary' || !file.storagePublicId) return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  try {
    const url = createPrivateRawDownloadUrl(file.storagePublicId, file.storageFormat, 5 * 60);
    return NextResponse.redirect(url, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not prepare this download.' }, { status: 503 });
  }
}
