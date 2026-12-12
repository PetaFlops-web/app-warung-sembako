import { ApplicationLayout } from './components/layout/ApplicationLayout';
import type { UserRole } from './components/layout/navigationItems';
import { LoginPage } from './pages/auth/LoginPage';
import { CategoryPage } from './pages/categories/CategoryPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ProductPage, type ProductListUiState } from './pages/products/ProductPage';
import { PRODUCTS_DUMMY_PAYLOAD } from './pages/products/productDummyData';

import { StockMovementPage, type StockMovementUiState } from './pages/stock/StockMovementPage';
import { RestockListPage, type RestockListUiState } from './pages/restock/RestockListPage';

type DevPreviewPage = 'login' | 'dashboard' | 'categories' | 'products' | 'stock' | 'restock';

interface DevPreviewConfig {
  page: DevPreviewPage;
  role: UserRole;
  userName: string;
  productListState: ProductListUiState;
  productIsEmpty: boolean;
}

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

function App() {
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
            initialProducts={devPreview.productIsEmpty ? [] : PRODUCTS_DUMMY_PAYLOAD.data}
            initialListState={devPreview.productListState}
          />
        );
      case 'login':
      default:
        return <LoginPage />;
    }
  }

  return <LoginPage />;
}

export default App;
