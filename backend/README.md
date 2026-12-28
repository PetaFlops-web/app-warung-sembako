# Warung Sembako Backend API

## Backend

Layanan backend REST API untuk aplikasi manajemen inventaris dan stok Warung Sembako. Backend ini bertindak sebagai gerbang utama antara frontend (React) dengan database PostgreSQL, layanan Machine Learning (FastAPI), penyimpanan objek S3 (dengan fallback disk lokal), serta layanan AI Assistant berbasis LLM (Gemini / OpenAI / Groq).

Seluruh logika bisnis, autentikasi JWT (access token + refresh token dengan rotasi di database), kontrol akses berbasis peran (`OWNER` dan `KEEPER`), perhitungan status stok (`NORMAL`, `LOW`, `OUT_OF_STOCK`), serta penyusunan daftar restock dijalankan di sisi backend.

## Tech Stack

- **Runtime & Bahasa:** Node.js (v22+ / ESM), TypeScript (`typescript` v6, dijalankan dengan `tsx`)
- **Framework HTTP:** Express.js v5 (`express`, `cors`, `helmet`, `cookie-parser`, `express-rate-limit`)
- **Database & ORM:** PostgreSQL, Prisma ORM v7 (`@prisma/client`, `@prisma/adapter-pg`, `pg`)
- **Validasi & Keamanan:** Zod v4, JWT (`jsonwebtoken`), Bcrypt (`bcryptjs`)
- **Upload & Object Storage:** Multer (`memoryStorage`) + AWS SDK S3 (`@aws-sdk/client-s3`) dengan fallback penyimpanan lokal (`src/uploads`)
- **Integrasi Eksternal:**
  - ML Service (FastAPI K-Means Clustering untuk analisis risiko stok)
  - Generative AI API (Gemini default, dengan opsi OpenAI / Groq dan fallback provider)
- **Tooling & Kualitas Kode:** ESLint (`typescript-eslint`), Nodemon, Vitest, Supertest, Docker

## Struktur Proyek

```text
backend/
├── docs/                  # PRD, SRS, kontrak API, dan tracker task teknis
├── prisma/
│   ├── migrations/        # Riwayat migrasi SQL PostgreSQL
│   ├── schema.prisma      # Skema model database Prisma
│   └── seed.dev.ts        # Seeder khusus environment development lokal
├── src/
│   ├── clients/           # HTTP/SDK client eksternal (ml.client, llm.client, storage.client)
│   ├── config/            # Konfigurasi env dan instance Prisma Client
│   ├── controllers/       # Handler request/response Express
│   ├── expectation/       # Custom HTTP/domain error classes & ERROR_CODE
│   ├── middlewares/       # Auth/RBAC, validasi Zod, rate limiter, upload multer, error handler
│   ├── policies/          # Aturan visibilitas dan otorisasi modul
│   ├── repositories/      # Layer akses database Prisma
│   ├── routes/            # Definisi routing Express (/api/*)
│   ├── schemas/           # Skema validasi request Zod
│   ├── services/          # Logika bisnis utama, ML clustering, AI Assistant & tools
│   ├── swagger/           # Spesifikasi OpenAPI 3.0.3 dan setup Swagger UI (/docs & /api/docs)
│   ├── types/             # Definisi tipe TypeScript (DTO, query, request)
│   ├── utils/             # Helper query, token manager, mapper respons, error Prisma
│   ├── app.ts             # Inisialisasi aplikasi Express & middleware global
│   └── server.ts          # Entry point HTTP server & graceful shutdown
├── .env.example           # Contoh konfigurasi environment variable
├── Dockerfile             # Image container dev & production
├── openapi.json           # Spesifikasi OpenAPI 3.0.3 statis (export dari src/swagger)
├── package.json
└── prisma7.config.ts      # Konfigurasi Prisma 7 CLI & datasource migrasi
```

## Endpoint

Dokumentasi OpenAPI 3.0.3 interaktif (Swagger UI) tersedia di `/docs` dan `/api/docs`, sedangkan spesifikasi JSON tersedia di `/docs.json`, `/api/docs.json`, serta file statis [openapi.json](openapi.json).

Semua endpoint API berada di bawah prefix `/api`. Endpoint terproteksi memerlukan header `Authorization: Bearer <token_akses>`. Status akun `isActive` diperiksa langsung ke database pada setiap permintaan terproteksi.

### Health

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/health` | Publik | Cek status server backend (`{"status":"ok"}`) |

### Autentikasi

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/login` | Publik | Login dan dapatkan `token_akses` + `token_penyegaran` (rate limit 10x / 15 menit) |
| POST | `/api/register` | OWNER | Daftarkan akun `KEEPER` baru (`name`, `email`, `password`; role dikunci ke `KEEPER`, rate limit 30x / 15 menit) |
| POST | `/api/refresh` | Publik | Rotasi `token_penyegaran` untuk memperoleh pasangan token baru (rate limit 30x / 15 menit) |
| POST | `/api/logout` | OWNER, KEEPER | Mencabut `token_penyegaran` aktif |
| GET | `/api/me` | OWNER, KEEPER | Mengambil profil pengguna yang sedang login beserta status `aktif` |

