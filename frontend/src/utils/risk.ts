import {
  AlertTriangle,
  CircleCheck,
  CircleDashed,
  CircleX,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react';
import type { ProductRiskStatus } from '../types/analytics';
import { formatStockQuantity } from './stock';

export interface RiskBadgePresentation {
  label: string;
  badgeClass: string;
  dotClass: string;
  Icon: LucideIcon;
}

const RISK_PRESENTATION_MAP: Record<ProductRiskStatus, RiskBadgePresentation> = {
  Kritis: {
    label: 'Kritis',
    badgeClass: 'bg-stock-out-bg text-stock-out',
    dotClass: 'bg-stock-out',
    Icon: CircleX,
  },
  Waspada: {
    label: 'Waspada',
    badgeClass: 'bg-stock-low-bg text-stock-low',
    dotClass: 'bg-stock-low',
    Icon: AlertTriangle,
  },
  Aman: {
    label: 'Aman',
    badgeClass: 'bg-stock-normal-bg text-stock-normal',
    dotClass: 'bg-stock-normal',
    Icon: CircleCheck,
  },
  'Tidak Berlaku': {
    label: 'Non-Fisik',
    badgeClass: 'bg-stock-untracked-bg text-stock-untracked',
    dotClass: 'bg-stock-untracked',
    Icon: CircleDashed,
  },
  'Belum Dikonfigurasi': {
    label: 'Belum Diatur',
    badgeClass: 'bg-primary-soft text-primary',
    dotClass: 'bg-primary',
    Icon: SlidersHorizontal,
  },
};

// Mengembalikan konfigurasi badge warna & ikon yang konsisten untuk kategori risiko stok.
export function getRiskBadgePresentation(risk: ProductRiskStatus): RiskBadgePresentation {
  return RISK_PRESENTATION_MAP[risk] ?? RISK_PRESENTATION_MAP['Belum Dikonfigurasi'];
}

// Memformat rasio stok minimum (contoh: 0.25 -> "25% dari min.") atau "—" jika tidak tersedia.
export function formatStockRatioPercent(ratio: number | null | undefined): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) {
    return '—';
  }
  return `${Math.round(ratio * 100)}% dari min.`;
}

// Memformat selisih stok terhadap batas minimum dengan bahasa sehari-hari.
export function formatStockDifference(diff: number | null | undefined, unit: string): string {
  if (diff === null || diff === undefined || !Number.isFinite(diff)) {
    return '—';
  }
  if (diff < 0) {
    return `Kurang ${formatStockQuantity(Math.abs(diff))} ${unit}`;
  }
  if (diff > 0) {
    return `Lebih ${formatStockQuantity(diff)} ${unit}`;
  }
  return 'Pas batas min.';
}

// Memformat rasio stok minimum (contoh: 0.40x) atau mengembalikan "—" jika tidak tersedia.
export function formatStockRatio(ratio: number | null | undefined): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) {
    return '—';
  }
  return `${ratio.toFixed(2)}x`;
}

// Memformat jarak ke centroid klaster ML (contoh: 0.142) atau "—" jika null.
export function formatCentroidDistance(distance: number | null | undefined): string {
  if (distance === null || distance === undefined || !Number.isFinite(distance)) {
    return '—';
  }
  return distance.toFixed(3);
}
