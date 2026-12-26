import 'server-only';

import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';

export type CloudinaryRawAsset = {
  publicId: string;
  format: string;
  bytes: number;
};

function ensureConfigured() {
  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  if (!cloudinaryUrl) {
    throw new Error('Cloudinary is not configured. Set the server-only CLOUDINARY_URL environment variable.');
  }

  // Re-read server environment configuration so a stale SDK singleton cannot
  // keep an empty config after local development environment changes.
  cloudinary.config(true);
  const config = cloudinary.config();
  if (!config.cloud_name || !config.api_key || !config.api_secret) {
    throw new Error('Cloudinary configuration is incomplete. Check the server-only CLOUDINARY_URL environment variable.');
  }
}

export async function uploadPrivateRawAsset(input: {
  bytes: Buffer;
  fileName: string;
  ownerId: string;
  submissionId: string;
  contentType: string;
}): Promise<CloudinaryRawAsset> {
  ensureConfigured();
  const safeFileName = input.fileName.replace(/[^A-Za-z0-9._-]/g, '_').slice(-160) || 'upload';
  const folder = `author-submissions/${input.ownerId}/${input.submissionId}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      resource_type: 'raw',
      type: 'authenticated',
      folder,
      public_id: `${randomUUID()}-${safeFileName}`,
      overwrite: false,
      use_filename: false,
      unique_filename: false,
      context: { ownerId: input.ownerId, submissionId: input.submissionId, contentType: input.contentType },
    }, (error, result) => {
      if (error || !result) {
        reject(error || new Error('Cloudinary did not return an uploaded asset.'));
        return;
      }
      resolve({ publicId: result.public_id, format: result.format || '', bytes: result.bytes || input.bytes.length });
    });
    stream.end(input.bytes);
  });
}

export async function deletePrivateRawAsset(publicId: string) {
  ensureConfigured();
  if (!publicId) return;
  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'raw',
    type: 'authenticated',
    invalidate: true,
  });
  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error('Cloudinary could not delete the manuscript asset.');
  }
}

export function createPrivateRawDownloadUrl(publicId: string, format: string, expiresInSeconds = 300) {
  ensureConfigured();
  if (!publicId || !format) throw new Error('Cloudinary asset details are incomplete.');
  return cloudinary.utils.private_download_url(publicId, format, {
    resource_type: 'raw',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + expiresInSeconds,
  });
}
