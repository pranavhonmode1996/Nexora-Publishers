import { NextResponse, type NextRequest } from 'next/server';
import { getEditorialStorageFile } from '@/lib/data/editor';
import { createPrivateRawDownloadUrl } from '@/lib/storage/cloudinary';
import { getEditorApiUser } from '@/lib/server/editor-api';

export const runtime = 'nodejs';

export async function GET(_request: NextRequest, context: RouteContext<'/api/editor/submissions/[id]/files/[fileId]'>) {
  const auth = await getEditorApiUser();
  if (!auth.ok) return auth.response;
  const { id, fileId } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id) || !/^[A-Za-z0-9_-]{1,128}$/.test(fileId)) {
    return NextResponse.json({ error: 'Manuscript file not found.' }, { status: 404 });
  }
  try {
    const file = await getEditorialStorageFile(id, fileId);
    if (!file) return NextResponse.json({ error: 'Manuscript file not found.' }, { status: 404 });
    return NextResponse.redirect(createPrivateRawDownloadUrl(file.publicId, file.format, 300), { status: 302, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Editorial manuscript download failed:', error instanceof Error ? error.message : 'unknown error');
    return NextResponse.json({ error: 'Could not create a secure manuscript download.' }, { status: 503 });
  }
}
