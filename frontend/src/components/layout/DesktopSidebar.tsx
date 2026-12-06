import {
  NAVIGATION_ITEMS,
  type NavigationKey,
  type UserRole,
} from './navigationItems';

// Props untuk sidebar navigasi persisten pada tampilan desktop.
export interface DesktopSidebarProps {
  activeNavKey: NavigationKey;
  userRole: UserRole;
  onNavSelect: (key: NavigationKey) => void;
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
}: DesktopSidebarProps) {
  return (
    <aside
      aria-label="Navigasi utama desktop"
      className="hidden lg:flex lg:w-sidebar lg:shrink-0 lg:flex-col lg:justify-between border-r border-border bg-surface"
    >
      <div className="p-6">
        <div className="mb-8">
          <p className="text-caption text-secondary-text">Warung Sembako</p>
          <p className="text-heading-3 text-main-text">Mbak Hesti</p>
        </div>

        <nav aria-label="Menu utama">
          <p className="mb-3 text-caption uppercase tracking-wider text-secondary-text">
            NAVIGASI UTAMA
          </p>
          <ul className="flex flex-col gap-1">
            {NAVIGATION_ITEMS.map((item) => {
              // Menandai item navigasi yang sedang aktif.
              const isActive = item.key === activeNavKey;

              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => onNavSelect(item.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex h-control w-full items-center gap-3 rounded-control px-3 text-left text-body transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                      isActive
                        ? 'bg-primary-soft font-semibold text-primary'
                        : 'text-main-text hover:bg-background'
                    }`}
                  >
                    {isActive && (
                      <span aria-hidden="true" className="text-primary">
                        —
                      </span>
                    )}
                    <span>{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="border-t border-border p-6">
        <p className="text-caption font-semibold text-main-text">{userRole}</p>
        <p className="mt-1 text-caption text-secondary-text">
          {getRoleFooterDescription(userRole)}
        </p>
      </div>
    </aside>
  );
}
