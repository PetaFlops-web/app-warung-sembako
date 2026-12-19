import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import { ArrowLeft, Bot, Cpu, Pencil, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { getProductStockRisk } from '../../services/analytics.service';
import type { ProductItem } from '../../types/product';
import { formatRupiah } from '../../utils/format';
import { resolveAssetUrl } from '../../utils/asset';
import {
  formatStockDifference,
  formatStockRatioPercent,
  getRiskBadgePresentation,
} from '../../utils/risk';
import { formatStockQuantity, getStockBadgeInfo } from '../../utils/stock';

export interface ProductDetailViewProps {
  product: ProductItem;
  isOwner: boolean;
  isPreviewMode?: boolean;
  onBack: () => void;
  onEdit: (product: ProductItem) => void;
  onDelete: (product: ProductItem) => void;
}

// Tampilan detail produk responsif untuk OWNER dan KEEPER sesuai desain Figma.
export function ProductDetailView({
  product,
  isOwner,
  isPreviewMode = false,
  onBack,
  onEdit,
  onDelete,
}: ProductDetailViewProps) {
  const navigate = useNavigate();
  const isTracked = product.jenis_persediaan === 'fisik';
  const stockBadge = getStockBadgeInfo(product);
  const resolvedImageUrl = resolveAssetUrl(product.gambar_url);

  const {
    data: productRiskData,
    isLoading: isProductRiskLoading,
    error: productRiskError,
  } = useSWR(
    !isPreviewMode ? (['analytics-product-risk', product.id] as const) : null,
    ([, id]) => getProductStockRisk(id),
  );

  const riskItem = productRiskData?.analisis_risiko ?? null;
  const riskBadge = riskItem ? getRiskBadgePresentation(riskItem.risk_category) : null;
  const RiskBadgeIcon = riskBadge?.Icon;

  const handleAskAiForProduct = () => {
    if (isPreviewMode) {
      return;
    }
    const prompt = `Tolong jelaskan kondisi stok dan risiko habis untuk produk "${product.nama}".`;
    navigate(`/assistant?q=${encodeURIComponent(prompt)}`);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb navigasi kembali ke daftar produk */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body">
        <button
          type="button"
          onClick={onBack}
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
        <span className="text-text-secondary">Detail produk</span>
      </nav>

      {/* Header judul produk dan tombol aksi khusus OWNER */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-heading-1 text-text-primary">{product.nama}</h1>
            {isPreviewMode && (
              <span className="inline-flex items-center rounded-control border border-accent/40 bg-accent/15 px-2.5 py-0.5 text-caption font-semibold text-text-primary">
                DATA SIMULASI
              </span>
            )}
          </div>
          <p className="text-body text-text-secondary">Informasi produk dan status persediaan saat ini.</p>
        </div>

        {isOwner && (
          <div className="flex flex-col gap-3 sm:flex-row md:shrink-0">
            <Button variant="secondary" onClick={() => onEdit(product)} className="w-full sm:w-auto">
              <span className="inline-flex items-center gap-2">
                <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Edit</span>
              </span>
            </Button>
            <Button variant="danger" onClick={() => onDelete(product)} className="w-full sm:w-auto">
              <span className="inline-flex items-center gap-2">
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Hapus</span>
              </span>
            </Button>
          </div>
        )}
      </div>

      {/* Konten utama detail produk: kartu gambar & kartu informasi */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-dialog border border-border bg-surface p-6 lg:col-span-4">
          <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-control border border-border bg-background">
            {resolvedImageUrl ? (
              <img src={resolvedImageUrl} alt={product.nama} className="h-full w-full object-cover" />
            ) : (
              <div className="flex flex-col items-center gap-2 p-6 text-center text-text-secondary">
                <svg
                  className="h-12 w-12 text-primary/60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                  <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
                <span className="text-caption">Belum ada gambar produk</span>
              </div>
            )}
          </div>

          <p className="mt-3 text-caption text-text-secondary">
            {isPreviewMode
              ? product.gambar_url
                ? 'Pratinjau gambar lokal · data simulasi'
                : 'Gambar ilustrasi · data simulasi'
              : resolvedImageUrl
                ? 'Gambar produk'
                : 'Belum ada gambar produk'}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-control border px-2.5 py-1 text-caption font-semibold ${stockBadge.className}`}
            >
              {stockBadge.label}
            </span>
            <span className="inline-flex items-center rounded-control border border-primary/30 bg-primary-soft px-2.5 py-1 text-caption font-semibold text-primary">
              {product.aktif ? 'Aktif' : 'Nonaktif'}
            </span>
          </div>
        </div>

        <div className="rounded-dialog border border-border bg-surface p-6 lg:col-span-8">
          <h2 className="text-heading-3 text-text-primary">Informasi Produk</h2>

          <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
            <div>
              <dt className="text-caption text-text-secondary">Kategori</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">{product.kategori.nama}</dd>
            </div>

            <div>
              <dt className="text-caption text-text-secondary">Satuan</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">{product.satuan}</dd>
            </div>

            <div>
              <dt className="text-caption text-text-secondary">Pemasok</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">
                {product.pemasok && product.pemasok.trim().length > 0 ? product.pemasok : '—'}
              </dd>
            </div>

            {isOwner && (
              <div>
                <dt className="text-caption text-text-secondary">Harga beli</dt>
                <dd className="mt-1 text-body font-semibold text-text-primary">
                  {typeof product.harga_beli === 'number' ? formatRupiah(product.harga_beli) : '—'}
                </dd>
              </div>
            )}

            <div>
              <dt className="text-caption text-text-secondary">Harga jual</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">{formatRupiah(product.harga_jual)}</dd>
            </div>

            <div>
              <dt className="text-caption text-text-secondary">Jenis persediaan</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">
                {isTracked ? 'Dipantau (Fisik)' : 'Tidak Dipantau (Non-Fisik)'}
              </dd>
            </div>

            <div>
              <dt className="text-caption text-text-secondary">Stok saat ini</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">
                {isTracked ? `${formatStockQuantity(product.jumlah_stok)} ${product.satuan}` : '—'}
              </dd>
            </div>

            <div>
              <dt className="text-caption text-text-secondary">Stok minimum</dt>
              <dd className="mt-1 text-body font-semibold text-text-primary">
                {isTracked ? `${formatStockQuantity(product.stok_minimum)} ${product.satuan}` : '—'}
              </dd>
            </div>
          </dl>

          {!isTracked && (
            <div className="mt-6 rounded-control border border-border bg-background px-4 py-3 text-body text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Produk</span>
          </span> ini tidak memiliki stok fisik yang dipantau.
            </div>
          )}

          <div className="mt-6 rounded-large border border-border bg-surface-subtle p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
                <h3 className="text-label text-text-primary">Perkiraan Risiko Stok</h3>
              </div>

              {riskBadge && RiskBadgeIcon && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-caption font-semibold ${riskBadge.badgeClass}`}
                >
                  <RiskBadgeIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{riskBadge.label}</span>
                </span>
              )}
            </div>

            {isPreviewMode ? (
              <p className="mt-2 text-caption text-text-secondary">
                Ringkasan perkiraan risiko stok tersedia saat aplikasi terhubung ke server.
              </p>
            ) : isProductRiskLoading && !riskItem ? (
              <p className="mt-2 text-caption text-text-secondary">
                Memuat perkiraan risiko stok…
              </p>
            ) : productRiskError && !riskItem ? (
              <p className="mt-2 text-caption text-text-secondary">
                Perkiraan risiko stok belum tersedia saat ini. Anda masih dapat membuka menu
                Analisis Risiko atau bertanya ke Asisten AI.
              </p>
            ) : riskItem ? (
              <div className="mt-2.5 space-y-2">
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-caption text-text-secondary tabular-nums">
                  <span>
                    Perbandingan:{' '}
                    <strong className="text-text-primary">
                      {formatStockRatioPercent(riskItem.features?.rasio_stok_minimum)}
                    </strong>
                  </span>
                  <span>
                    Selisih:{' '}
                    <strong className="text-text-primary">
                      {formatStockDifference(riskItem.features?.selisih_stok, riskItem.satuan)}
                    </strong>
                  </span>
                </div>
                <p className="text-caption text-text-secondary">{riskItem.recommendation}</p>
              </div>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button variant="secondary" onClick={onBack}>
              Kembali ke daftar
            </Button>
            {!isPreviewMode && (
              <Button variant="primary" onClick={handleAskAiForProduct}>
                <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tanya Asisten AI</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
