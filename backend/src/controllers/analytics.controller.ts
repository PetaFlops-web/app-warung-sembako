import type { Request, Response, NextFunction } from 'express';
import type { QueryRequest } from '../types/http.type.ts';
import type { IdParams } from '../types/product.type.ts';
import type { StockRiskListQuery } from '../types/ml.type.ts';
import {
  analyzeAllStockRisk,
  analyzeProductStockRisk,
  getMlServiceStatus,
} from '../services/ml-clustering.service.ts';

export async function mlStatus(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await getMlServiceStatus();
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function stockRiskIndex(
  req: QueryRequest<StockRiskListQuery>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await analyzeAllStockRisk(req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function stockRiskShow(
  req: Request<IdParams>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const result = await analyzeProductStockRisk(id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}
