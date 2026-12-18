import { ArrowLeft } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { SelectField } from '../../components/ui/SelectField';
import { TextField } from '../../components/ui/TextField';
import type { CategoryItem } from '../../types/category';
import type { InventoryType, ProductItem } from '../../types/product';
import { resolveAssetUrl } from '../../utils/asset';
import { hasAtMostThreeDecimals } from '../../utils/stock';

export type ProductFormMode = 'add' | 'edit';

export interface ProductFormSubmitValues {
  nama: string;
  kategoriId: string;
  satuan: string;
  pemasok?: string | null;
  hargaBeli?: number;
  hargaJual: number;
  jenisPersediaan: InventoryType;
  stokMinimum: number;
  stokAwal?: number;
  gambarFile?: File | null;
  gambarFileName?: string | null;
  gambarPreviewUrl?: string | null;
}

export interface ProductFormViewProps {
  mode: ProductFormMode;
  categories: readonly CategoryItem[];
  initialProduct?: ProductItem | null;
  isSubmitting?: boolean;
  serverError?: string | null;
  onClearServerError?: () => void;
  isPreviewMode?: boolean;
  onCancel: () => void;
  onSubmit: (values: ProductFormSubmitValues) => void;
}

interface FormErrors {
  nama?: string;
  kategoriId?: string;
  satuan?: string;
  pemasok?: string;
  hargaBeli?: string;
  hargaJual?: string;
  jenisPersediaan?: string;
  stokMinimum?: string;
  stokAwal?: string;
  gambar?: string;
}

const MAX_PRODUCT_NAME_LENGTH = 120;
const MAX_UNIT_LENGTH = 20;
const MAX_SUPPLIER_LENGTH = 100;
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png']);

const INVENTORY_TYPE_OPTIONS = [
  { value: 'fisik', label: 'Dipantau (Fisik)' },
  { value: 'non-fisik', label: 'Tidak Dipantau (Non-Fisik)' },
] as const;

