import bcrypt from 'bcryptjs';
import { ConflictError, ForbiddenError, NotFoundError } from '../expectation/index.ts';
import { userRepository } from '../repositories/user.repository.ts';
import { isUniqueViolation } from '../utils/prisma-error.ts';
import { buildMetadata, parseLimit, parsePage } from '../utils/query.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import type { createKeeperInput, updateKeeperInput } from '../schemas/user-management.schema.ts';
import type { ListResult } from '../types/product.type.ts';
import type { KeeperUserResponse, KeeperUserRow, KeeperWhere, ListUsersQuery } from '../types/user.type.ts';

const DUPLICATE_EMAIL_MESSAGE = 'Email sudah digunakan';

function toKeeperResponse(row: KeeperUserRow): KeeperUserResponse {
  return {
    id: row.id,
    nama: row.name,
    email: row.email,
    peran: row.role,
    aktif: row.isActive,
    dibuat_pada: row.createdAt.toISOString(),
    diperbarui_pada: row.updatedAt.toISOString(),
  };
}

function buildKeeperWhere(query: ListUsersQuery): KeeperWhere {
  const keyword = query.q?.trim();
  const where: KeeperWhere = { role: 'KEEPER' };

  if (query.aktif === 'true') {
    where.isActive = true;
  } else if (query.aktif === 'false') {
    where.isActive = false;
  }

  if (keyword) {
    where.OR = [
      { name: { contains: keyword, mode: 'insensitive' } },
      { email: { contains: keyword, mode: 'insensitive' } },
    ];
  }

  return where;
}

async function assertManagedKeeper(id: number): Promise<KeeperUserRow> {
  const user = await userRepository.findKeeperById(id);

  if (!user) {
    throw new NotFoundError('Akun penjaga tidak ditemukan');
  }

  if (user.role !== 'KEEPER') {
    throw new ForbiddenError('Hanya akun KEEPER yang dapat dikelola melalui endpoint ini');
  }

  return user;
}

export async function listKeepers(query: ListUsersQuery): Promise<ListResult<KeeperUserResponse>> {
  const halaman = parsePage(query.halaman);
  const limit = parseLimit(query.limit);
  const where = buildKeeperWhere(query);

  const [rows, total] = await Promise.all([
    userRepository.findManyKeepers({
      where,
      skip: (halaman - 1) * limit,
      take: limit,
    }),
    userRepository.countKeepers(where),
  ]);

  return {
    items: rows.map(toKeeperResponse),
    metadata: buildMetadata(halaman, limit, total),
  };
}

export async function getKeeperById(id: number): Promise<KeeperUserResponse> {
  const user = await assertManagedKeeper(id);
  return toKeeperResponse(user);
}

export async function createKeeper(input: createKeeperInput): Promise<KeeperUserResponse> {
  const nama = input.nama.trim();
  const email = input.email.trim().toLowerCase();
  const rawPassword = input.password ?? input.kata_sandi ?? '';

  const duplicate = await userRepository.findByEmail(email);
  if (duplicate) {
    throw new ConflictError(DUPLICATE_EMAIL_MESSAGE);
  }

  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  try {
    const created = await userRepository.createKeeper({
      name: nama,
      email,
      password: hashedPassword,
    });

    return toKeeperResponse(created);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError(DUPLICATE_EMAIL_MESSAGE);
    }

    throw error;
  }
}

export async function updateKeeper(id: number, input: updateKeeperInput): Promise<KeeperUserResponse> {
  const existing = await assertManagedKeeper(id);

  const nextEmail = input.email?.trim().toLowerCase();
  if (nextEmail !== undefined && nextEmail !== existing.email.toLowerCase()) {
    const duplicate = await userRepository.findByEmail(nextEmail, id);
    if (duplicate) {
      throw new ConflictError(DUPLICATE_EMAIL_MESSAGE);
    }
  }

  const rawPassword = input.password ?? input.kata_sandi;
  const hashedPassword = rawPassword !== undefined ? await bcrypt.hash(rawPassword, 10) : undefined;

  const data: Prisma.UserUpdateInput = {
    ...(input.nama === undefined ? {} : { name: input.nama.trim() }),
    ...(nextEmail === undefined ? {} : { email: nextEmail }),
    ...(hashedPassword === undefined ? {} : { password: hashedPassword }),
    ...(input.aktif === undefined ? {} : { isActive: input.aktif }),
  };

  try {
    const updated = await userRepository.updateKeeper(id, data, input.aktif === false);
    return toKeeperResponse(updated);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError(DUPLICATE_EMAIL_MESSAGE);
    }

    throw error;
  }
}

export async function deactivateKeeper(id: number): Promise<void> {
  await assertManagedKeeper(id);
  await userRepository.deactivateKeeper(id);
}
