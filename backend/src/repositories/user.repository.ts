import { prisma } from '../config/prisma.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import type { KeeperWhere } from '../types/user.type.ts';

const KEEPER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

export const userRepository = {
  findById: (id: number) =>
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    }),

  findKeeperById: (id: number) =>
    prisma.user.findUnique({
      where: { id },
      select: KEEPER_SELECT,
    }),

  findByEmail: (email: string, exceptId?: number) =>
    prisma.user.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
        ...(exceptId === undefined ? {} : { NOT: { id: exceptId } }),
      },
      select: { id: true },
    }),

  findManyKeepers: (args: { where: KeeperWhere; skip: number; take: number }) =>
    prisma.user.findMany({
      where: args.where,
      select: KEEPER_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: args.skip,
      take: args.take,
    }),

  countKeepers: (where: KeeperWhere) => prisma.user.count({ where }),

  createKeeper: (data: { name: string; email: string; password: string }) =>
    prisma.user.create({
      data: {
        ...data,
        role: 'KEEPER',
        isActive: true,
      },
      select: KEEPER_SELECT,
    }),

  updateKeeper: (id: number, data: Prisma.UserUpdateInput, revokeTokens: boolean) => {
    if (!revokeTokens) {
      return prisma.user.update({
        where: { id },
        data,
        select: KEEPER_SELECT,
      });
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data,
        select: KEEPER_SELECT,
      });

      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });

      return updated;
    });
  },

  deactivateKeeper: (id: number) =>
    prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { isActive: false },
      });

      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }),
};
