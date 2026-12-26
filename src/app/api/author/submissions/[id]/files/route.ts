import { NextResponse, type NextRequest } from 'next/server';
import { addAuthorManuscriptFile, getAuthorSubmission } from '@/lib/data/author';
import { getAuthorApiUser } from '@/lib/server/author-api';
import { deletePrivateRawAsset, uploadPrivateRawAsset } from '@/lib/storage/cloudinary';

export const runtime = 'nodejs';

const MAX_FILES = 10;
const MAX_FILE_SIZE = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['doc', 'docx', 'tex', 'pdf', 'tif', 'tiff', 'png', 'jpg', 'jpeg', 'eps', 'zip']);
const ALLOWED_FILE_TYPES = new Set(['Article text', 'Figure', 'Supplementary material', 'Cover letter']);

function safeName(name: string) {
  const normalized = name.normalize('NFKC').replace(/[/\\]/g, '_').replace(/[^A-Za-z0-9._ -]/g, '_').trim();
  return normalized.slice(-160) || 'upload';
}

export async function POST(request: NextRequest, context: RouteContext<'/api/author/submissions/[id]/files'>) {
  const auth = await getAuthorApiUser();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  const submission = await getAuthorSubmission(auth.userId, id);
  if (!submission) return NextResponse.json({ error: 'Submission not found.' }, { status: 404 });
  if (submission.status !== 'DRAFT') return NextResponse.json({ error: 'Files can only be added to a draft.' }, { status: 403 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Upload a valid file form.' }, { status: 400 });
  }
  const files = form.getAll('files').filter((value): value is File => typeof value !== 'string' && 'arrayBuffer' in value);
  if (!files.length) return NextResponse.json({ error: 'Choose at least one file.' }, { status: 400 });
  if (files.length > MAX_FILES) return NextResponse.json({ error: `Upload no more than ${MAX_FILES} files at a time.` }, { status: 400 });
  let parsedTypes: unknown = [];
  try {
    parsedTypes = JSON.parse(String(form.get('fileTypes') || '[]')) as unknown;
  } catch {
    return NextResponse.json({ error: 'File categories are invalid.' }, { status: 400 });
  }
  const types = Array.isArray(parsedTypes) ? parsedTypes : [];
  if (files.some((file) => file.size < 1 || file.size > MAX_FILE_SIZE)) {
    return NextResponse.json({ error: 'Each file must be between 1 byte and 25 MB.' }, { status: 413 });
  }
  if (files.some((file) => !ALLOWED_EXTENSIONS.has(file.name.split('.').pop()?.toLowerCase() || ''))) {
    return NextResponse.json({ error: 'One or more file types are not supported.' }, { status: 415 });
  }
  if (types.some((type) => typeof type !== 'string' || !ALLOWED_FILE_TYPES.has(type))) {
    return NextResponse.json({ error: 'One or more file categories are invalid.' }, { status: 400 });
  }

  try {
    const results = [];
    for (const [index, file] of files.entries()) {
      const fileName = safeName(file.name);
      const asset = await uploadPrivateRawAsset({
        bytes: Buffer.from(await file.arrayBuffer()),
        fileName,
        ownerId: auth.userId,
        submissionId: id,
        contentType: file.type || 'application/octet-stream',
      });
      const entry = await addAuthorManuscriptFile(auth.userId, id, {
        fileName,
        fileType: typeof types[index] === 'string' && ALLOWED_FILE_TYPES.has(types[index] as string)
          ? types[index] as string
          : index === 0 && submission.files.length === 0 ? 'Article text' : 'Figure',
        fileSize: asset.bytes,
        version: 1,
        uploadedAt: Date.now(),
        storageProvider: 'cloudinary',
        storagePublicId: asset.publicId,
        storageResourceType: 'raw',
        storageDeliveryType: 'authenticated',
        storageFormat: asset.format || fileName.split('.').pop()?.toLowerCase() || '',
      });
      if (!entry) {
        await deletePrivateRawAsset(asset.publicId);
        return NextResponse.json({ error: 'The draft changed before its file could be saved.' }, { status: 409 });
      }
      results.push(entry);
    }
    return NextResponse.json({ files: results }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const uploadError = error && typeof error === 'object'
      ? error as { http_code?: number; code?: number | string }
      : {};
    const code = Number(uploadError.http_code || uploadError.code || 0);
    if (error instanceof Error && error.message.includes('CLOUDINARY_URL')) {
      return NextResponse.json({
        error: 'Cloudinary is not configured on the server. Set CLOUDINARY_URL in the server environment and restart the app.',
        code: 'CLOUDINARY_NOT_CONFIGURED',
      }, { status: 503 });
    }
    if (code === 401 || code === 403) {
      return NextResponse.json({
        error: 'Cloudinary rejected the server credentials. Check CLOUDINARY_URL in the server environment.',
        code: 'CLOUDINARY_AUTH_FAILED',
      }, { status: 503 });
    }
    console.error('Author manuscript upload failed:', { code: code || 'unknown' });
    return NextResponse.json({ error: 'Could not upload the selected files to Cloudinary. Check the server configuration and try again.', code: 'CLOUDINARY_UPLOAD_FAILED' }, { status: 503 });
  }
}
