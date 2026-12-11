import { prisma } from '../config/prisma.ts';

export const categoryRepository = {
  findById: (id: string) => prisma.category.findUnique({ where: { id } }),
  countLinkedProducts: (categoryId: string) => prisma.product.count({ where: { categoryId } }),
  deleteById: (id: string) => prisma.category.delete({ where: { id } }),
};
