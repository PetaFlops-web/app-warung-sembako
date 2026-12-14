import { Router } from 'express';
import config from '../config/env.ts';
import { requireAuth } from '../middlewares/auth.middleware.ts';
import { createUserRateLimiter } from '../middlewares/rate-limit.middleware.ts';
import { validate } from '../middlewares/validation.middleware.ts';
import {
  aiChatSchema,
  conversationIdParamSchema,
  listConversationsQuerySchema,
} from '../schemas/ai.schema.ts';
import {
  chat,
  destroyConversation,
  indexConversations,
  showConversationMessages,
} from '../controllers/ai.controller.ts';

export const aiRouter = Router();

const aiRateLimiter = createUserRateLimiter(config.llm.rateLimitPerMinute);

aiRouter.post('/ai/chat', requireAuth, aiRateLimiter, validate(aiChatSchema), chat);
aiRouter.get(
  '/ai/conversations',
  requireAuth,
  aiRateLimiter,
  validate(listConversationsQuerySchema),
  indexConversations,
);
aiRouter.get(
  '/ai/conversations/:id/messages',
  requireAuth,
  aiRateLimiter,
  validate(conversationIdParamSchema),
  showConversationMessages,
);
aiRouter.delete(
  '/ai/conversations/:id',
  requireAuth,
  aiRateLimiter,
  validate(conversationIdParamSchema),
  destroyConversation,
);