### Pengelolaan Akun KEEPER

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/users` | OWNER | Daftar akun `KEEPER` (filter `q`, `aktif`: `true`/`false`/`all`, paginasi `halaman`, `limit`) |
| GET | `/api/users/:id` | OWNER | Detail satu akun `KEEPER` |
| POST | `/api/users` | OWNER | Buat akun `KEEPER` baru (`nama`, `email`, `password` atau `kata_sandi`) |
| PATCH | `/api/users/:id` | OWNER | Ubah `nama`, `email`, reset `password`/`kata_sandi`, atau ubah status `aktif` |
| DELETE | `/api/users/:id` | OWNER | Soft delete: menonaktifkan akun `KEEPER` (`aktif: false`) dan mencabut semua refresh token |

### Kategori

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/categories` | OWNER, KEEPER | Daftar kategori produk dengan paginasi |
| POST | `/api/categories` | OWNER | Tambah kategori baru |
| PATCH | `/api/categories/:id` | OWNER | Ubah nama kategori |
| DELETE | `/api/categories/:id` | OWNER | Hapus kategori (ditolak `409` jika masih digunakan produk) |

### Produk

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/products` | OWNER, KEEPER | Daftar produk dengan pencarian `q`, filter `id_kategori`, `status_stok`, `aktif`, `sort`, dan paginasi |
| POST | `/api/products` | OWNER | Tambah produk baru (`multipart/form-data`, mendukung upload gambar JPEG/PNG maks 5 MB, wajib `harga_beli` & `harga_jual`) |
| GET | `/api/products/:id` | OWNER, KEEPER | Detail produk (termasuk `pemasok`, `harga_beli`, `harga_jual`, `jenis_persediaan`) |
| PATCH | `/api/products/:id` | OWNER | Ubah data produk (stok tidak dapat diubah lewat endpoint ini) |
| DELETE | `/api/products/:id` | OWNER | Nonaktifkan produk (soft delete) |

### Stok dan Daftar Restock

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/stock-movements` | OWNER, KEEPER | Catat pergerakan stok masuk (`IN`) atau keluar (`OUT`) khusus produk `fisik` |
| POST | `/api/stock-adjustments` | OWNER | Penyesuaian jumlah stok manual (`ADJUSTMENT`) berdasarkan cek fisik |
| GET | `/api/stock-movements` | OWNER, KEEPER | Riwayat pergerakan stok (`id_produk`, `jenis_pergerakan`, `dibuat_oleh`, `from`, `to`, paginasi) |
| GET | `/api/stock/summary` | OWNER, KEEPER | Ringkasan jumlah produk normal, menipis, dan habis |
| GET | `/api/restock-list` | OWNER, KEEPER | Daftar produk `fisik` yang habis/menipis beserta `pemasok`, `harga_beli`, dan selisih ke stok minimum |

