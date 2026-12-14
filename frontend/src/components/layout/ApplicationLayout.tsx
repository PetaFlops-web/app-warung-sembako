import { useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuthStore } from '../../stores/auth.store';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileNavigationDrawer } from './MobileNavigationDrawer';
import type { NavigationKey } from './navigationItems';
import type { UserRole } from '../../types/auth';

// Props untuk shell utama ApplicationLayout.
export interface ApplicationLayoutProps {
  pageTitle: string;
  userName: string;
  userRole: UserRole;
  activeNavKey: NavigationKey;
  onNavSelect: (key: NavigationKey) => void;
  children: ReactNode;
}

// Shell layout responsif dengan sidebar desktop dan navigation drawer mobile.
export function ApplicationLayout({
  pageTitle,
  userName,
  userRole,
  activeNavKey,
  onNavSelect,
  children,
}: ApplicationLayoutProps) {
  // State lokal drawer mobile dan referensi tombol hamburger untuk pengembalian fokus.
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const hamburgerButtonRef = useRef<HTMLButtonElement | null>(null);
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Mengakhiri sesi melalui backend logout dan membersihkan state lokal sebelum ke halaman login.
  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      navigate('/login', { replace: true });
    }
  };

  // Membuka drawer navigasi pada tampilan mobile.
  const handleOpenDrawer = () => {
    setIsMobileDrawerOpen(true);
  };

  // Menutup drawer navigasi pada tampilan mobile.
  const handleCloseDrawer = () => {
    setIsMobileDrawerOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-background text-text-primary">
      <DesktopSidebar
        activeNavKey={activeNavKey}
        userRole={userRole}
        onNavSelect={onNavSelect}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={hamburgerButtonRef}
              type="button"
              onClick={handleOpenDrawer}
              aria-label="Buka menu navigasi"
              aria-expanded={isMobileDrawerOpen}
              aria-controls="mobile-navigation-drawer"
              className="flex h-control w-control shrink-0 items-center justify-center rounded-control border border-control-border-accessible bg-surface text-text-primary transition-colors hover:bg-surface-subtle cursor-pointer"
            >
              <Menu className="h-6 w-6" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              <p className="truncate text-caption text-text-secondary">
                Warung Sembako
              </p>
              <p className="truncate text-label text-text-primary">Mbak Hesti</p>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-label text-text-primary">{userName}</p>
            <p className="text-caption text-text-secondary">{userRole}</p>
          </div>
        </header>

        <header className="hidden h-16 items-center justify-between border-b border-border bg-surface px-page-margin lg:flex">
          <p className="text-body font-medium text-text-primary">{pageTitle}</p>

          <div className="flex items-center gap-2.5">
            <span className="text-body font-medium text-text-primary">
              {userName}
            </span>
            <span className="rounded-pill border border-border bg-primary-soft px-2.5 py-0.5 text-caption font-semibold text-primary">
              {userRole}
            </span>
          </div>
        </header>

        <main className="flex-1">
          <div className="mx-auto w-full max-w-content px-4 py-6 lg:px-page-margin lg:py-8">
            {children}
          </div>
        </main>
      </div>

      <MobileNavigationDrawer
        isOpen={isMobileDrawerOpen}
        activeNavKey={activeNavKey}
        userName={userName}
        userRole={userRole}
        triggerRef={hamburgerButtonRef}
        onClose={handleCloseDrawer}
        onNavSelect={onNavSelect}
        onLogout={handleLogout}
      />
    </div>
  );
}
