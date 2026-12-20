# Warung Sembako Frontend

## Frontend

Aplikasi web frontend untuk sistem manajemen inventaris dan stok Warung Sembako Mbak Hesti. Aplikasi ini dibangun sebagai Single Page Application (SPA) responsif untuk perangkat desktop dan mobile, dengan pemisahan hak akses berbasis peran (`OWNER` dan `KEEPER`).

Fitur utama yang tersedia pada frontend meliputi:

- Autentikasi sesi berbasis JWT (access token dan refresh token otomatis)
- Dashboard ringkasan stok, daftar prioritas restock, dan aktivitas pergerakan stok terbaru
- Manajemen data master kategori dan produk (termasuk upload gambar dan status stok)
- Pencatatan barang masuk/keluar serta penyesuaian stok manual (`OWNER`)
- Halaman Analisis Risiko Stok terhubung ke layanan analisis otomatis (ML Service)
- Halaman Asisten AI (chatbot) dengan riwayat percakapan dan tampilan data terstruktur
- Halaman pengelolaan akun penjaga (`KEEPER`) khusus untuk peran `OWNER`

## Tech Stack

- **Framework & Bahasa:** React 19 (`react`, `react-dom`), TypeScript (`~6.0.3`)
- **Build Tool & Dev Server:** Vite 8 (`vite`, `@vitejs/plugin-react`)
- **Styling & UI:** Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite`), Lucide Icons (`lucide-react`), font Poppins (`@fontsource/poppins`) dan Manrope (`@fontsource/manrope`)
- **Routing & State Management:** React Router v7 (`react-router-dom`), Zustand (`zustand`), SWR (`swr`)
- **HTTP Client:** Axios (`axios`) dengan interceptor token dan normalisasi error API
- **Linting & Type Check:** ESLint 10 (`eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`), `tsc -b`

## Struktur Proyek

```text
frontend/
├── public/                    # Aset statis publik
├── src/
│   ├── api/                   # Konfigurasi Axios client, interceptor 401, dan tokenStore
│   ├── components/
│   │   ├── layout/            # ApplicationLayout, DesktopSidebar, MobileNavigationDrawer, ProfileModal
│   │   └── ui/                # Komponen UI dasar (Button, SelectField, TextField)
│   ├── data/
│   │   └── mock/              # Data simulasi untuk mode DEV preview
│   ├── pages/
│   │   ├── analytics/         # StockRiskPage (Analisis Risiko Stok)
│   │   ├── assistant/         # AiAssistantPage, AiMessageContent, AiStructuredDataCard
│   │   ├── auth/              # LoginPage
│   │   ├── categories/        # CategoryPage dan modal tambah/edit/hapus kategori
│   │   ├── dashboard/         # DashboardPage
│   │   ├── keepers/           # KeeperPage dan modal kelola akun penjaga (khusus OWNER)
│   │   ├── products/          # ProductPage, ProductDetailView, ProductFormView, ProductDeleteModal
│   │   ├── restock/           # RestockListPage
│   │   └── stock/             # StockMovementPage, StockMovementModal, StockAdjustmentModal
│   ├── services/              # Layer komunikasi API per domain (auth, category, product, stock, restock, analytics, ai, keeper)
│   ├── stores/                # Zustand auth store
│   ├── types/                 # Definisi tipe TypeScript per domain
│   ├── utils/                 # Helper format Rupiah, stok, URL aset, dan status risiko
│   ├── App.tsx                # Konfigurasi routing aplikasi dan mode DEV preview
│   ├── index.css              # Design System v2.0 tokens dan style global Tailwind
│   └── main.tsx               # Entry point React dan BrowserRouter
├── DESIGN.md                  # Spesifikasi Design System v2.0
├── package.json
└── vite.config.ts             # Konfigurasi Vite dan dev proxy (/api, /uploads)
```

## Halaman dan Rute

| Route | Menu Sidebar | Akses | Keterangan |
|---|---|---|---|
| `/login` | - | Publik | Halaman masuk menggunakan email dan kata sandi |
| `/dashboard` | Dashboard | OWNER, KEEPER | Ringkasan kondisi stok, preview restock, dan pergerakan stok terbaru |
| `/categories` | Kategori | OWNER, KEEPER | Daftar kategori produk; tambah/edit/hapus khusus `OWNER` |
| `/products` | Produk | OWNER, KEEPER | Daftar, detail, pencarian/filter produk; tambah/edit/nonaktifkan khusus `OWNER` |
| `/stock` | Pergerakan Stok | OWNER, KEEPER | Riwayat dan pencatatan barang masuk/keluar; penyesuaian stok khusus `OWNER` |
| `/restock` | Daftar Restock | OWNER, KEEPER | Daftar produk fisik yang habis atau menipis beserta selisih minimum |
| `/analytics` | Analisis Risiko | OWNER, KEEPER | Evaluasi risiko stok produk dari layanan analisis otomatis |
| `/assistant` | Asisten AI | OWNER, KEEPER | Chatbot operasional warung dengan riwayat percakapan dan tabel terstruktur |
| `/keepers` | Penjaga | OWNER | Daftar, tambah, edit, nonaktifkan, dan aktifkan kembali akun `KEEPER` |

Pada mode development (`npm run dev`), tersedia parameter query `?preview=<halaman>` untuk melihat UI dengan data simulasi tanpa login, misalnya `?preview=dashboard`, `?preview=products`, `?preview=analytics`, `?preview=assistant`, dan `?preview=keepers` (dapat digabungkan dengan `&role=OWNER` atau `&role=KEEPER`).

## Endpoint

Base URL API ditentukan oleh `VITE_API_BASE_URL` atau `VITE_API_URL` pada [`src/api/client.ts`](src/api/client.ts). Jika tidak diisi, frontend menggunakan path relatif `/api` yang secara otomatis diteruskan oleh proxy dev Vite ke `http://localhost:3000`.

