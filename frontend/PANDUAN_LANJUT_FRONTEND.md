# Panduan Melanjutkan Pengembangan Frontend

Panduan ini menjelaskan cara menyiapkan project frontend di komputer atau laptop lain, menjalankannya, melanjutkan pekerjaan, dan mengirim perubahan ke GitHub. Fokus perubahan dalam panduan ini adalah folder `frontend`; folder `backend` hanya perlu dijalankan jika frontend sudah membutuhkan API.

## 1. Gambaran frontend saat ini

Frontend menggunakan:

- React 19 dan TypeScript
- Vite 8 sebagai development server dan build tool
- Tailwind CSS 4
- React Router 7 dan Axios sebagai dependency yang sudah tersedia
- Font Manrope
- npm dengan lockfile `package-lock.json`

Entry point aplikasi ada di `src/main.tsx`, sedangkan tampilan awal ada di `src/App.tsx`. Saat panduan ini dibuat, `App.tsx` masih berupa tampilan fondasi awal; jangan menganggap halaman, autentikasi, atau integrasi API sudah selesai hanya karena dependency untuk itu tersedia.

Perintah frontend yang tersedia:

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan development server Vite |
| `npm run build` | Memeriksa TypeScript lalu membuat build produksi di `dist` |
| `npm run lint` | Menjalankan ESLint |
| `npm run preview` | Menyajikan hasil build lokal untuk preview |

Saat ini belum ada script `npm test` di `package.json`.

## 2. Persiapan di laptop baru

Install terlebih dahulu:

1. **Git**, untuk mengambil dan mengirim perubahan repository.
2. **Node.js**, versi `20.19.0` atau lebih baru pada jalur 20.x, atau `22.12.0` atau lebih baru pada jalur 22.x. Versi Node 22 LTS yang masih didukung disarankan.
3. **Visual Studio Code** atau editor lain yang mendukung TypeScript/React.
4. Koneksi internet saat pertama kali mengunduh dependency.

Buka PowerShell dan pastikan Git, Node.js, dan npm tersedia:

```powershell
git --version
node --version
npm --version
```

Jika perintah tidak dikenali setelah instalasi, tutup dan buka kembali terminal atau VS Code. Periksa juga bahwa versi Node memenuhi persyaratan di atas.

## 3. Clone repository dan install dependency

Clone repository satu kali di laptop baru. Ganti lokasi folder tujuan sesuai kebutuhan:

```powershell
cd "D:\Projects"
git clone https://github.com/PetaFlops-web/app-warung-sembako.git
cd app-warung-sembako
```

Install dependency frontend dari folder `frontend`:

```powershell
cd frontend
npm ci
```

Gunakan `npm ci`, bukan `npm install`, untuk menyiapkan instalasi yang konsisten dengan `package-lock.json`. Perintah ini mengunduh ulang dependency; jangan menyalin folder `node_modules` dari komputer lama. File `package-lock.json` harus disimpan dan ikut di-commit jika dependency memang berubah.

## 4. File konfigurasi lokal

File `.env` dan variasi environment lokal di `frontend` diabaikan Git. Artinya file tersebut **tidak ikut terbawa saat clone** dan tidak boleh dipakai untuk memindahkan konfigurasi antar komputer.

Jika fitur yang sedang dikerjakan memerlukan API:

1. Minta alamat API lokal yang benar dan instruksi menjalankan backend dari orang yang mengelola backend.
2. Buat file `frontend/.env.local` di laptop baru. Contoh format (gunakan alamat yang sudah dikonfirmasi untuk lingkungan Anda):

   ```dotenv
   VITE_API_URL=http://localhost:3000
   ```

3. Pastikan implementasi frontend memang membaca `import.meta.env.VITE_API_URL`. Ubah port contoh di atas jika port backend berbeda.
4. Setelah mengubah file environment, hentikan lalu jalankan ulang `npm run dev`.

**Kondisi saat ini:** terdapat konfigurasi `VITE_API_URL` lokal yang tidak dilacak Git, tetapi source frontend saat ini belum menggunakannya. Jadi alamat dan port di atas hanya contoh; pastikan dengan pengelola backend sebelum mengandalkannya.

Jangan memasukkan password, token, private key, atau credential ke source frontend atau file environment yang di-commit. Nilai `VITE_*` akan dimasukkan ke bundle browser dan bisa dilihat oleh pengguna; nilai tersebut bukan tempat menyimpan rahasia.

## 5. Menjalankan dan memeriksa frontend

Dari folder `frontend`:

```powershell
npm run dev
```

Buka URL yang ditampilkan Vite di terminal, biasanya `http://localhost:5173`. Jika port itu sedang digunakan, Vite dapat memilih port lain; gunakan URL yang benar-benar tercetak di terminal. Hentikan server dengan `Ctrl+C`.

Sebelum mengirim perubahan, jalankan:

```powershell
npm run lint
npm run build
```

Build produksi bisa dicoba lokal dengan:

```powershell
npm run preview
```

Jalankan perintah-perintah tersebut dari folder `frontend`. Periksa hasil perintah sampai selesai dan jangan mengirim perubahan jika ada error yang diperkenalkan oleh pekerjaan Anda.

## 6. Alur melanjutkan project antar komputer

### Sebelum meninggalkan komputer lama

Simpan pekerjaan ke remote GitHub agar tersedia saat clone/pindah komputer:

