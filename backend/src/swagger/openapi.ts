import type { Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { swaggerComponents } from './components.ts';
import { analyticsAiPaths } from './paths/analytics-ai.paths.ts';
import { authPaths } from './paths/auth.paths.ts';
import { catalogPaths } from './paths/catalog.paths.ts';
import { stockPaths } from './paths/stock.paths.ts';
import { usersPaths } from './paths/users.paths.ts';

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Warung Sembako Backend API',
    version: '1.0.0',
    description:
      'Dokumentasi OpenAPI 3.0 untuk seluruh endpoint REST API Backend Warung Sembako (Autentikasi, Manajemen Keeper, Kategori, Produk, Stok & Restock, Analitik Risiko ML, dan AI Assistant).',
  },
  servers: [
    {
      url: '/',
      description: 'Server aktif saat ini (same-origin)',
    },
    {
      url: 'http://localhost:3000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Pengecekan status backend' },
    { name: 'Auth', description: 'Login, registrasi KEEPER oleh OWNER, refresh token, logout, dan profil aktif' },
    { name: 'Users (Keeper Management)', description: 'Pengelolaan akun KEEPER oleh OWNER' },
    { name: 'Categories', description: 'Pengelolaan kategori produk' },
    { name: 'Products', description: 'Pengelolaan katalog produk, harga beli/jual, pemasok, dan gambar' },
    { name: 'Stock & Restock', description: 'Pergerakan stok, stock opname, ringkasan, dan daftar restock real-time' },
    { name: 'Analytics & ML', description: 'Status model ML Service dan analisis risiko stok K-Means' },
    { name: 'AI Assistant', description: 'Chat asisten AI dengan function calling database & ML Service' },
  ],
  components: swaggerComponents,
  paths: {
    ...authPaths,
    ...usersPaths,
    ...catalogPaths,
    ...stockPaths,
    ...analyticsAiPaths,
  },
} as const;

const swaggerUiHelmet = helmet({ contentSecurityPolicy: false });
const swaggerUiHandler = swaggerUi.setup(openApiSpec, {
  customSiteTitle: 'Warung Sembako API Docs',
  swaggerOptions: {
    persistAuthorization: true,
    docExpansion: 'list',
    filter: true,
  },
});

export function setupSwagger(app: Express): void {
  const sendSpec = (_req: unknown, res: { json: (body: unknown) => void }) => {
    res.json(openApiSpec);
  };

  app.get('/docs.json', sendSpec);
  app.get('/api/docs.json', sendSpec);

  app.use('/docs', swaggerUiHelmet, swaggerUi.serve, swaggerUiHandler);
  app.use('/api/docs', swaggerUiHelmet, swaggerUi.serve, swaggerUiHandler);
}
