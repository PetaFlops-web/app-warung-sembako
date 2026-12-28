import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { isS3StorageEnabled, LOCAL_UPLOADS_DIR } from './clients/storage.client.ts'
import { setupSwagger } from './swagger/openapi.ts'
import { authRouter } from './routes/auth.route.js'
import { userRouter } from './routes/user.route.ts'
import { categoryRouter } from './routes/category.route.js'
import { productRouter } from './routes/product.route.js'
import { stockRouter } from './routes/stock.route.ts'
import { analyticsRouter } from './routes/analytics.route.ts'
import { aiRouter } from './routes/ai.route.ts'
import { errorHandler } from './middlewares/error.middleware.ts'

const app = express()

// IP asli klien untuk rate-limit.
app.set('trust proxy', 1)

// Dokumentasi OpenAPI & Swagger UI selalu aktif di /docs dan /api/docs.
setupSwagger(app)

// Origin yang diizinkan (pisah koma di FRONTEND_URL untuk dev+prod); kosong = tolak lintas-origin.
const allowedOrigins = (process.env['FRONTEND_URL'] ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(helmet())
app.use(cors({
  origin: allowedOrigins.length > 0 ? allowedOrigins : false,
}))
app.use(express.json())
app.use(cookieParser())

if (!isS3StorageEnabled()) {
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
      next()
    },
    express.static(LOCAL_UPLOADS_DIR),
  )
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api', authRouter)
app.use('/api', userRouter)
app.use('/api', categoryRouter)
app.use('/api', productRouter)
app.use('/api', stockRouter)
app.use('/api', analyticsRouter)
app.use('/api', aiRouter)

app.use(errorHandler)

export { app }