```powershell
git status
git add frontend
git commit -m "feat(frontend): jelaskan perubahan"
git push
```

Sesuaikan pesan commit dengan isi pekerjaan. Pastikan perubahan yang ingin dibawa sudah ter-commit dan ter-push pada branch yang benar. Jika pekerjaan belum siap di-commit, jangan hapus atau menimpa file lokal; pindahkan dengan cara yang aman dan periksa kembali hasilnya.

### Saat mulai bekerja di komputer mana pun

Dari root repository:

```powershell
git status
git branch --show-current
git fetch origin
git pull --ff-only
```

`git pull --ff-only` aman untuk memperbarui branch tanpa membuat merge commit otomatis. Jika Git melaporkan konflik atau tidak dapat fast-forward, berhenti dan selesaikan situasinya dengan meninjau perubahan terlebih dahulu; jangan menghapus perubahan lokal secara paksa.

Untuk memulai pekerjaan baru, buat branch dari branch dasar yang disepakati tim:

```powershell
git switch <branch-dasar>
git pull --ff-only
git switch -c feat/nama-pekerjaan
```

Jika melanjutkan branch yang sudah ada di remote:

```powershell
git fetch origin
git switch --track origin/<nama-branch>
git pull --ff-only
```

Ganti placeholder dalam tanda `<...>` dengan nama branch yang sebenarnya. Hindari mengerjakan fitur langsung di branch orang lain tanpa koordinasi.

### Setelah perubahan selesai

Jalankan pemeriksaan, lihat file yang berubah, lalu commit dan push:

```powershell
npm run lint
npm run build
git status
git diff
git add frontend
git commit -m "feat(frontend): jelaskan perubahan"
git push -u origin <nama-branch>
```

Untuk branch yang sudah memiliki upstream, `git push` biasanya cukup. Setelah push, buat atau perbarui Pull Request sesuai alur tim dan minta review sebelum perubahan digabungkan.

## 7. Bagian frontend yang biasanya diubah

- `src/App.tsx`: komposisi tampilan utama atau komponen halaman awal.
- `src/main.tsx`: bootstrap React dan import stylesheet/font global.
- `src/index.css`: style global dan konfigurasi CSS/Tailwind.
- `src/components/`: komponen UI yang digunakan ulang. Komponen dasar yang tersedia saat ini berada di `src/components/ui/`.
- `public/`: aset statis yang disalin apa adanya ke build.
- `index.html`: dokumen HTML utama.
- `vite.config.ts`: konfigurasi Vite dan plugin.
- `package.json` serta `package-lock.json`: script dan dependency frontend.

Ikuti pola dan style yang sudah ada ketika menambah file. Jangan mengubah backend untuk pekerjaan frontend kecuali memang diperlukan dan sudah dikoordinasikan. Perubahan dependency sebaiknya dilakukan hanya jika dibutuhkan; setelahnya jalankan ulang pemeriksaan dan commit `package.json` bersama `package-lock.json`.

## 8. Pemecahan masalah umum

### `node`, `npm`, atau `git` tidak dikenali

- Pastikan aplikasinya sudah ter-install dan tambahkan ke `PATH` jika installer meminta.
- Tutup dan buka kembali terminal/VS Code.
- Jalankan ulang `node --version`, `npm --version`, atau `git --version`.

### `npm ci` gagal

- Pastikan terminal berada di `frontend` dan `package-lock.json` tersedia.
- Periksa koneksi internet serta kompatibilitas versi Node.
- Jika ada perubahan dependency yang belum disepakati, jangan hapus lockfile atau menggantinya dengan `npm install` secara spontan. Tinjau perubahan Git terlebih dahulu.

### Aplikasi tidak bisa membuka API

- Pastikan backend sudah berjalan dan alamat serta port API benar.
- Pastikan `frontend/.env.local` memakai nama variabel yang memang dibaca oleh kode.
- Restart Vite setelah mengubah environment.
- Periksa pesan error di terminal Vite dan Developer Tools browser. Jika browser melaporkan CORS, pengaturan biasanya perlu dilakukan pada server/backend dan dikoordinasikan dengan pengelolanya.

### Perubahan lokal hilang atau Git menunjukkan konflik

- Periksa `git status` dan `git diff` sebelum melakukan tindakan apa pun.
- Simpan perubahan lokal terlebih dahulu (misalnya commit sementara atau stash setelah memahami isinya).
- Jangan gunakan perintah yang menghapus perubahan lokal seperti reset paksa atau checkout paksa untuk menyelesaikan konflik.

## 9. Checklist singkat setiap pindah komputer

- [ ] Perubahan terakhir dari komputer sebelumnya sudah di-push ke GitHub.
- [ ] Git dan versi Node.js yang sesuai sudah tersedia.
- [ ] Repository sudah di-clone (cukup sekali di komputer tersebut).
- [ ] `npm ci` berhasil dijalankan dari `frontend`.
- [ ] File konfigurasi lokal dibuat ulang hanya jika diperlukan, tanpa memasukkan rahasia ke Git.
- [ ] Branch yang benar sudah dipilih dan diperbarui.
- [ ] `npm run dev` berhasil dan perubahan diperiksa di browser.
- [ ] `npm run lint` dan `npm run build` berhasil sebelum push.
- [ ] Perubahan sudah di-commit dan di-push ke branch yang sesuai.
