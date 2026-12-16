// Mengambil origin backend dari env dengan menghapus akhiran /api tanpa meng-hardcode localhost.
function resolveBackendOrigin(): string {
  const rawUrl = (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');

  if (!rawUrl) {
    return '';
  }

  return rawUrl.endsWith('/api') ? rawUrl.slice(0, -4) : rawUrl;
}

const BACKEND_ORIGIN = resolveBackendOrigin();

// Mengubah path aset relatif backend (seperti /uploads/...) menjadi URL yang dapat dimuat oleh <img>.
export function resolveAssetUrl(pathOrUrl?: string | null): string | null {
  if (!pathOrUrl) {
    return null;
  }

  const trimmed = pathOrUrl.trim();
  if (!trimmed) {
    return null;
  }

  // Mempertahankan URL absolut, blob URL (DEV preview), atau data URL apa adanya.
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }

  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  // Jika env kosong (same-origin), pertahankan path relatif agar tetap valid di production.
  if (!BACKEND_ORIGIN) {
    return normalizedPath;
  }

  return `${BACKEND_ORIGIN}${normalizedPath}`;
}
