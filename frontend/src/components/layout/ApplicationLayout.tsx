import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSWRConfig } from 'swr';
import { ChevronDown, LogOut, Menu, User } from 'lucide-react';
import { useAuthStore } from '../../stores/auth.store';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileNavigationDrawer } from './MobileNavigationDrawer';
import { ProfileModal } from './ProfileModal';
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
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const hamburgerButtonRef = useRef<HTMLButtonElement | null>(null);
  const desktopMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);

  const navigate = useNavigate();
  const { mutate: globalMutate } = useSWRConfig();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  // Menutup dropdown profil saat klik di luar area menu atau menekan tombol Escape.
  useEffect(() => {
    if (!isProfileMenuOpen) {
      return;
    }

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const inDesktop = desktopMenuRef.current?.contains(target) ?? false;
      const inMobile = mobileMenuRef.current?.contains(target) ?? false;

      if (!inDesktop && !inMobile) {
        setIsProfileMenuOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileMenuOpen]);

  // Mengakhiri sesi melalui backend logout, membersihkan cache SWR, lalu mengarahkan ke halaman login.
  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsProfileMenuOpen(false);
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      await globalMutate(() => true, undefined, { revalidate: false });
      setIsLoggingOut(false);
      navigate('/login', { replace: true });
    }
  };

  const handleOpenProfileModal = () => {
    setIsProfileMenuOpen(false);
    setIsProfileModalOpen(true);
  };

  const handleOpenDrawer = () => {
    setIsMobileDrawerOpen(true);
  };

  const handleCloseDrawer = () => {
    setIsMobileDrawerOpen(false);
  };

  const renderProfileDropdownMenu = () => (
    <div
      role="menu"
      aria-label="Menu akun pengguna"
      className="absolute right-0 top-full z-30 mt-2 w-48 rounded-large border border-border bg-surface py-1.5 shadow-floating"
    >
      <button
        type="button"
        role="menuitem"
        onClick={handleOpenProfileModal}
        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-body text-text-primary transition-colors hover:bg-surface-subtle cursor-pointer"
      >
        <User className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden="true" />
        <span>Profil Akun</span>
      </button>

      <div role="separator" className="my-1 border-t border-border" />

      <button
        type="button"
        role="menuitem"
        disabled={isLoggingOut}
        onClick={() => void handleLogout()}
        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-body text-feedback-danger transition-colors hover:bg-feedback-danger-bg/50 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Keluar</span>
      </button>
    </div>
  );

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

          <div ref={mobileMenuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen((prev) => !prev)}
              aria-expanded={isProfileMenuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 rounded-control px-2 py-1.5 text-right transition-colors hover:bg-surface-subtle cursor-pointer"
            >
              <div>
                <p className="text-label text-text-primary">{userName}</p>
                <p className="text-caption text-text-secondary">{userRole}</p>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden="true" />
            </button>

            {isProfileMenuOpen && renderProfileDropdownMenu()}
          </div>
        </header>

        <header className="hidden h-16 items-center justify-between border-b border-border bg-surface px-page-margin lg:flex">
          <p className="text-body font-medium text-text-primary">{pageTitle}</p>

          <div ref={desktopMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsProfileMenuOpen((prev) => !prev)}
              aria-expanded={isProfileMenuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 rounded-control px-2.5 py-1.5 transition-colors hover:bg-surface-subtle cursor-pointer"
            >
              <span className="text-body font-medium text-text-primary">
                {userName}
              </span>
              <span className="rounded-pill border border-border bg-primary-soft px-2.5 py-0.5 text-caption font-semibold text-primary">
                {userRole}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-text-secondary" aria-hidden="true" />
            </button>

            {isProfileMenuOpen && renderProfileDropdownMenu()}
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

      <ProfileModal
        isOpen={isProfileModalOpen}
        user={user}
        fallbackName={userName}
        fallbackRole={userRole}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
}
