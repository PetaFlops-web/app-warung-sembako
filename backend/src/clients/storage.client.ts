import fs from 'node:fs/promises';
import path from 'node:path';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

const endpoint = process.env['STORAGE_ENDPOINT']?.trim() ?? '';
const bucket = process.env['STORAGE_BUCKET']?.trim() ?? '';
const accessKey = process.env['STORAGE_ACCESS_KEY']?.trim() ?? '';
const secretKey = process.env['STORAGE_SECRET_KEY']?.trim() ?? '';

const requiredVars = [endpoint, bucket, accessKey, secretKey];
const filledCount = requiredVars.filter((value) => value.length > 0).length;

if (filledCount > 0 && filledCount < requiredVars.length) {
  throw new Error(
    'Konfigurasi STORAGE_* tidak lengkap: STORAGE_ENDPOINT, STORAGE_BUCKET, STORAGE_ACCESS_KEY, dan STORAGE_SECRET_KEY harus diisi semua atau dikosongkan semua untuk fallback lokal.',
  );
}

const isS3Enabled = filledCount === requiredVars.length;

export const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), 'src/uploads');

// URL publik objek = STORAGE_PUBLIC_URL, atau endpoint/bucket (path-style) bila tidak diisi.
export const storagePublicBase = isS3Enabled
  ? (process.env['STORAGE_PUBLIC_URL']?.trim() || `${endpoint.replace(/\/+$/, '')}/${bucket}`).replace(/\/+$/, '')
  : '/uploads';

const client = isS3Enabled
  ? new S3Client({
      region: process.env['STORAGE_REGION']?.trim() || 'us-east-1',
      endpoint,
      forcePathStyle: true, // wajib untuk endpoint non-AWS (Cloudeka/SumoPod)
      credentials: {
        accessKeyId: accessKey,
        secretAccessKey: secretKey,
      },
    })
  : null;

function normalizeKey(key: string): string {
  return key.replace(/^\/+/, '');
}

function resolveLocalUploadPath(key: string): string {
  const resolved = path.resolve(LOCAL_UPLOADS_DIR, normalizeKey(key));
  if (!resolved.startsWith(`${LOCAL_UPLOADS_DIR}${path.sep}`)) {
    throw new Error('Path upload lokal tidak valid');
  }
  return resolved;
}

export function isS3StorageEnabled(): boolean {
  return isS3Enabled;
}

export async function uploadObject(key: string, body: Buffer, contentType: string): Promise<void> {
  const cleanKey = normalizeKey(key);

  if (client) {
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: cleanKey,
        Body: body,
        ContentType: contentType,
        ACL: 'public-read', // agar bisa dibuka langsung via <img src>; lihat catatan akses bucket
      }),
    );
    return;
  }

  const targetPath = resolveLocalUploadPath(cleanKey);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, body);
}

export async function deleteObject(key: string): Promise<void> {
  const cleanKey = normalizeKey(key);

  if (client) {
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: cleanKey }));
    return;
  }

  try {
    await fs.unlink(resolveLocalUploadPath(cleanKey));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
  }
}

export function publicUrlFor(key: string): string {
  return `${storagePublicBase}/${normalizeKey(key)}`;
}
