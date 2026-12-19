import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react';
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
  X,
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

// Props untuk drawer navigasi modal pada viewport mobile.
export interface MobileNavigationDrawerProps {
  isOpen: boolean;
  activeNavKey: NavigationKey;
  userName: string;
  userRole: UserRole;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onNavSelect: (key: NavigationKey) => void;
  onLogout: () => void;
}

// Selector elemen yang dapat menerima fokus keyboard di dalam drawer.
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Komponen drawer navigasi mobile dengan overlay, focus trap, dan dukungan Escape.
export function MobileNavigationDrawer({
  isOpen,
  activeNavKey,
  userName,
  userRole,
  triggerRef,
  onClose,
  onNavSelect,
  onLogout,
}: MobileNavigationDrawerProps) {
  // Referensi panel drawer dan tombol tutup untuk pengelolaan fokus modal.
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);

  // Memindahkan fokus ke tombol tutup saat drawer dibuka dan mengembalikan ke pemicu saat ditutup.
  useEffect(() => {
    // Mengarahkan fokus ke dalam drawer ketika status berubah menjadi terbuka.
    if (isOpen) {
      wasOpenRef.current = true;
      closeButtonRef.current?.focus();
      return;
    }

    // Mengembalikan fokus ke tombol hamburger hanya setelah drawer pernah terbuka.
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [isOpen, triggerRef]);

  // Menutup drawer otomatis ketika viewport melebar ke breakpoint desktop (lg: 1024px).
  useEffect(() => {
    // Tidak memasang listener media query ketika drawer dalam kondisi tertutup.
    if (!isOpen) {
      return;
    }

    const desktopMediaQuery = window.matchMedia('(min-width: 1024px)');

    // Menutup drawer tanpa mengembalikan fokus ke tombol hamburger yang tersembunyi di desktop.
    const handleDesktopChange = (matches: boolean) => {
      if (matches) {
        wasOpenRef.current = false;
        onClose();
      }
    };

    // Memeriksa kondisi awal apabila viewport sudah berada pada ukuran desktop.
    if (desktopMediaQuery.matches) {
      handleDesktopChange(true);
      return;
    }

    // Mendengarkan perubahan ukuran viewport menuju breakpoint desktop.
    const handleMediaChange = (event: MediaQueryListEvent) => {
      handleDesktopChange(event.matches);
    };

    desktopMediaQuery.addEventListener('change', handleMediaChange);

    return () => {
      desktopMediaQuery.removeEventListener('change', handleMediaChange);
    };
  }, [isOpen, onClose]);

  // Menangani penutupan drawer dengan tombol Escape dan mengunci scroll body saat terbuka.
  useEffect(() => {
    // Tidak memasang listener global ketika drawer dalam kondisi tertutup.
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Menutup drawer ketika pengguna menekan tombol Escape.
    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleDocumentKeyDown);
    };
  }, [isOpen, onClose]);

  // Menahan siklus fokus Tab dan Shift+Tab agar tetap berada di dalam drawer.
  const handleDrawerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Mengabaikan tombol selain Tab karena Escape ditangani oleh listener dokumen.
    if (event.key !== 'Tab' || !drawerRef.current) {
      return;
    }

    const focusableElements = Array.from(
      drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );

    // Mencegah error apabila tidak ada elemen yang dapat difokuskan.
    if (focusableElements.length === 0) {
      event.preventDefault();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    // Memutar fokus dari elemen pertama ke terakhir saat menekan Shift+Tab.
    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      // Memutar fokus dari elemen terakhir ke pertama saat menekan Tab.
      event.preventDefault();
      firstElement.focus();
    }
  };

  // Memilih menu navigasi sekaligus menutup drawer mobile.
  const handleSelectItem = (key: NavigationKey) => {
    onNavSelect(key);
    onClose();
  };

  // Menutup drawer mobile terlebih dahulu sebelum menjalankan aksi keluar.
  const handleLogout = () => {
    onClose();
    onLogout();
  };

  // Tidak merender DOM drawer ketika tertutup agar navigasi keyboard di belakang tetap bersih.
  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-40 flex bg-main-text/75 lg:hidden"
      onClick={onClose}
    >
      <div
        ref={drawerRef}
        id="mobile-navigation-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mobile-drawer-title"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleDrawerKeyDown}
        className="flex h-full w-[280px] max-w-[85vw] flex-col justify-between border-r border-border bg-surface p-5"
      >
        <div>
          <div className="mb-8 flex items-start justify-between gap-3">
            <div>
              <p className="text-caption text-text-secondary">Warung Sembako</p>
              <p id="mobile-drawer-title" className="text-heading-section text-text-primary">
                Mbak Hesti
              </p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Tutup menu navigasi"
              className="flex h-control w-control shrink-0 items-center justify-center rounded-control border border-control-border-accessible bg-surface text-text-primary transition-colors hover:bg-surface-subtle cursor-pointer"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Navigasi utama mobile">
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
                      onClick={() => handleSelectItem(item.key)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex h-control w-full items-center gap-3 rounded-control px-3 text-left text-body transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-primary-soft font-semibold text-primary'
                          : 'text-text-primary hover:bg-surface-subtle'
                      }`}
                    >
                      <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="border-t border-border pt-4">
          <p className="text-label text-text-primary">
            {userName} · {userRole}
          </p>
          <p className="mt-1 text-caption text-text-secondary">
            Navigasi sama untuk OWNER dan KEEPER. Tindakan sesuai hak akses.
          </p>
          <div className="mt-4">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Keluar</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
