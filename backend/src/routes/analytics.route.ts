import { Router } from 'express';
import { requireAuth } from '../middlewares/auth.middleware.ts';
import { validate } from '../middlewares/validation.middleware.ts';
import {
  stockRiskProductParamSchema,
  stockRiskQuerySchema,
} from '../schemas/analytics.schema.ts';
import {
  mlStatus,
  stockRiskIndex,
  stockRiskShow,
} from '../controllers/analytics.controller.ts';

export const analyticsRouter = Router();

analyticsRouter.get('/analytics/ml-status', requireAuth, mlStatus);
analyticsRouter.get('/analytics/stock-risk', requireAuth, validate(stockRiskQuerySchema), stockRiskIndex);
analyticsRouter.get('/analytics/stock-risk/:id', requireAuth, validate(stockRiskProductParamSchema), stockRiskShow);
