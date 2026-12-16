import { prisma } from '../config/prisma.ts';
import type { AIRole, Prisma } from '../generated/prisma/client.ts';

export const aiRepository = {
  findConversationByIdForUser: (id: string, userId: number) =>
    prisma.aIConversation.findFirst({
      where: { id, userId },
    }),

  findConversationsByUser: (userId: number, skip: number, take: number) =>
    prisma.aIConversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      skip,
      take,
    }),

  countConversationsByUser: (userId: number) =>
    prisma.aIConversation.count({
      where: { userId },
    }),

  createConversation: (userId: number, title: string) =>
    prisma.aIConversation.create({
      data: { userId, title },
    }),

  touchConversation: (id: string) =>
    prisma.aIConversation.update({
      where: { id },
      data: { updatedAt: new Date() },
    }),

  deleteConversation: (id: string) =>
    prisma.aIConversation.delete({
      where: { id },
    }),

  findMessages: (conversationId: string) =>
    prisma.aIMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    }),

  findRecentChatMessages: async (conversationId: string, limit: number) => {
    const rows = await prisma.aIMessage.findMany({
      where: {
        conversationId,
        role: { in: ['USER', 'ASSISTANT'] },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return rows.reverse();
  },

  createMessage: (data: {
    conversationId: string;
    role: AIRole;
    content: string;
    toolName?: string | null;
    toolPayload?: Prisma.InputJsonValue;
  }) =>
    prisma.aIMessage.create({
      data: {
        conversationId: data.conversationId,
        role: data.role,
        content: data.content,
        ...(data.toolName !== undefined ? { toolName: data.toolName } : {}),
        ...(data.toolPayload !== undefined ? { toolPayload: data.toolPayload } : {}),
      },
    }),
};
