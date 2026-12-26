import { NextResponse } from 'next/server';
import { getAuthorManuscriptFile } from '@/lib/data/author';
import { getFirebaseAdminStorage } from '@/lib/firebase/admin';
import { getAuthorApiUser } from '@/lib/server/author-api';

export const runtime = 'nodejs';

export async function GET(_request: Request, context: RouteContext<'/api/author/submissions/[id]/files/[fileId]'>) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { id, fileId } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id) || !/^[A-Za-z0-9_-]{1,128}$/.test(fileId)) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  }
  const file = await getAuthorManuscriptFile(auth.userId, id, fileId);
  if (!file || !file.fileUrl.startsWith('gs://')) return NextResponse.json({ error: 'File not found.' }, { status: 404 });
  try {
    const location = file.fileUrl.slice('gs://'.length);
    const separator = location.indexOf('/');
    if (separator < 1) return NextResponse.json({ error: 'File not found.' }, { status: 404 });
    const bucketName = location.slice(0, separator);
    const objectPath = location.slice(separator + 1);
    const [url] = await getFirebaseAdminStorage().bucket(bucketName).file(objectPath).getSignedUrl({
      action: 'read',
      expires: Date.now() + 5 * 60 * 1000,
      responseDisposition: `attachment; filename="${file.fileName.replace(/["\r\n]/g, '_')}"`,
    });
    return NextResponse.redirect(url, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not prepare this download.' }, { status: 503 });
  }
}