### Autentikasi

| Method | Path | Service | Keterangan |
|---|---|---|---|
| POST | `/api/login` | `auth.service.ts` | Login pengguna dan memperoleh pasangan token |
| POST | `/api/refresh` | `auth.service.ts` | Memperbarui `token_akses` dan `token_penyegaran` |
| POST | `/api/logout` | `auth.service.ts` | Mencabut sesi `token_penyegaran` aktif |
| GET | `/api/me` | `auth.service.ts` | Mengambil profil pengguna yang sedang login |

### Pengelolaan Akun Penjaga

| Method | Path | Service | Keterangan |
|---|---|---|---|
| GET | `/api/users` | `keeper.service.ts` | Mengambil daftar akun `KEEPER` dengan filter `q`, `aktif`, dan paginasi |
| POST | `/api/users` | `keeper.service.ts` | Membuat akun `KEEPER` baru (`OWNER`) |
| PATCH | `/api/users/:id` | `keeper.service.ts` | Mengubah data, kata sandi, atau status `aktif` akun `KEEPER` (`OWNER`) |
| DELETE | `/api/users/:id` | `keeper.service.ts` | Menonaktifkan akun `KEEPER` dan mencabut sesi aktifnya (`OWNER`) |

### Kategori

| Method | Path | Service | Keterangan |
|---|---|---|---|
| GET | `/api/categories` | `category.service.ts` | Mengambil daftar kategori dengan paginasi |
| POST | `/api/categories` | `category.service.ts` | Menambahkan kategori baru (`OWNER`) |
| PATCH | `/api/categories/:id` | `category.service.ts` | Mengubah nama kategori (`OWNER`) |
| DELETE | `/api/categories/:id` | `category.service.ts` | Menghapus kategori (`OWNER`) |

### Produk

| Method | Path | Service | Keterangan |
|---|---|---|---|
| GET | `/api/products` | `product.service.ts` | Mengambil daftar produk beserta filter, pencarian, sort, dan paginasi |
| GET | `/api/products/:id` | `product.service.ts` | Mengambil detail satu produk |
| POST | `/api/products` | `product.service.ts` | Membuat produk baru beserta upload gambar opsional (`multipart/form-data`, `OWNER`) |
| PATCH | `/api/products/:id` | `product.service.ts` | Memperbarui data produk (`OWNER`) |
| DELETE | `/api/products/:id` | `product.service.ts` | Menonaktifkan produk (`OWNER`) |

