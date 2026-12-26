import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { addAuthorManuscriptFile, getAuthorSubmission } from '@/lib/data/author';
import { getFirebaseAdminStorage } from '@/lib/firebase/admin';
import { getAuthorApiUser } from '@/lib/server/author-api';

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
    const bucket = getFirebaseAdminStorage().bucket();
    const results = [];
    for (const [index, file] of files.entries()) {
      const fileName = safeName(file.name);
      const objectPath = `author-submissions/${auth.userId}/${id}/${randomUUID()}-${fileName}`;
      const storedFile = bucket.file(objectPath);
      await storedFile.save(Buffer.from(await file.arrayBuffer()), {
        resumable: false,
        metadata: {
          contentType: file.type || 'application/octet-stream',
          metadata: { ownerUid: auth.userId, submissionId: id },
        },
      });
      const entry = await addAuthorManuscriptFile(auth.userId, id, {
        fileName,
        fileUrl: `gs://${bucket.name}/${objectPath}`,
        fileType: typeof types[index] === 'string' && ALLOWED_FILE_TYPES.has(types[index] as string)
          ? types[index] as string
          : index === 0 && submission.files.length === 0 ? 'Article text' : 'Figure',
        fileSize: file.size,
        version: 1,
        uploadedAt: Date.now(),
      });
      if (!entry) {
        await storedFile.delete({ ignoreNotFound: true });
        return NextResponse.json({ error: 'The draft changed before its file could be saved.' }, { status: 409 });
      }
      results.push(entry);
    }
    return NextResponse.json({ files: results }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json({ error: 'Could not upload the selected files. Check Firebase Storage configuration and try again.' }, { status: 503 });
  }
}
