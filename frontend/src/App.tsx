import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { ApplicationLayout } from './components/layout/ApplicationLayout';
import type { NavigationKey } from './components/layout/navigationItems';
import type { UserRole } from './types/auth';
import { Button } from './components/ui/Button';
import { useAuthStore } from './stores/auth.store';
import { LoginPage } from './pages/auth/LoginPage';
import { CategoryPage } from './pages/categories/CategoryPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ProductPage, type ProductListUiState } from './pages/products/ProductPage';
import { PRODUCTS_DUMMY_PAYLOAD } from './data/mock/products';
import { RestockListPage, type RestockListUiState } from './pages/restock/RestockListPage';
import { StockMovementPage, type StockMovementUiState } from './pages/stock/StockMovementPage';
import { StockRiskPage, type StockRiskUiState } from './pages/analytics/StockRiskPage';
import { AiAssistantPage } from './pages/assistant/AiAssistantPage';
import { KeeperPage, type KeeperPageUiState } from './pages/keepers/KeeperPage';

type DevPreviewPage =
  | 'login'
  | 'dashboard'
  | 'categories'
  | 'products'
  | 'stock'
  | 'restock'
  | 'analytics'
  | 'assistant'
  | 'keepers';

interface DevPreviewConfig {
  page: DevPreviewPage;
  role: UserRole;
  userName: string;
  productListState: ProductListUiState;
  productIsEmpty: boolean;
}

const NAVIGATION_ROUTE_MAP: Record<NavigationKey, string> = {
  dashboard: '/dashboard',
  categories: '/categories',
  products: '/products',
  'stock-movements': '/stock',
  'restock-list': '/restock',
  'stock-risk': '/analytics',
  'ai-assistant': '/assistant',
  keepers: '/keepers',
};

function getDevPreviewConfig(): DevPreviewConfig | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') {
    return null;
  }

  const params = new URLSearchParams(window.location.search);
  const previewParam = params.get('preview')?.toLowerCase();

  if (
    previewParam !== 'login' &&
    previewParam !== 'dashboard' &&
    previewParam !== 'categories' &&
    previewParam !== 'products' &&
    previewParam !== 'stock' &&
    previewParam !== 'restock' &&
    previewParam !== 'analytics' &&
    previewParam !== 'assistant' &&
    previewParam !== 'keepers'
  ) {
    return null;
  }

  const roleParam = params.get('role')?.toUpperCase();
  const role: UserRole = roleParam === 'KEEPER' ? 'KEEPER' : 'OWNER';
  const userName = role === 'KEEPER' ? 'Mbak Sari' : 'Mbak Hesti';

  const stateParam = params.get('state')?.toLowerCase();
  const productListState: ProductListUiState =
    stateParam === 'loading' || stateParam === 'error' ? stateParam : 'ready';
  const productIsEmpty = stateParam === 'empty';

  return {
    page: previewParam,
    role,
    userName,
    productListState,
    productIsEmpty,
  };
}

