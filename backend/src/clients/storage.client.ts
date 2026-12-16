import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

const endpoint = process.env['STORAGE_ENDPOINT'] as string;
const bucket = process.env['STORAGE_BUCKET'] as string;

// URL publik objek = STORAGE_PUBLIC_URL, atau endpoint/bucket (path-style) bila tidak diisi.
export const storagePublicBase = (
  process.env['STORAGE_PUBLIC_URL'] || `${endpoint}/${bucket}`
).replace(/\/+$/, '');

const client = new S3Client({
  region: process.env['STORAGE_REGION'] || 'us-east-1',
  endpoint,
  forcePathStyle: true, // wajib untuk endpoint non-AWS (Cloudeka/SumoPod)
  credentials: {
    accessKeyId: process.env['STORAGE_ACCESS_KEY'] as string,
    secretAccessKey: process.env['STORAGE_SECRET_KEY'] as string,
  },
});

export async function uploadObject(key: string, body: Buffer, contentType: string): Promise<void> {
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      ACL: 'public-read', // agar bisa dibuka langsung via <img src>; lihat catatan akses bucket
    }),
  );
}

export async function deleteObject(key: string): Promise<void> {
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export function publicUrlFor(key: string): string {
  return `${storagePublicBase}/${key}`;
}