### Analitik dan ML Service

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/api/analytics/ml-status` | OWNER, KEEPER | Status kesiapan model, versi, cluster mapping, rekomendasi, dan batasan ML Service |
| GET | `/api/analytics/stock-risk` | OWNER, KEEPER | Analisis risiko stok seluruh produk aktif menggunakan ML Service (`id_kategori`, `risk_category`) |
| GET | `/api/analytics/stock-risk/:id` | OWNER, KEEPER | Analisis risiko stok untuk satu produk |

### AI Assistant

Semua endpoint `/api/ai/*` dibatasi rate limit per user (`AI_RATE_LIMIT_PER_MIN`, default `20` permintaan/menit) dan mengembalikan `balasan` teks beserta `data_terstruktur`.

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/ai/chat` | OWNER, KEEPER | Kirim pesan ke AI Assistant dengan function calling read-only ke database dan ML Service |
| GET | `/api/ai/conversations` | OWNER, KEEPER | Daftar riwayat percakapan milik pengguna |
| GET | `/api/ai/conversations/:id/messages` | OWNER, KEEPER | Riwayat pesan dalam satu percakapan beserta blok `data_terstruktur` |
| DELETE | `/api/ai/conversations/:id` | OWNER, KEEPER | Hapus percakapan milik pengguna |

## Konfigurasi Environment Variable

Salin `.env.example` menjadi `.env` di dalam folder `backend/` lalu sesuaikan nilainya:

| Variabel | Wajib | Keterangan |
|---|---|---|
| `HOST` | Ya | Host bind server, contoh `0.0.0.0` atau `localhost` |
| `PORT` | Ya | Port HTTP server backend, contoh `3000` |
| `FRONTEND_URL` | Tidak | Origin CORS yang diizinkan (pisah koma untuk banyak origin; kosong berarti lintas-origin ditolak) |
| `DATABASE_URL` | Ya | Connection string PostgreSQL untuk runtime aplikasi |
| `DIRECT_URL` | Tidak | Connection string direct/session pooler PostgreSQL untuk migrasi Prisma (fallback ke `DATABASE_URL`) |
| `ACCESS_TOKEN_KEY` | Ya | Secret key signing JWT access token |
| `REFRESH_TOKEN_KEY` | Ya | Secret key signing JWT refresh token |
| `ACCESS_TOKEN_AGE` | Ya | Masa berlaku access token dalam detik, contoh `3600` |
| `REFRESH_TOKEN_AGE` | Ya | Masa berlaku refresh token format `<angka><s|m|h|d|w>`, contoh `7d` |
| `ML_SERVICE_URL` | Tidak | Base URL ML Service FastAPI (default `http://localhost:8000`) |
| `ML_API_KEY` | Tidak | Header `X-API-Key` jika ML Service mengaktifkan proteksi API key |
| `ML_TIMEOUT_MS` | Tidak | Timeout request ke ML Service dalam milidetik (default `5000`) |
| `LLM_PROVIDER` | Tidak | Provider utama AI Assistant: `gemini` (default), `openai`, atau `groq` |
| `LLM_FALLBACK_PROVIDER` | Tidak | Provider cadangan opsional (`gemini`, `openai`, atau `groq`) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Kondisional | API key Gemini (wajib jika memakai `gemini`) dan nama model (default `gemini-2.5-flash`) |
| `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL` | Kondisional | Konfigurasi jika memakai provider `openai` |
| `GROQ_API_KEY`, `GROQ_MODEL` | Kondisional | Konfigurasi jika memakai provider `groq` |
| `LLM_TIMEOUT_MS`, `AI_HISTORY_LIMIT`, `AI_RATE_LIMIT_PER_MIN` | Tidak | Timeout LLM (`20000`), jumlah pesan konteks (`10`), batas rate limit AI per menit (`20`) |
| `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_REGION`, `STORAGE_PUBLIC_URL` | Tidak | Konfigurasi S3 Object Storage. Jika keempat variabel wajib kosong semua, upload gambar otomatis memakai fallback disk lokal `src/uploads` dan disajikan di `/uploads` |

## How to Run

### Prasyarat

- Node.js v22 atau lebih baru dan npm
- PostgreSQL aktif beserta database yang sudah dibuat
- ML Service FastAPI berjalan (lokal maupun URL deployment) jika ingin mengaktifkan endpoint `/api/analytics/*` dan tool analisis risiko AI
- API key LLM (misalnya `GEMINI_API_KEY`) jika ingin mengaktifkan `/api/ai/chat`

### 1. Menjalankan Secara Lokal

Masuk ke direktori `backend`:

```bash
cd backend
```

Instal dependensi:

```bash
npm install
```

Siapkan file `.env`:

```bash
cp .env.example .env
```

Isi `DATABASE_URL`, `ACCESS_TOKEN_KEY`, `REFRESH_TOKEN_KEY`, `FRONTEND_URL`, serta variabel opsional lain di `backend/.env`.

Terapkan migrasi database dan generate Prisma Client:

```bash
npx prisma migrate deploy
npx prisma generate
```

Jalankan server mode development (auto-reload):

```bash
npm run dev
```

Atau dengan `tsx watch`:

```bash
npm run dev:tsx
```

Server akan berjalan di `http://localhost:3000` (sesuai `PORT` di `.env`).

### 2. Menjalankan Mode Production (Non-Docker)

```bash
cd backend
npm ci
npx prisma migrate deploy
npx prisma generate
npm run build
npm start
```

### 3. Menjalankan dengan Docker Compose

Dari root repository (`app-sembako`):

Development:

```bash
docker compose up --build
```

Production (bersama Nginx):

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### 4. Pemeriksaan Kode (Typecheck dan Lint)

```bash
cd backend
npx tsc --noEmit
npx eslint src/
```

## Script NPM

| Script | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server development dengan `nodemon` |
| `npm run dev:tsx` | Menjalankan server development dengan `tsx watch` |
| `npm run build` | Memeriksa dan mengompilasi TypeScript (`tsc`) |
| `npm start` | Menjalankan server `src/server.ts` dengan `tsx` |
| `npm run lint` | Menjalankan ESLint di direktori `backend` |
| `npm run lint:fix` | Menjalankan ESLint dengan `--fix` |
| `npm run generate` | Menjalankan `prisma generate` |
| `npm run migrate` | Menjalankan `prisma migrate dev` |
| `npm run migrate:deploy` | Menerapkan migrasi tertunda (`prisma migrate deploy`) |
| `npm run migrate:status` | Memeriksa status migrasi Prisma |
| `npm run studio` | Membuka Prisma Studio |
| `npm run seed:dev` | Menjalankan seeder dev lokal (hanya berjalan jika `DEV_SEED_ENABLED=true`, `NODE_ENV !== production`, dan database `localhost:5432/db_sembako`) |
