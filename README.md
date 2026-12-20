# Aplikasi Pengelolaan Stok & Daftar Restock — Warung Sembako Mbak Hesti

**Capstone Project Asah 2026** (*led by Dicoding, supported by GoTo*)  
**ID Tim:** `A26-CS153` · **UMKM Mitra:** Warung Sembako Mbak Hesti

Aplikasi web responsif untuk membantu Pemilik Warung (`OWNER`) dan Penjaga Warung (`KEEPER`) memantau persediaan barang secara real-time, mencatat pergerakan stok masuk dan keluar, menyusun daftar belanja ulang (*restock*) otomatis, melihat analisis risiko stok berbasis Machine Learning, serta berkonsultasi dengan Asisten AI berbasis data aktual database.

---

## Latar Belakang Masalah

Pengelolaan stok di Warung Sembako Mbak Hesti sebelumnya dilakukan secara manual dengan memeriksa rak/etalase dan mencatat barang menipis di buku belanja, yang menimbulkan beberapa kendala utama:

1. Pengecekan stok memakan waktu dan rawan terlewat saat melayani pembeli.
2. Barang yang harus dibeli ulang sering terlupakan hingga stok telanjur habis.
3. Penjaga warung dan pemilik tidak memiliki satu sumber data harga, stok, dan pemasok yang seragam.
4. Tidak adanya pencatatan riwayat barang masuk/keluar menyulitkan pemantauan barang yang cepat habis.

---

## Fitur Utama

- **Autentikasi & Hak Akses Berbasis Peran (RBAC):** Login JWT dengan mekanisme *refresh token* (rotasi & pencabutan di database) untuk peran `OWNER` dan `KEEPER`.
- **Manajemen Kategori & Produk:** Pengelolaan kategori serta katalog produk fisik (`fisik`) dan digital/non-fisik (`non-fisik`), lengkap dengan pemasok, harga beli, harga jual, batas minimum stok, dan unggah gambar (S3 atau disk lokal fallback).
- **Pencatatan Pergerakan & Penyesuaian Stok:** Pencatatan barang masuk (`IN`) dan keluar (`OUT`) oleh `OWNER` maupun `KEEPER` secara atomik, penolakan otomatis jika stok keluar melebihi saldo, serta penyesuaian stok fisik (*stock adjustment*) khusus `OWNER`.
- **Status Stok & Daftar Restock Otomatis:** Perhitungan otomatis status `Normal`, `Menipis`, dan `Habis` pada sisi backend; produk menipis atau habis otomatis masuk ke Daftar Restock lengkap dengan selisih terhadap batas minimum.
- **Analisis Risiko Stok (Machine Learning):** Integrasi ke layanan FastAPI K-Means Clustering (`warung_stock_risk_kmeans`) untuk mengelompokkan posisi risiko stok fisik menjadi `Kritis`, `Waspada`, dan `Aman` sebagai informasi pendukung prioritas belanja.
- **Asisten AI Warung (Generative AI):** Chatbot berbasis *function/tool calling* bersifat baca (*read-only*) ke database dan ML Service, dilengkapi riwayat percakapan persisten dan penolakan sopan untuk pertanyaan di luar konteks warung.
- **Manajemen Akun Penjaga (`KEEPER`):** Halaman khusus `OWNER` untuk menambah, mengubah, mengaktifkan, maupun menonaktifkan akun penjaga beserta pencabutan sesi aktif seketika.

---

## Arsitektur Sistem

```mermaid
flowchart LR
    User["Browser (Desktop / Mobile)"] --> Nginx["Nginx Reverse Proxy"]
    Nginx -->|"/ (SPA)"| FE["Frontend (React 19 + Vite + Axios)"]
    Nginx -->|"/api/* & /uploads/*"| BE["Backend REST API (Express v5 + TypeScript + Prisma)"]
    FE -->|"/api/*"| BE
    BE --> DB[("PostgreSQL (Data Utama & Riwayat Chat AI)")]
    BE --> Storage["Object Storage S3 / Disk Lokal"]
    BE -->|"X-API-Key"| ML["ML Service (FastAPI K-Means Clustering)"]
    BE -->|"Tool Calling"| LLM["LLM Provider (Gemini / OpenAI / Groq)"]
```

Prinsip komunikasi utama:
- Frontend hanya berkomunikasi dengan Backend melalui HTTP API (`/api/*`) menggunakan Axios dan tidak pernah mengakses database, ML Service, atau penyedia LLM secara langsung.
- Status stok (`NORMAL`, `LOW`, `OUT_OF_STOCK`) dan Daftar Restock selalu dihitung secara deterministik oleh Backend dari database PostgreSQL.
- Hasil klasterisasi ML bersifat informasi pendukung posisi stok saat ini dan bukan prediksi waktu habis barang.

---

## Struktur Monorepo & Dokumentasi Sub-Proyek

Repositori ini dibagi menjadi beberapa modul mandiri sesuai peran masing-masing layanan:

```text
app-sembako/
├── frontend/                  # Aplikasi web SPA (React + Vite + Tailwind CSS v4)
├── backend/                   # Server REST API, Prisma ORM, RBAC, integrasi ML & Gen AI
├── ml-service/                # Layanan REST API FastAPI untuk model klasterisasi risiko stok
├── inventory-analytics/       # Pipeline Data Science (wrangling, EDA, modeling, dasbor Streamlit)
├── nginx/                     # Konfigurasi reverse proxy Nginx (dev & production SSL)
├── docker-compose.yml         # Definisi layanan dasar Docker (backend & nginx)
├── docker-compose.override.yml# Konfigurasi override untuk development lokal
├── docker-compose.prod.yml    # Konfigurasi production (backend, frontend, nginx, certbot)
└── README.md                  # Dokumentasi utama repositori
```

### Tautan Dokumentasi Detail Tiap Sub-Proyek

| Modul | Lokasi & Dokumentasi | Deskripsi |
|---|---|---|
| **Frontend** | [`frontend/README.md`](frontend/README.md) | Aplikasi web SPA responsif, Design System v2.0, rute halaman, dan integrasi Axios + SWR. |
| **Backend** | [`backend/README.md`](backend/README.md) | Server Express v5 TypeScript, skema Prisma PostgreSQL, autentikasi JWT, API bisnis. |
| **ML Service** | [`ml-service/README.md`](ml-service/README.md) | Layanan FastAPI model K-Means (`warung_stock_risk_kmeans`) untuk klasifikasi klaster risiko stok dan uji API. |
| **Data Science** | [`inventory-analytics/README.md`](inventory-analytics/README.md) | Pipeline data wrangling, EDA, visualisasi temuan, eksperimen clustering, paket handoff tim, dan dasbor Streamlit. |

---

## Tech Stack

| Layer | Teknologi Utama |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Zustand, SWR, Axios, Lucide Icons |
| **Backend** | Node.js v22+, TypeScript, Express.js v5, Prisma ORM v7, Zod v4, JWT (`jsonwebtoken`), Bcrypt, Multer, AWS SDK S3 |
| **Database** | PostgreSQL (Supabase / Docker) |
| **ML Service** | Python 3.12, FastAPI, Uvicorn, scikit-learn (K-Means), Pydantic |
| **Generative AI** | Gemini API (default), dengan dukungan opsional OpenAI / Groq via *function calling* di backend |
| **Data Science** | Python, Pandas, NumPy, Scikit-Learn, Matplotlib/Seaborn, Streamlit, Plotly |
| **Infrastruktur** | Docker, Docker Compose, Nginx (Reverse Proxy & HTTPS/Certbot) |

---

## Cara Menjalankan Proyek

### 1. Menjalankan Secara Lokal (Per Layanan)

Siapkan **PostgreSQL** aktif terlebih dahulu, lalu jalankan layanan secara berurutan:

#### A. Backend (`http://localhost:3000`)
```bash
cd backend
npm install
cp .env.example .env
# Lengkapi DATABASE_URL, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, FRONTEND_URL, ML_SERVICE_URL, dan GEMINI_API_KEY
npx prisma migrate deploy
npx prisma generate
npm run dev
```

#### B. ML Service (`http://localhost:8000`)
```bash
cd ml-service
python -m venv .venv
source .venv/bin/activate   # Windows PowerShell: .\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

#### C. Frontend (`http://localhost:5173`)
```bash
cd frontend
npm ci
npm run dev
```
> Secara default pada mode development, Vite otomatis meneruskan request `/api` dan `/uploads` ke `http://localhost:3000`. Panduan preview UI tanpa backend tersedia di [`frontend/VISUAL_PREVIEW_GUIDE.md`](frontend/VISUAL_PREVIEW_GUIDE.md).

#### D. Pipeline Data Science & Dasbor Streamlit (Opsional)
Ikuti langkah instalasi dan urutan eksekusi pipeline `01`–`11` pada [`inventory-analytics/README.md`](inventory-analytics/README.md).

---

### 2. Menjalankan dengan Docker Compose

Pastikan file `backend/.env` sudah dikonfigurasi, lalu jalankan dari root repositori (`app-sembako/`):

- **Mode Development:**
  ```bash
  docker compose up --build
  ```
- **Mode Production (dengan Frontend static build, Nginx SSL, dan Certbot):**
  ```bash
  docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
  ```

---

## Kontributor (`A26-CS153`)

| ID Peserta | Nama | Learning Path | Penanggung Jawab |
|---|---|---|---|
| `FS471B6Y1121` | Muhammad Defrizal | AI Full-Stack Developer | UI/UX, frontend, design system |
| `FS471B6Y0121` | Akbar Vabiansyah | AI Full-Stack Developer | Backend, database, autentikasi |
| `FS471B6Y1867` | Dika Ramadhani | AI Full-Stack Developer | Integrasi, testing, deployment |
| `DS119B6Y1346` | Naufal Fakhri | Data Science Specialist | EDA, analisis, visualisasi |
| `DS702B6Y0244` | Aris Mulyadi | Data Science Specialist | Data wrangling, preprocessing |
| `AE524B6Y1131` | Muhammad Fadhil Azkiya | Next-Gen AI Engineer | Clustering, FastAPI, AI Assistant |

---

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT License](LICENSE).

