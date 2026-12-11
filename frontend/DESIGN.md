# Design System v2.0 — Warung Sembako Mbak Hesti

Dokumen ini merangkum spesifikasi **Design System v2.0** berdasarkan `frontend/docs/design-reference/figma/02-Design-System-v2.pdf`.

---

## 1. Color Variables v2.0

### Palet Inti (12 Variabel)
| Kategori | Token | Nilai | Penggunaan |
|---|---|---|---|
| Brand | `brand/primary` | `#2563EB` | Aksi utama, tombol primary, link aktif |
| Brand | `brand/primary-hover` | `#1D4ED8` | Hover state aksi primary |
| Brand | `brand/primary-soft` | `#EFF6FF` | Latar navigasi aktif |
| Background | `background/page` | `#F4F6F9` | Latar utama halaman |
| Surface | `surface/default` | `#FFFFFF` | Card, modal, input, sidebar |
| Surface | `surface/subtle` | `#F8FAFC` | Permukaan sekunder / subtle |
| Text | `text/primary` | `#0F172A` | Judul, teks utama |
| Text | `text/secondary` | `#475569` | Deskripsi, teks pendukung |
| Text | `text/muted` | `#64748B` | Caption, metadata |
| Border | `border/default` | `#E2E8F0` | Pemisah daftar, outline card, batas permukaan |
| Border | `border/strong` | `#CBD5E1` | Outline dengan penekanan lebih kuat |
| Interactive | `interactive/focus` | `#93C5FD` | Token fokus referensi Figma v2.0 |

### Accessibility Overrides (WCAG Non-Text Contrast ≥ 3:1)
Token referensi `interactive/focus` (`#93C5FD`) dipertahankan sesuai Figma v2.0, namun implementasi CSS menambahkan override terpisah agar kontras nonteks mencapai minimal 3:1:
- `--color-focus-ring: #0F172A` — digunakan pada `:focus-visible` untuk kontrol interaktif (`button`, `a`, `input`, `select`, `textarea`, `[tabindex]`).
- `--color-control-border-accessible: #64748B` — digunakan sebagai batas visual kontrol form (`input`, `select`, `textarea`) terhadap latar permukaan.

### Implementation-Only Feedback Aliases
Untuk memisahkan feedback autentikasi/form dari token status stok tanpa mengubah Color Variables Figma v2.0:
- `feedback-danger` (`#B91C1C`) & `feedback-danger-bg` (`#FEE2E2`) — alert error autentikasi/validasi.
- `feedback-success` (`#15803D`) & `feedback-success-bg` (`#DCFCE7`) — alert sukses autentikasi/aksi.

### Palet Status Stok (8 Variabel)
Selalu pasangkan foreground dan background dari status yang sama, dan selalu tampilkan label + ikon (bukan warna saja):

| Status | Foreground | Background | Kondisi |
|---|---|---|---|
| Normal | `#15803D` | `#DCFCE7` | Stok > batas minimum |
| Menipis | `#B45309` | `#FEF3C7` | Stok > 0 dan ≤ batas minimum |
| Habis | `#B91C1C` | `#FEE2E2` | Stok dipantau dan jumlahnya 0 |
| Tidak Dipantau | `#475569` | `#F1F5F9` | Pelacakan stok tidak aktif (`NOT_TRACKED`) |

---

## 2. Typography v2.0 (Poppins)

| Style | Font & Weight | Size / Line Height | Penggunaan |
|---|---|---|---|
| `Display/KPI` | Poppins Bold (700) | `32 / 40 px` | Angka utama pada ringkasan inventaris |
| `Heading/Page` | Poppins Bold (700) | `24 / 32 px` | Judul utama halaman |
| `Heading/Section` | Poppins SemiBold (600) | `18 / 26 px` | Judul kelompok informasi |
| `Body/Default` | Poppins Regular (400) | `14 / 20 px` | Informasi produk dan kondisi stok |
| `Label/Default` | Poppins SemiBold (600) | `14 / 20 px` | Label untuk menjelaskan nilai KPI / form |
| `Caption/Default` | Poppins Medium (500) | `12 / 16 px` | Penanda `DATA SIMULASI`, helper text |

---

## 3. Layout Foundations v2.0

- **Spacing (base unit 4 px):** `4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px`.
  - Inset horizontal konten: `32 px` (desktop), `16 px` (mobile).
  - Jarak vertikal antarbagian: `16 px`.
- **Radius:**
  - `0 px`: Baris tabel
  - `4 px`: Indikator kecil
  - `6 px`: Button dan input (`--radius-control`, tinggi kontrol `44 px`)
  - `8 px`: Panel dan popover
  - `12 px`: Modal (`--radius-dialog`)
  - `999 px`: Badge kapsul
- **Elevation:**
  - Card datar: tanpa drop shadow, gunakan `border/default` (`1 px`).
  - Elevation/Floating (popover/menu): `0 4px 12px 0 rgba(15, 23, 42, 0.10)`.
  - Overlay modal: scrim redup tanpa shadow pada panel modal.

---

## 4. Iconography v2.0 (Lucide Outline)

Standar Lucide outline (`viewBox 24×24`, stroke dasar `2 px`, ujung & sambungan bulat):
- **16 px:** Status stok, baris riwayat, indikator dropdown (`chevron-down`), aksi tabel (`pencil`, `trash-2`).
- **20 px:** Sidebar desktop (`layout-dashboard`, `shapes`, `package`, `arrow-left-right`, `clipboard-list`), Quick Actions (`clipboard-pen`, `sliders-horizontal`, `arrow-down-to-line`, `arrow-up-from-line`), pencarian (`search`), utilitas header (`bell`, `user`).
- **24 px:** Drawer mobile dan tombol Buka/Tutup menu (`menu`, `x`) pada target sentuh minimal `44 × 44 px`.
