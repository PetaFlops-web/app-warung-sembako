import { useNavigate } from 'react-router-dom';
import { ArrowRight, Cpu } from 'lucide-react';
import type { AiStructuredDataItem } from '../../types/ai';
import type {
  MlServiceStatusInfo,
  ProductRiskStatus,
  ProductStockRiskItem,
  StockRiskSummary,
} from '../../types/analytics';
import { formatRupiah } from '../../utils/format';
import {
  formatStockDifference,
  formatStockRatioPercent,
  getRiskBadgePresentation,
} from '../../utils/risk';
import { formatStockQuantity } from '../../utils/stock';

interface AiStructuredDataCardProps {
  item: AiStructuredDataItem;
  isPreviewMode?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asRiskStatus(value: unknown): ProductRiskStatus {
  if (
    value === 'Kritis' ||
    value === 'Waspada' ||
    value === 'Aman' ||
    value === 'Tidak Berlaku' ||
    value === 'Belum Dikonfigurasi'
  ) {
    return value;
  }
  return 'Belum Dikonfigurasi';
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function RiskBadge({ status }: { status: ProductRiskStatus }) {
  const badge = getRiskBadgePresentation(status);
  const Icon = badge.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill px-2 py-0.5 text-caption font-semibold ${badge.badgeClass}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{badge.label}</span>
    </span>
  );
}

// Merender tabel/kartu data terstruktur yang dikembalikan oleh function calling backend AI.
export function AiStructuredDataCard({
  item,
  isPreviewMode = false,
}: AiStructuredDataCardProps) {
  const navigate = useNavigate();

  const handleOpenAnalytics = () => {
    if (!isPreviewMode) {
      navigate('/analytics');
    }
  };

  switch (item.tipe) {
    case 'analisis_risiko_stok': {
      const rows = Array.isArray(item.data)
        ? (item.data.filter(isRecord) as unknown as ProductStockRiskItem[])
        : [];
      const summary = isRecord(item.ringkasan)
        ? (item.ringkasan as unknown as StockRiskSummary)
        : null;

      if (rows.length === 0) {
        return null;
      }

      return (
        <div className="mt-3 overflow-hidden rounded-large border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle px-3.5 py-2.5">
            <p className="text-caption font-semibold text-text-primary">
              Ringkasan Risiko Stok ({rows.length} produk)
            </p>
            {!isPreviewMode && (
              <button
                type="button"
                onClick={handleOpenAnalytics}
                className="inline-flex items-center gap-1 text-caption font-semibold text-primary hover:underline cursor-pointer"
              >
                <span>Lihat Analisis Lengkap</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {summary && (
            <div className="flex flex-wrap gap-2 border-b border-border px-3.5 py-2 text-caption">
              <span className="rounded-pill bg-stock-out-bg px-2 py-0.5 font-semibold text-stock-out">
                Kritis: {asNumber(summary.kritis)}
              </span>
              <span className="rounded-pill bg-stock-low-bg px-2 py-0.5 font-semibold text-stock-low">
                Waspada: {asNumber(summary.waspada)}
              </span>
              <span className="rounded-pill bg-stock-normal-bg px-2 py-0.5 font-semibold text-stock-normal">
                Aman: {asNumber(summary.aman)}
              </span>
              {asNumber(summary.belum_dikonfigurasi) > 0 && (
                <span className="rounded-pill bg-primary-soft px-2 py-0.5 font-semibold text-primary">
                  Belum Diatur: {asNumber(summary.belum_dikonfigurasi)}
                </span>
              )}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-caption">
              <thead>
                <tr className="border-b border-border text-text-secondary">
                  <th className="px-3.5 py-2 font-medium">Produk</th>
                  <th className="px-3 py-2 font-medium">Stok / Min</th>
                  <th className="px-3 py-2 font-medium">Risiko</th>
                  <th className="px-3.5 py-2 font-medium">Perbandingan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.slice(0, 10).map((row) => (
                  <tr key={row.id_produk}>
                    <td className="px-3.5 py-2">
                      <p className="font-semibold text-text-primary">{row.nama}</p>
                      <p className="text-text-muted">{row.kategori?.nama ?? '—'}</p>
                    </td>
                    <td className="px-3 py-2 tabular-nums text-text-primary">
                      {row.jenis_persediaan === 'fisik'
                        ? `${formatStockQuantity(row.jumlah_stok)} / ${formatStockQuantity(row.stok_minimum)} ${row.satuan}`
                        : 'Non-fisik'}
                    </td>
                    <td className="px-3 py-2">
                      <RiskBadge status={asRiskStatus(row.risk_category)} />
                    </td>
                    <td className="px-3.5 py-2 tabular-nums text-text-secondary">
                      {formatStockRatioPercent(row.features?.rasio_stok_minimum)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {rows.length > 10 && (
            <div className="border-t border-border bg-surface-subtle px-3.5 py-2 text-caption text-text-secondary">
              Menampilkan 10 dari {rows.length} produk. Lihat selengkapnya di halaman Analisis Risiko.
            </div>
          )}
        </div>
      );
    }

    case 'analisis_risiko_produk': {
      if (!isRecord(item.data)) {
        return null;
      }
      const row = item.data as unknown as ProductStockRiskItem;

      return (
        <div className="mt-3 rounded-large border border-border bg-surface p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-body font-semibold text-text-primary">{row.nama}</p>
              <p className="text-caption text-text-secondary">{row.kategori?.nama ?? '—'}</p>
            </div>
            <RiskBadge status={asRiskStatus(row.risk_category)} />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-caption sm:grid-cols-4">
            <div className="rounded-control bg-surface-subtle px-2.5 py-2">
              <p className="text-text-muted">Stok</p>
              <p className="font-semibold text-text-primary tabular-nums">
                {formatStockQuantity(row.jumlah_stok)} {row.satuan}
              </p>
            </div>
            <div className="rounded-control bg-surface-subtle px-2.5 py-2">
              <p className="text-text-muted">Minimum</p>
              <p className="font-semibold text-text-primary tabular-nums">
                {formatStockQuantity(row.stok_minimum)} {row.satuan}
              </p>
            </div>
            <div className="rounded-control bg-surface-subtle px-2.5 py-2">
              <p className="text-text-muted">Perbandingan</p>
              <p className="font-semibold text-text-primary tabular-nums">
                {formatStockRatioPercent(row.features?.rasio_stok_minimum)}
              </p>
            </div>
            <div className="rounded-control bg-surface-subtle px-2.5 py-2">
              <p className="text-text-muted">Selisih</p>
              <p className="font-semibold text-text-primary tabular-nums">
                {formatStockDifference(row.features?.selisih_stok, row.satuan)}
              </p>
            </div>
          </div>

          {row.recommendation && (
            <p className="mt-2.5 text-caption text-text-secondary">{row.recommendation}</p>
          )}
        </div>
      );
    }

    case 'status_ml': {
      if (!isRecord(item.data)) {
        return null;
      }
      const ml = item.data as unknown as MlServiceStatusInfo;
      const mappingEntries = isRecord(ml.cluster_mapping)
        ? Object.entries(ml.cluster_mapping)
        : [];

      return (
        <div className="mt-3 rounded-large border border-border bg-surface p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
              <p className="text-caption font-semibold text-text-primary">
                Analisis Stok Otomatis
              </p>
            </div>
            <span
              className={`rounded-pill px-2 py-0.5 text-caption font-semibold ${
                ml.model_loaded
                  ? 'bg-stock-normal-bg text-stock-normal'
                  : 'bg-stock-out-bg text-stock-out'
              }`}
            >
              {ml.model_loaded ? 'Aktif' : 'Belum Siap'}
            </span>
          </div>

          {mappingEntries.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {mappingEntries.map(([clusterId, label]) => (
                <span
                  key={clusterId}
                  className="rounded-pill border border-border bg-surface-subtle px-2 py-0.5 text-caption text-text-secondary"
                >
                  {String(label)}
                </span>
              ))}
            </div>
          )}
        </div>
      );
    }

    case 'ringkasan_stok': {
      if (!isRecord(item.data)) {
        return null;
      }
      const s = item.data;

      return (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-large border border-border bg-surface p-3">
            <p className="text-caption text-text-muted">Total Produk</p>
            <p className="mt-1 text-heading-section text-text-primary tabular-nums">
              {asNumber(s['total_produk'])}
            </p>
          </div>
          <div className="rounded-large border border-border bg-surface p-3">
            <p className="text-caption text-stock-normal">Normal</p>
            <p className="mt-1 text-heading-section text-stock-normal tabular-nums">
              {asNumber(s['jumlah_normal'])}
            </p>
          </div>
          <div className="rounded-large border border-border bg-surface p-3">
            <p className="text-caption text-stock-low">Menipis</p>
            <p className="mt-1 text-heading-section text-stock-low tabular-nums">
              {asNumber(s['jumlah_stok_rendah'])}
            </p>
          </div>
          <div className="rounded-large border border-border bg-surface p-3">
            <p className="text-caption text-stock-out">Habis</p>
            <p className="mt-1 text-heading-section text-stock-out tabular-nums">
              {asNumber(s['jumlah_stok_habis'])}
            </p>
          </div>
        </div>
      );
    }

    case 'daftar_restock': {
      const rows = Array.isArray(item.data) ? item.data.filter(isRecord) : [];
      if (rows.length === 0) {
        return null;
      }

      return (
        <div className="mt-3 overflow-hidden rounded-large border border-border bg-surface">
          <div className="border-b border-border bg-surface-subtle px-3.5 py-2 text-caption font-semibold text-text-primary">
            Daftar Restock ({rows.length} produk)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-caption">
              <thead>
                <tr className="border-b border-border text-text-secondary">
                  <th className="px-3.5 py-2 font-medium">Produk</th>
                  <th className="px-3 py-2 font-medium">Stok / Min</th>
                  <th className="px-3.5 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.slice(0, 10).map((row, idx) => {
                  const statusKode = asString(row['status_stok_kode']);
                  const isOut = statusKode === 'OUT_OF_STOCK';
                  return (
                    <tr key={asString(row['id_produk'], String(idx))}>
                      <td className="px-3.5 py-2 font-semibold text-text-primary">
                        {asString(row['nama'], '—')}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-text-secondary">
                        {formatStockQuantity(asNumber(row['jumlah_stok']))} /{' '}
                        {formatStockQuantity(asNumber(row['stok_minimum']))}{' '}
                        {asString(row['satuan'])}
                      </td>
                      <td className="px-3.5 py-2">
                        <span
                          className={`rounded-pill px-2 py-0.5 font-semibold ${
                            isOut
                              ? 'bg-stock-out-bg text-stock-out'
                              : 'bg-stock-low-bg text-stock-low'
                          }`}
                        >
                          {isOut ? 'Habis' : 'Menipis'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    case 'daftar_produk':
    case 'detail_produk': {
      const rows = Array.isArray(item.data) ? item.data.filter(isRecord) : [];
      if (rows.length === 0) {
        return null;
      }

      return (
        <div className="mt-3 overflow-hidden rounded-large border border-border bg-surface">
          <div className="border-b border-border bg-surface-subtle px-3.5 py-2 text-caption font-semibold text-text-primary">
            {item.tipe === 'detail_produk'
              ? 'Detail Produk'
              : `Daftar Produk (${rows.length} item)`}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-caption">
              <thead>
                <tr className="border-b border-border text-text-secondary">
                  <th className="px-3.5 py-2 font-medium">Produk</th>
                  <th className="px-3 py-2 font-medium">Stok</th>
                  <th className="px-3 py-2 font-medium">Harga Jual</th>
                  <th className="px-3.5 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.slice(0, 10).map((row, idx) => {
                  const kategori = isRecord(row['kategori']) ? asString(row['kategori']['nama']) : '';
                  const status = asString(row['status_stok']);
                  const statusClass =
                    status === 'OUT_OF_STOCK'
                      ? 'bg-stock-out-bg text-stock-out'
                      : status === 'LOW'
                        ? 'bg-stock-low-bg text-stock-low'
                        : status === 'NORMAL'
                          ? 'bg-stock-normal-bg text-stock-normal'
                          : 'bg-stock-untracked-bg text-stock-untracked';
                  const statusLabel = asString(row['status_stok_label'], 'Non-fisik');

                  return (
                    <tr key={asString(row['id'], String(idx))}>
                      <td className="px-3.5 py-2">
                        <p className="font-semibold text-text-primary">
                          {asString(row['nama'], '—')}
                        </p>
                        {kategori && <p className="text-text-muted">{kategori}</p>}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-text-primary">
                        {asString(row['jenis_persediaan']) === 'fisik'
                          ? `${formatStockQuantity(asNumber(row['jumlah_stok']))} ${asString(row['satuan'])}`
                          : 'Non-fisik'}
                      </td>
                      <td className="px-3 py-2 tabular-nums text-text-primary">
                        {formatRupiah(asNumber(row['harga_jual']))}
                      </td>
                      <td className="px-3.5 py-2">
                        <span className={`rounded-pill px-2 py-0.5 font-semibold ${statusClass}`}>
                          {statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    case 'riwayat_pergerakan': {
      const rows = Array.isArray(item.data) ? item.data.filter(isRecord) : [];
      if (rows.length === 0) {
        return null;
      }

      return (
        <div className="mt-3 overflow-hidden rounded-large border border-border bg-surface">
          <div className="border-b border-border bg-surface-subtle px-3.5 py-2 text-caption font-semibold text-text-primary">
            Riwayat Pergerakan Stok ({rows.length} aktivitas)
          </div>
          <ul className="divide-y divide-border">
            {rows.slice(0, 8).map((row, idx) => {
              const produk = isRecord(row['produk']) ? row['produk'] : null;
              return (
                <li
                  key={asString(row['id'], String(idx))}
                  className="flex items-center justify-between gap-3 px-3.5 py-2 text-caption"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-text-primary">
                      {produk ? asString(produk['nama'], '—') : '—'}
                    </p>
                    <p className="text-text-muted">
                      {asString(row['jenis_pergerakan'])} ·{' '}
                      {asString(row['catatan'], 'Tanpa catatan')}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-text-primary tabular-nums">
                    {formatStockQuantity(asNumber(row['jumlah']))}{' '}
                    {produk ? asString(produk['satuan']) : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      );
    }

    case 'daftar_kategori': {
      const rows = Array.isArray(item.data) ? item.data.filter(isRecord) : [];
      if (rows.length === 0) {
        return null;
      }

      return (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {rows.map((row, idx) => (
            <span
              key={asString(row['id'], String(idx))}
              className="rounded-pill border border-border bg-surface px-2.5 py-1 text-caption font-medium text-text-primary"
            >
              {asString(row['nama'], '—')}
            </span>
          ))}
        </div>
      );
    }

    default:
      return null;
  }
}
