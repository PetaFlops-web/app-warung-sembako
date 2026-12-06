import { useRef, useState, type ReactNode } from 'react';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileNavigationDrawer } from './MobileNavigationDrawer';
import type { NavigationKey, UserRole } from './navigationItems';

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

  // Membuka drawer navigasi pada tampilan mobile.
  const handleOpenDrawer = () => {
    setIsMobileDrawerOpen(true);
  };

  // Menutup drawer navigasi pada tampilan mobile.
  const handleCloseDrawer = () => {
    setIsMobileDrawerOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-background text-main-text">
      <DesktopSidebar
        activeNavKey={activeNavKey}
        userRole={userRole}
        onNavSelect={onNavSelect}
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
              className="flex h-control w-control shrink-0 items-center justify-center rounded-control border border-border bg-surface text-main-text transition-colors hover:bg-background cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="18" x2="20" y2="18" />
              </svg>
            </button>

            <div className="min-w-0">
              <p className="truncate text-caption text-secondary-text">
                Warung Sembako
              </p>
              <p className="truncate text-label text-main-text">Mbak Hesti</p>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-label text-main-text">{userName}</p>
            <p className="text-caption text-secondary-text">{userRole}</p>
          </div>
        </header>

        <header className="hidden h-16 items-center justify-between border-b border-border bg-surface px-page-margin lg:flex">
          <p className="text-body font-medium text-main-text">{pageTitle}</p>

          <div className="flex items-center gap-2.5">
            <span className="text-body font-medium text-main-text">
              {userName}
            </span>
            <span className="rounded-control border border-border bg-background px-2.5 py-0.5 text-caption font-semibold text-secondary-text">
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
      />
    </div>
  );
}