// Form tambah dan edit produk OWNER sesuai desain Figma dan batasan schema PATCH.
export function ProductFormView({
  mode,
  categories,
  initialProduct = null,
  isSubmitting = false,
  serverError = null,
  onClearServerError,
  isPreviewMode = false,
  onCancel,
  onSubmit,
}: ProductFormViewProps) {
  const isEdit = mode === 'edit';

  const [nama, setNama] = useState(() => (isEdit && initialProduct ? initialProduct.nama : ''));
  const [kategoriId, setKategoriId] = useState(() => (isEdit && initialProduct ? initialProduct.kategori.id : ''));
  const [satuan, setSatuan] = useState(() => (isEdit && initialProduct ? initialProduct.satuan : ''));
  const [pemasok, setPemasok] = useState(() => (isEdit && initialProduct?.pemasok ? initialProduct.pemasok : ''));
  const [hargaBeli, setHargaBeli] = useState(() =>
    isEdit && initialProduct && typeof initialProduct.harga_beli === 'number'
      ? String(initialProduct.harga_beli)
      : ''
  );
  const [hargaJual, setHargaJual] = useState(() => (isEdit && initialProduct ? String(initialProduct.harga_jual) : ''));
  const [jenisPersediaan, setJenisPersediaan] = useState<InventoryType>(() =>
    isEdit && initialProduct ? initialProduct.jenis_persediaan : 'fisik'
  );
  const [stokMinimum, setStokMinimum] = useState(() => {
    if (isEdit && initialProduct) {
      return initialProduct.jenis_persediaan === 'non-fisik' ? '0' : String(initialProduct.stok_minimum);
    }
    return '';
  });
  const [stokAwal, setStokAwal] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  // Melacak object URL yang belum diserahkan ke parent agar selalu dibersihkan saat batal/unmount.
  const unsavedPreviewUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (unsavedPreviewUrlRef.current) {
        URL.revokeObjectURL(unsavedPreviewUrlRef.current);
        unsavedPreviewUrlRef.current = null;
      }
    };
  }, []);

  const isNotTracked = jenisPersediaan === 'non-fisik';

  const clearFieldError = (field: keyof FormErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) {
      onClearServerError?.();
    }
  };

  const handleInventoryTypeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextType = event.target.value as InventoryType;
    setJenisPersediaan(nextType);
    clearFieldError('jenisPersediaan');
    clearFieldError('stokMinimum');
    clearFieldError('stokAwal');

    // Sesuai aturan: non-fisik otomatis mengunci stok minimum menjadi 0.
    if (nextType === 'non-fisik') {
      setStokMinimum('0');
      if (!isEdit) {
        setStokAwal('');
      }
    } else if (isEdit && initialProduct?.jenis_persediaan === 'fisik') {
      setStokMinimum(String(initialProduct.stok_minimum));
    } else if (stokMinimum === '0') {
      setStokMinimum('');
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size > MAX_IMAGE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        gambar: 'Gunakan JPEG atau PNG dengan ukuran maksimal 5 MB.',
      }));
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    if (unsavedPreviewUrlRef.current) {
      URL.revokeObjectURL(unsavedPreviewUrlRef.current);
    }

    const nextUrl = URL.createObjectURL(file);
    unsavedPreviewUrlRef.current = nextUrl;
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
    setSelectedFileName(file.name);
    clearFieldError('gambar');
  };

  const handleClearImage = () => {
    if (unsavedPreviewUrlRef.current) {
      URL.revokeObjectURL(unsavedPreviewUrlRef.current);
      unsavedPreviewUrlRef.current = null;
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setSelectedFileName(null);
    clearFieldError('gambar');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateForm = (): { valid: boolean; parsed?: ProductFormSubmitValues } => {
    const nextErrors: FormErrors = {};

    const trimmedNama = nama.trim();
    if (trimmedNama.length === 0) {
      nextErrors.nama = 'Masukkan nama produk.';
    } else if (trimmedNama.length > MAX_PRODUCT_NAME_LENGTH) {
      nextErrors.nama = 'Nama produk maksimal 120 karakter.';
    }

    if (!kategoriId) {
      nextErrors.kategoriId = 'Pilih kategori produk.';
    }

    const trimmedSatuan = satuan.trim();
    if (trimmedSatuan.length === 0) {
      nextErrors.satuan = 'Masukkan satuan produk.';
    } else if (trimmedSatuan.length > MAX_UNIT_LENGTH) {
      nextErrors.satuan = 'Satuan maksimal 20 karakter.';
    }

    const trimmedPemasok = pemasok.trim();
    if (trimmedPemasok.length > MAX_SUPPLIER_LENGTH) {
      nextErrors.pemasok = 'Pemasok maksimal 100 karakter.';
    }

    // Create wajib mengisi harga beli integer >= 0; Edit boleh mengosongkan jika tidak mengubah nilai lama.
    const trimmedHargaBeli = hargaBeli.trim();
    let parsedHargaBeli: number | undefined;
    if (!isEdit) {
      const numericHargaBeli = Number(trimmedHargaBeli);
      if (trimmedHargaBeli.length === 0 || !Number.isInteger(numericHargaBeli) || numericHargaBeli < 0) {
        nextErrors.hargaBeli = 'Masukkan bilangan bulat Rupiah.';
      } else {
        parsedHargaBeli = numericHargaBeli;
      }
    } else if (trimmedHargaBeli.length > 0) {
      const numericHargaBeli = Number(trimmedHargaBeli);
      if (!Number.isInteger(numericHargaBeli) || numericHargaBeli < 0) {
        nextErrors.hargaBeli = 'Masukkan bilangan bulat Rupiah.';
      } else if (numericHargaBeli !== initialProduct?.harga_beli) {
        parsedHargaBeli = numericHargaBeli;
      }
    }

    const trimmedHarga = hargaJual.trim();
    const parsedHarga = Number(trimmedHarga);
    if (trimmedHarga.length === 0 || !Number.isInteger(parsedHarga) || parsedHarga < 0) {
      nextErrors.hargaJual = 'Masukkan bilangan bulat Rupiah.';
    }

    let parsedStokMinimum = 0;
    if (!isNotTracked) {
      const trimmedMin = stokMinimum.trim();
      const numericMin = Number(trimmedMin);
      if (
        trimmedMin.length === 0 ||
        !Number.isFinite(numericMin) ||
        numericMin < 0 ||
        !hasAtMostThreeDecimals(numericMin)
      ) {
        nextErrors.stokMinimum = 'Gunakan maksimal 3 angka desimal.';
      } else {
        parsedStokMinimum = numericMin;
      }
    }

    let parsedStokAwal: number | undefined;
    if (!isEdit && !isNotTracked) {
      const trimmedAwal = stokAwal.trim();
      if (trimmedAwal.length > 0) {
        const numericAwal = Number(trimmedAwal);
        if (!Number.isFinite(numericAwal) || numericAwal < 0 || !hasAtMostThreeDecimals(numericAwal)) {
          nextErrors.stokAwal = 'Gunakan maksimal 3 angka desimal.';
        } else {
          parsedStokAwal = numericAwal;
        }
      }
    }

    if (
      !isEdit &&
      selectedFile !== null &&
      (!ALLOWED_IMAGE_TYPES.has(selectedFile.type) || selectedFile.size > MAX_IMAGE_SIZE_BYTES)
    ) {
      nextErrors.gambar = 'Gunakan JPEG atau PNG dengan ukuran maksimal 5 MB.';
    }

    setErrors(nextErrors);

    const hasAnyError = Object.values(nextErrors).some(Boolean);
    if (hasAnyError) {
      return { valid: false };
    }

    let resolvedPemasok: string | null | undefined;
    if (!isEdit) {
      resolvedPemasok = trimmedPemasok.length > 0 ? trimmedPemasok : undefined;
    } else {
      const initialSupplier = initialProduct?.pemasok?.trim() ?? '';
      if (trimmedPemasok.length === 0 && initialSupplier.length > 0) {
        // Mengirim null secara eksplisit saat pengguna menghapus pemasok pada mode edit.
        resolvedPemasok = null;
      } else if (trimmedPemasok.length > 0 && trimmedPemasok !== initialSupplier) {
        resolvedPemasok = trimmedPemasok;
      }
    }

    return {
      valid: true,
      parsed: {
        nama: trimmedNama,
        kategoriId,
        satuan: trimmedSatuan,
        pemasok: resolvedPemasok,
        hargaBeli: parsedHargaBeli,
        hargaJual: parsedHarga,
        jenisPersediaan,
        stokMinimum: parsedStokMinimum,
        stokAwal: isEdit ? undefined : (parsedStokAwal ?? 0),
        gambarFile: isEdit ? undefined : selectedFile,
        gambarFileName: isEdit ? undefined : selectedFileName,
        gambarPreviewUrl: isEdit ? undefined : previewUrl,
      },
    };
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const result = validateForm();
    if (!result.valid || !result.parsed) {
      return;
    }

    // Pada mode preview, serahkan kepemilikan object URL ke parent agar preview tetap tampil.
    if (isPreviewMode) {
      unsavedPreviewUrlRef.current = null;
    }
    onSubmit(result.parsed);
  };

  const hasErrorBanner = Object.values(errors).some(Boolean);
  const existingImageUrl = isEdit ? resolveAssetUrl(initialProduct?.gambar_url) : null;
  const categoryOptions = categories.map((cat) => ({
    value: cat.id,
    label: cat.name,
  }));

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body">
        <button
          type="button"
          onClick={onCancel}
          className="font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Produk</span>
          </span>
        </button>
        <span className="text-text-secondary" aria-hidden="true">
          /
        </span>
        <span className="text-text-secondary">{isEdit ? 'Edit produk' : 'Tambah produk'}</span>
      </nav>

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-heading-1 text-text-primary">{isEdit ? 'Edit produk' : 'Tambah produk'}</h1>
          {isPreviewMode && (
            <span className="inline-flex items-center rounded-control border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-caption font-semibold text-text-primary">
              DATA SIMULASI
            </span>
          )}
        </div>
        <p className="text-body text-text-secondary">
          {isEdit && initialProduct
            ? `Perbarui informasi ${initialProduct.nama}. Jumlah stok hanya diubah melalui Pergerakan Stok.`
            : isPreviewMode
              ? 'Tambahkan produk baru ke daftar simulasi lokal.'
              : 'Tambahkan produk baru ke daftar produk warung.'}
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-control border border-feedback-danger/30 bg-feedback-danger-bg px-4 py-3 text-body font-medium text-feedback-danger"
        >
          {serverError}
        </div>
      )}

      {hasErrorBanner && (
        <div
          role="alert"
          className="rounded-control border border-stock-out/40 bg-stock-out/10 px-4 py-3 text-body font-medium text-stock-out"
        >
          Periksa isian yang ditandai sebelum menyimpan.
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="rounded-dialog border border-border bg-surface p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <TextField
            name="nama"
            label="Nama produk"
            value={nama}
            onChange={(event) => {
              setNama(event.target.value);
              clearFieldError('nama');
            }}
            placeholder="Contoh: Beras medium 5 kg"
            helperText="Maksimal 120 karakter."
            error={errors.nama}
            required
            disabled={isSubmitting}
            autoComplete="off"
          />

          <SelectField
            name="kategoriId"
            label="Kategori"
            value={kategoriId}
            onChange={(event) => {
              setKategoriId(event.target.value);
              clearFieldError('kategoriId');
            }}
            options={categoryOptions}
            placeholder="Pilih kategori"
            error={errors.kategoriId}
            required
            disabled={isSubmitting}
          />

          <TextField
            name="satuan"
            label="Satuan"
            value={satuan}
            onChange={(event) => {
              setSatuan(event.target.value);
              clearFieldError('satuan');
            }}
            placeholder="Contoh: karung, kg, botol"
            helperText="Maksimal 20 karakter."
            error={errors.satuan}
            required
            disabled={isSubmitting}
            autoComplete="off"
          />

          <TextField
            name="pemasok"
            label="Pemasok (opsional)"
            value={pemasok}
            onChange={(event) => {
              setPemasok(event.target.value);
              clearFieldError('pemasok');
            }}
            placeholder="Contoh: Toko Grosir Makmur"
            helperText="Maksimal 100 karakter."
            error={errors.pemasok}
            disabled={isSubmitting}
            autoComplete="off"
          />

          <TextField
            name="hargaBeli"
            label={isEdit ? 'Harga beli' : 'Harga beli'}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={hargaBeli}
            onChange={(event) => {
              setHargaBeli(event.target.value);
              clearFieldError('hargaBeli');
            }}
            placeholder="Contoh: 60000"
            helperText="Bilangan bulat Rupiah."
            error={errors.hargaBeli}
            required={!isEdit}
            disabled={isSubmitting}
          />

          <TextField
            name="hargaJual"
            label="Harga jual"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={hargaJual}
            onChange={(event) => {
              setHargaJual(event.target.value);
              clearFieldError('hargaJual');
            }}
            placeholder="Contoh: 68000"
            helperText="Bilangan bulat Rupiah."
            error={errors.hargaJual}
            required
            disabled={isSubmitting}
          />

          <SelectField
            name="jenisPersediaan"
            label="Jenis persediaan"
            value={jenisPersediaan}
            onChange={handleInventoryTypeChange}
            options={INVENTORY_TYPE_OPTIONS}
            error={errors.jenisPersediaan}
            required
            disabled={isSubmitting}
          />

          <TextField
            name="stokMinimum"
            label="Stok minimum"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.001"
            value={stokMinimum}
            onChange={(event) => {
              setStokMinimum(event.target.value);
              clearFieldError('stokMinimum');
            }}
            placeholder="Contoh: 8"
            helperText={
              isNotTracked ? 'Otomatis 0 karena produk tidak dipantau.' : 'Maksimal 3 angka desimal · jika dipantau.'
            }
            error={errors.stokMinimum}
            required
            disabled={isSubmitting || isNotTracked}
          />

          {!isEdit && (
            <TextField
              name="stokAwal"
              label="Stok awal (opsional)"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.001"
              value={stokAwal}
              onChange={(event) => {
                setStokAwal(event.target.value);
                clearFieldError('stokAwal');
              }}
              placeholder="Contoh: 10"
              helperText={
                isNotTracked
                  ? 'Tidak berlaku untuk produk tidak dipantau.'
                  : 'Kosongkan jika belum ada stok. Maksimal 3 angka desimal.'
              }
              error={errors.stokAwal}
              disabled={isSubmitting || isNotTracked}
            />
          )}

          {isEdit && (
            <div className="flex flex-col gap-2 md:col-span-2">
              <p className="text-label text-text-primary">Gambar produk saat ini (hanya baca)</p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-control border border-border bg-background">
                  {existingImageUrl ? (
                    <img
                      src={existingImageUrl}
                      alt={initialProduct?.nama ?? 'Gambar produk'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="px-2 text-center text-caption text-text-secondary">Tidak ada gambar</span>
                  )}
                </div>
                <p className="text-caption text-text-secondary">
                  Penggantian gambar belum didukung pada mode edit produk.
                </p>
              </div>
            </div>
          )}

          {!isEdit && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="product-image-input" className="text-label text-text-primary">
                Upload gambar (opsional)
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  id="product-image-input"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleFileChange}
                  disabled={isSubmitting}
                  className="sr-only"
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isSubmitting}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Pilih gambar
                </Button>
                <span className="text-body text-text-secondary">{selectedFileName ?? 'Belum ada gambar'}</span>
                {selectedFileName && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleClearImage}
                    className="text-caption font-semibold text-stock-out hover:underline cursor-pointer"
                  >
                    Hapus
                  </button>
                )}
              </div>

              {errors.gambar ? (
                <p className="text-caption text-stock-out" role="alert">
                  {errors.gambar}
                </p>
              ) : (
                <p className="text-caption text-text-secondary">JPEG atau PNG · maksimal 5 MB</p>
              )}

              {previewUrl && (
                <div className="mt-2 h-24 w-24 overflow-hidden rounded-control border border-border bg-background">
                  <img src={previewUrl} alt="Pratinjau gambar produk" className="h-full w-full object-cover" />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-border pt-6 md:flex-row md:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onCancel}
            className="w-full md:w-auto"
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Menyimpan…"
            className="w-full md:w-auto"
          >
            {isEdit ? 'Simpan perubahan' : 'Simpan produk'}
          </Button>
        </div>
      </form>
    </div>
  );
}
