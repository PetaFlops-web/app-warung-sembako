import {
  Activity,
  ArrowLeftRight,
  Bot,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Shapes,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '../ui/Button';
import {
  NAVIGATION_ITEMS,
  type NavigationKey,
} from './navigationItems';
import type { UserRole } from '../../types/auth';

const NAV_ICONS: Record<NavigationKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  categories: Shapes,
  products: Package,
  'stock-movements': ArrowLeftRight,
  'restock-list': ClipboardList,
  'stock-risk': Activity,
  'ai-assistant': Bot,
  keepers: Users,
};

// Props untuk sidebar navigasi persisten pada tampilan desktop.
export interface DesktopSidebarProps {
  activeNavKey: NavigationKey;
  userRole: UserRole;
  onNavSelect: (key: NavigationKey) => void;
  onLogout: () => void;
}

// Mengembalikan ringkasan hak akses singkat untuk footer sidebar sesuai peran.
function getRoleFooterDescription(userRole: UserRole): string {
  // Membedakan catatan peran OWNER dan KEEPER di bagian bawah sidebar.
  if (userRole === 'OWNER') {
    return 'Kelola produk dan stok. Penyesuaian stok diizinkan.';
  }

  return 'Lihat produk dan restock. Catat barang masuk/keluar.';
}

// Komponen sidebar permanen di sisi kiri layar untuk viewport desktop.
export function DesktopSidebar({
  activeNavKey,
  userRole,
  onNavSelect,
  onLogout,
}: DesktopSidebarProps) {
  return (
    <aside
      aria-label="Navigasi utama desktop"
      className="hidden lg:flex lg:w-sidebar lg:shrink-0 lg:flex-col lg:justify-between border-r border-border bg-surface"
    >
      <div className="p-6">
        <div className="mb-8">
          <p className="text-caption text-text-secondary">Warung Sembako</p>
          <p className="text-heading-section text-text-primary">Mbak Hesti</p>
        </div>

        <nav aria-label="Menu utama">
          <p className="mb-3 text-caption uppercase tracking-wider text-text-muted">
            NAVIGASI UTAMA
          </p>
          <ul className="flex flex-col gap-1">
            {NAVIGATION_ITEMS.filter((item) => !item.ownerOnly || userRole === 'OWNER').map((item) => {
              // Menandai item navigasi yang sedang aktif.
              const isActive = item.key === activeNavKey;
              const Icon = NAV_ICONS[item.key];

              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onNavSelect(item.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex h-control w-full items-center gap-3 rounded-control px-3 text-left text-body transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-primary-soft font-semibold text-primary'
                        : 'text-text-primary hover:bg-surface-subtle'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="border-t border-border p-6">
        <p className="text-caption font-semibold text-text-primary">{userRole}</p>
        <p className="mt-1 text-caption text-text-secondary">
          {getRoleFooterDescription(userRole)}
        </p>
        <div className="mt-4">
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={onLogout}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Keluar</span>
          </Button>
        </div>
      </div>
    </aside>
  );
}
