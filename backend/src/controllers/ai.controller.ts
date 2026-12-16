import type { Request, Response, NextFunction } from 'express';
import type { BodyRequest, QueryRequest } from '../types/http.type.ts';
import type { IdParams } from '../types/product.type.ts';
import type { AiChatBody, ListConversationsQuery } from '../schemas/ai.schema.ts';
import {
  chatWithAssistant,
  deleteUserConversation,
  getUserConversationMessages,
  listUserConversations,
} from '../services/ai-assistant.service.ts';

export async function chat(
  req: BodyRequest<AiChatBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user?.sub ?? 0;
    const requesterRole = req.user?.role ?? '';
    const pesan = (req.body.pesan ?? req.body.message ?? '').trim();
    const idPercakapan = req.body.id_percakapan ?? req.body.conversationId;

    const result = await chatWithAssistant(userId, requesterRole, {
      id_percakapan: idPercakapan,
      pesan,
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function indexConversations(
  req: QueryRequest<ListConversationsQuery>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user?.sub ?? 0;
    const result = await listUserConversations(userId, req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function showConversationMessages(
  req: Request<IdParams>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user?.sub ?? 0;
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    const result = await getUserConversationMessages(userId, id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function destroyConversation(
  req: Request<IdParams>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user?.sub ?? 0;
    const id = typeof req.params.id === 'string' ? req.params.id : '';
    await deleteUserConversation(userId, id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
