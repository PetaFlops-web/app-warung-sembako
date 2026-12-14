import type { Request, Response, NextFunction } from 'express';
import type { createKeeperInput, updateKeeperInput } from '../schemas/user-management.schema.ts';
import {
  createKeeper,
  deactivateKeeper,
  getKeeperById,
  listKeepers,
  updateKeeper,
} from '../services/user.service.ts';
import type { BodyRequest, IdBodyRequest, QueryRequest } from '../types/http.type.ts';
import type { IdParams } from '../types/product.type.ts';
import type { ListUsersQuery } from '../types/user.type.ts';

function parseUserId(rawId: string | undefined): number {
  return Number(rawId ?? 0);
}

export async function index(
  req: QueryRequest<ListUsersQuery>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { items, metadata } = await listKeepers(req.query);
    res.status(200).json({ pengguna: items, metadata });
  } catch (error) {
    next(error);
  }
}

export async function show(
  req: Request<IdParams>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const pengguna = await getKeeperById(parseUserId(req.params.id));
    res.status(200).json({ pengguna });
  } catch (error) {
    next(error);
  }
}

export async function store(
  req: BodyRequest<createKeeperInput>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const pengguna = await createKeeper(req.body);
    res.status(201).json({ pengguna });
  } catch (error) {
    next(error);
  }
}

export async function update(
  req: IdBodyRequest<updateKeeperInput>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const pengguna = await updateKeeper(parseUserId(req.params.id), req.body);
    res.status(200).json({ pengguna });
  } catch (error) {
    next(error);
  }
}

export async function destroy(
  req: Request<IdParams>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await deactivateKeeper(parseUserId(req.params.id));
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
