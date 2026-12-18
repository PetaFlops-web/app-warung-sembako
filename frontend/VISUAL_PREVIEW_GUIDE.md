# Panduan Melihat Preview Frontend

Dokumen ini menjelaskan cara menjalankan aplikasi dan membuka halaman frontend yang sudah dikerjakan melalui URL preview development.

## 1. Persiapan

Pastikan repository `app-warung-sembako` sudah dibuka di terminal atau editor.

Buka terminal, lalu masuk ke direktori frontend:

```bash
cd frontend
```

Jalankan development server:

```bash
npm run dev
```

Vite akan menampilkan alamat lokal, biasanya:

```text
http://localhost:5173/
```

Buka alamat yang ditampilkan oleh terminal. Jika port `5173` sedang digunakan, Vite mungkin memilih port lain, misalnya `5174`. Dalam kondisi tersebut, gunakan port yang benar-benar ditampilkan di terminal.

Biarkan terminal dengan development server tetap berjalan selama preview digunakan.

## 2. URL Preview Halaman

Gunakan URL berikut pada browser. Ganti `5173` apabila Vite menggunakan port yang berbeda.

| Halaman | URL |
|---|---|
| Login | `http://localhost:5173/?preview=login` |
| Dashboard OWNER | `http://localhost:5173/?preview=dashboard&role=OWNER` |
| Dashboard KEEPER | `http://localhost:5173/?preview=dashboard&role=KEEPER` |
| Kategori OWNER | `http://localhost:5173/?preview=categories&role=OWNER` |
| Kategori KEEPER | `http://localhost:5173/?preview=categories&role=KEEPER` |
| Produk OWNER | `http://localhost:5173/?preview=products&role=OWNER` |
| Produk KEEPER | `http://localhost:5173/?preview=products&role=KEEPER` |

Preview ini menggunakan data simulasi dan role simulasi. Preview bukan proses login atau autentikasi sungguhan.

## 3. Melihat State Produk

Halaman Produk menyediakan beberapa state preview melalui parameter `state`:

| State | URL |
|---|---|
| Loading | `http://localhost:5173/?preview=products&role=OWNER&state=loading` |
| Empty | `http://localhost:5173/?preview=products&role=OWNER&state=empty` |
| Error | `http://localhost:5173/?preview=products&role=OWNER&state=error` |

Tanpa parameter `state`, halaman Produk menampilkan daftar data simulasi normal.

## 4. Memeriksa Tampilan Desktop dan Mobile

Preview menggunakan halaman yang responsif. Untuk memeriksa ukuran layar:

1. Buka salah satu URL preview.
2. Buka Developer Tools browser dengan `F12` atau `Ctrl + Shift + I`.
3. Aktifkan Device Toolbar dengan `Ctrl + Shift + M` (pada sebagian browser, gunakan tombol Device Toolbar di Developer Tools).
4. Masukkan ukuran viewport yang ingin diperiksa.

Ukuran acuan visual QA:

| Perangkat | Viewport |
|---|---:|
| Desktop | `1440 × 900` |
| Mobile | `390 × 844` |

Periksa layout, navigasi, tabel atau kartu, modal, form, dialog, dan kemungkinan overflow pada masing-masing ukuran.

## 5. Hal yang Perlu Diketahui

- URL `localhost` hanya dapat dibuka dari komputer yang menjalankan development server tersebut.
- Preview hanya aktif pada development server (`npm run dev`). Preview tidak menjadi halaman publik dan tidak diaktifkan pada build produksi.
- Jika membuka `/` tanpa parameter preview, aplikasi menampilkan LoginPage sebagai halaman default.
- Jika halaman tidak dapat dibuka, pastikan terminal masih menjalankan `npm run dev` dan gunakan host serta port yang tercetak di terminal.
- Perubahan kode biasanya akan diperbarui otomatis oleh Vite. Jika tampilan belum berubah, coba refresh browser.
- Semua data dan aksi yang tersedia pada preview saat ini bersifat simulasi lokal; belum terhubung ke API backend.

## 6. Menghentikan Development Server

Kembali ke terminal tempat Vite berjalan, lalu tekan:

```text
Ctrl + C
```

Development server akan berhenti dan URL preview tidak lagi dapat diakses sampai server dijalankan kembali.
