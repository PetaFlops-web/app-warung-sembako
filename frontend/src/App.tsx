import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ApplicationLayout } from './components/layout/ApplicationLayout';
import type { NavigationKey } from './components/layout/navigationItems';
import type { UserRole } from './types/auth';
import { Button } from './components/ui/Button';
import { useSimulatedAuth } from './contexts/SimulatedAuthContext';
import { LoginPage } from './pages/auth/LoginPage';
import { CategoryPage } from './pages/categories/CategoryPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ProductPage, type ProductListUiState } from './pages/products/ProductPage';
import { PRODUCTS_DUMMY_PAYLOAD } from './data/mock/products';
import { RestockListPage, type RestockListUiState } from './pages/restock/RestockListPage';
import { StockMovementPage, type StockMovementUiState } from './pages/stock/StockMovementPage';

type DevPreviewPage = 'login' | 'dashboard' | 'categories' | 'products' | 'stock' | 'restock';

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
    previewParam !== 'restock'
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
  const { session, isAuthenticated } = useSimulatedAuth();
  const devPreview = getDevPreviewConfig();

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
            <DashboardPage userRole={devPreview.role} userName={devPreview.userName} />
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
      case 'login':
      default:
        return <LoginPage />;
    }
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
          session ? (
            <ApplicationLayout
              pageTitle="Dashboard"
              userName={session.name}
              userRole={session.role}
              activeNavKey="dashboard"
              onNavSelect={handleRouteNav}
            >
              <DashboardPage userRole={session.role} userName={session.name} />
            </ApplicationLayout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/categories"
        element={
          session ? (
            <CategoryPage userRole={session.role} userName={session.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/products"
        element={
          session ? (
            <ProductPage userRole={session.role} userName={session.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/stock"
        element={
          session ? (
            <StockMovementPage userRole={session.role} userName={session.name} onNavSelect={handleRouteNav} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/restock"
        element={
          session ? (
            <RestockListPage userRole={session.role} userName={session.name} onNavSelect={handleRouteNav} />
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