function NotFoundPage({ isAuthenticated }: { isAuthenticated: boolean }) {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-text-primary">
      <div className="w-full max-w-md rounded-dialog border border-border bg-surface p-6 text-center">
        <p className="text-caption font-semibold text-primary">404</p>
        <h1 className="mt-1 text-heading-2 text-text-primary">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-body text-text-secondary">
          Alamat yang Anda buka tidak tersedia pada aplikasi Warung Sembako Mbak Hesti.
        </p>
        <div className="mt-6">
          <Button
            type="button"
            variant="primary"
            onClick={() => navigate(isAuthenticated ? '/dashboard' : '/login', { replace: true })}
          >
            {isAuthenticated ? 'Kembali ke Dashboard' : 'Kembali ke Login'}
          </Button>
        </div>
      </div>
    </main>
  );
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const initialize = useAuthStore((state) => state.initialize);
  const devPreview = getDevPreviewConfig();

  useEffect(() => {
    const brand = 'Warung Sembako Mbak Hesti';
    const pathname = location.pathname.replace(/\/+$/, '') || '/';

    if (pathname === '/login') {
      document.title = `Login | ${brand}`;
      return;
    }

    const routeTitles: Record<string, string> = {
      '/dashboard': 'Dashboard',
      '/categories': 'Kategori',
      '/products': 'Produk',
      '/stock': 'Pergerakan Stok',
      '/restock': 'Daftar Restock',
      '/analytics': 'Analisis Risiko Stok',
      '/assistant': 'Asisten AI',
      '/keepers': 'Penjaga',
    };
    const pageTitle = routeTitles[pathname];

    if (!pageTitle) {
      document.title = brand;
      return;
    }

    if (isLoading) {
      document.title = `${pageTitle} | ${brand}`;
      return;
    }

    const roleLabel =
      isAuthenticated && user?.role === 'OWNER'
        ? 'Owner'
        : isAuthenticated && user?.role === 'KEEPER'
          ? 'Penjaga'
          : null;

    document.title = roleLabel ? `${pageTitle} | ${roleLabel}` : `${pageTitle} | ${brand}`;
  }, [isAuthenticated, isLoading, location.pathname, user?.role]);

  // Memulihkan sesi autentikasi hanya pada mode aplikasi normal, bukan saat DEV preview aktif.
  useEffect(() => {
    if (!devPreview) {
      void initialize();
    }
  }, [devPreview, initialize]);

  if (devPreview) {
    switch (devPreview.page) {
      case 'dashboard':
        return (
          <ApplicationLayout
            pageTitle="Dashboard"
            userName={devPreview.userName}
            userRole={devPreview.role}
            activeNavKey="dashboard"
            onNavSelect={() => {}}
          >
            <DashboardPage userRole={devPreview.role} userName={devPreview.userName} isPreviewMode />
          </ApplicationLayout>
        );
      case 'categories':
        return <CategoryPage userRole={devPreview.role} userName={devPreview.userName} />;
      case 'restock': {
        const restockState: RestockListUiState = devPreview.productListState;
        return (
          <RestockListPage
            userRole={devPreview.role}
            userName={devPreview.userName}
            initialState={restockState}
            initialEmpty={devPreview.productIsEmpty}
          />
        );
      }
      case 'stock': {
        const stockState: StockMovementUiState = devPreview.productListState;
        return (
          <StockMovementPage
            userRole={devPreview.role}
            userName={devPreview.userName}
            initialState={stockState}
            initialEmpty={devPreview.productIsEmpty}
          />
        );
      }
      case 'products':
        return (
          <ProductPage
            userRole={devPreview.role}
            userName={devPreview.userName}
            initialListState={devPreview.productListState}
            initialProducts={devPreview.productIsEmpty ? [] : PRODUCTS_DUMMY_PAYLOAD.data}
          />
        );
      case 'analytics': {
        const riskState: StockRiskUiState = devPreview.productListState;
        return (
          <StockRiskPage
            userRole={devPreview.role}
            userName={devPreview.userName}
            initialState={riskState}
            initialEmpty={devPreview.productIsEmpty}
          />
        );
      }
      case 'assistant':
        return (
          <AiAssistantPage
            userRole={devPreview.role}
            userName={devPreview.userName}
            isPreviewMode
          />
        );
      case 'keepers': {
        const keeperState: KeeperPageUiState = devPreview.productListState;
        return (
          <KeeperPage
            userRole={devPreview.role}
            userName={devPreview.userName}
            initialState={keeperState}
            initialEmpty={devPreview.productIsEmpty}
          />
        );
      }
      case 'login':
      default:
        return <LoginPage />;
    }
  }

  // Menunggu proses pemulihan sesi selesai sebelum menentukan redirect rute.
  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8 text-text-primary">
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-dialog border border-border bg-surface px-5 py-4 text-body text-text-secondary"
        >
          <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
          <span>Memeriksa sesi masuk...</span>
        </div>
      </main>
    );
  }

  const handleRouteNav = (key: NavigationKey) => {
    navigate(NAVIGATION_ROUTE_MAP[key]);
  };

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={isAuthenticated ? '/dashboard' : '/login'} replace />}
      />
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />
      <Route
        path="/dashboard"
        element={
          isAuthenticated && user ? (
            <ApplicationLayout
              pageTitle="Dashboard"
              userName={user.name}
              userRole={user.role}
              activeNavKey="dashboard"
              onNavSelect={handleRouteNav}
            >
              <DashboardPage userRole={user.role} userName={user.name} />
            </ApplicationLayout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/categories"
        element={
          isAuthenticated && user ? (
            <CategoryPage userRole={user.role} userName={user.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/products"
        element={
          isAuthenticated && user ? (
            <ProductPage userRole={user.role} userName={user.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/stock"
        element={
          isAuthenticated && user ? (
            <StockMovementPage userRole={user.role} userName={user.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/restock"
        element={
          isAuthenticated && user ? (
            <RestockListPage userRole={user.role} userName={user.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/analytics"
        element={
          isAuthenticated && user ? (
            <StockRiskPage userRole={user.role} userName={user.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/assistant"
        element={
          isAuthenticated && user ? (
            <AiAssistantPage userRole={user.role} userName={user.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/keepers"
        element={
          isAuthenticated && user ? (
            user.role === 'OWNER' ? (
              <KeeperPage userRole={user.role} userName={user.name} onNavSelect={handleRouteNav} />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<NotFoundPage isAuthenticated={isAuthenticated} />} />
    </Routes>
  );
}

export default App;
