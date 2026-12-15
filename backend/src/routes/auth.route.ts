import { Router } from 'express'
import { validate } from '../middlewares/validation.middleware.js'
import { registerUserSchema, loginUserSchema, refreshTokenSchema } from '../schemas/user.schema.js'
import { login, register, refresh, logout, me } from '../controllers/auth.controller.js'
import { requireAuth, requireOwner } from '../middlewares/auth.middleware.js'
import { loginLimiter, authLimiter } from '../middlewares/rate-limit.middleware.js'

export const authRouter = Router()

authRouter.post('/login', loginLimiter, validate(loginUserSchema), login)
authRouter.post('/register', authLimiter, requireAuth, requireOwner, validate(registerUserSchema), register)
authRouter.post('/refresh', authLimiter, validate(refreshTokenSchema), refresh)
authRouter.post('/logout', requireAuth, validate(refreshTokenSchema), logout)
authRouter.get('/me', requireAuth, me)