### Stok dan Daftar Restock

| Method | Path | Service | Keterangan |
|---|---|---|---|
| GET | `/api/stock-movements` | `stock.service.ts` | Mengambil riwayat pergerakan stok sesuai filter dan paginasi |
| POST | `/api/stock-movements` | `stock.service.ts` | Mencatat pergerakan stok masuk (`IN`) atau keluar (`OUT`) |
| POST | `/api/stock-adjustments` | `stock.service.ts` | Mencatat penyesuaian stok manual (`OWNER`) |
| GET | `/api/stock/summary` | `stock.service.ts` | Mengambil ringkasan jumlah produk normal, menipis, dan habis |
| GET | `/api/restock-list` | `restock.service.ts` | Mengambil daftar produk yang perlu diisi ulang |

### Analitik Risiko Stok

| Method | Path | Service | Keterangan |
|---|---|---|---|
| GET | `/api/analytics/ml-status` | `analytics.service.ts` | Mengambil status kesiapan dan metadata model analisis stok |
| GET | `/api/analytics/stock-risk` | `analytics.service.ts` | Mengambil analisis risiko stok seluruh produk aktif |
| GET | `/api/analytics/stock-risk/:id` | `analytics.service.ts` | Mengambil analisis risiko stok untuk satu produk |

### Asisten AI

| Method | Path | Service | Keterangan |
|---|---|---|---|
| POST | `/api/ai/chat` | `ai.service.ts` | Mengirim pertanyaan ke Asisten AI (timeout `60000` ms) |
| GET | `/api/ai/conversations` | `ai.service.ts` | Mengambil daftar riwayat percakapan pengguna |
| GET | `/api/ai/conversations/:id/messages` | `ai.service.ts` | Mengambil daftar pesan dan `data_terstruktur` dalam satu percakapan |
| DELETE | `/api/ai/conversations/:id` | `ai.service.ts` | Menghapus satu sesi percakapan milik pengguna |

## Konfigurasi Environment Variable

Secara default, frontend bekerja langsung di mode development menggunakan proxy Vite ke `http://localhost:3000`. Jika ingin menunjuk ke host backend berbeda, buat file `.env.local` di dalam folder `frontend/`:

| Variabel | Wajib | Keterangan |
|---|---|---|
| `VITE_API_BASE_URL` | Tidak | Base URL API backend (prioritas pertama; default path relatif `/api`) |
| `VITE_API_URL` | Tidak | Alternatif base URL API backend jika `VITE_API_BASE_URL` tidak diatur |
| `VITE_DEV_PROXY_TARGET` | Tidak | Target server proxy `/api` dan `/uploads` pada `vite.config.ts` (default `http://localhost:3000`) |

## How to Run

### Prasyarat

- Node.js v20.19+ atau v22.12+ dan npm
- Backend server aktif di `http://localhost:3000` (atau sesuai `VITE_DEV_PROXY_TARGET` / `VITE_API_URL`) untuk fitur login dan data live

### 1. Menjalankan Secara Lokal (Development)

Masuk ke direktori `frontend`:

```bash
cd frontend
```

Instal dependensi sesuai lockfile:

```bash
npm ci
```

Jalankan development server Vite:

```bash
npm run dev
```

Aplikasi dapat diakses di `http://localhost:5173` (atau port lain yang ditampilkan di terminal jika `5173` sudah digunakan).

### 2. Pemeriksaan Kode dan Build Production

Jalankan linter ESLint:

```bash
cd frontend
npm run lint
```

Jalankan typecheck TypeScript dan build production ke folder `dist/`:

```bash
cd frontend
npm run build
```

Untuk mencoba hasil build production secara lokal:

```bash
cd frontend
npm run preview
```

## Script NPM

| Script | Fungsi |
|---|---|
| `npm run dev` | Menjalankan development server Vite |
| `npm run build` | Menjalankan `tsc -b` lalu membuat bundle production di `dist/` |
| `npm run lint` | Menjalankan ESLint pada seluruh proyek frontend |
| `npm run preview` | Menyajikan hasil build production dari `dist/` untuk pratinjau lokal |
