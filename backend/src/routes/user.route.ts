import { Router } from 'express';
import { requireAuth, requireOwner } from '../middlewares/auth.middleware.ts';
import { validate } from '../middlewares/validation.middleware.ts';
import {
  createKeeperSchema,
  listUsersQuerySchema,
  updateKeeperSchema,
  userIdParamSchema,
} from '../schemas/user-management.schema.ts';
import { destroy, index, show, store, update } from '../controllers/user.controller.ts';

export const userRouter = Router();

userRouter.get('/users', requireAuth, requireOwner, validate(listUsersQuerySchema), index);
userRouter.get('/users/:id', requireAuth, requireOwner, validate(userIdParamSchema), show);
userRouter.post('/users', requireAuth, requireOwner, validate(createKeeperSchema), store);
userRouter.patch(
  '/users/:id',
  requireAuth,
  requireOwner,
  validate(userIdParamSchema),
  validate(updateKeeperSchema),
  update,
);
userRouter.delete('/users/:id', requireAuth, requireOwner, validate(userIdParamSchema), destroy);
