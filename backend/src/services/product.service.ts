import path from 'node:path';
import { ConflictError, ForbiddenError, NotFoundError } from '../expectation/index.ts';
import { deleteObject, uploadObject, publicUrlFor } from '../clients/storage.client.ts';
import * as categoryService from './category.service.ts';
import { productRepository } from '../repositories/product.repository.ts';
import { DEACTIVATED_VISIBILITY_MESSAGE, isOwner, resolveAktifFilter } from '../policies/product.policy.ts';
import { buildWhere, orderByFor, parseSort } from '../utils/helpers/product-query.ts';
import { buildMetadata, parseLimit, parsePage } from '../utils/query.ts';
import { isUniqueViolation } from '../utils/prisma-error.ts';
import { toProductResponse } from '../utils/helpers/product-mapper.ts';
import { toPrismaInventoryType } from '../utils/helpers/stock-status.ts';
import type { Prisma } from '../generated/prisma/client.ts';
import type { ListResult, ProductResponse, ListProductQuery } from '../types/product.type.ts';
import type { createProductInput, updateProductInput } from '../schemas/product.schema.ts';

const DUPLICATE_NAME_MESSAGE = 'Nama produk sudah ada pada satuan yang sama';

function normalizeOptionalSupplier(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function listProducts(query: ListProductQuery, requesterRole: string): Promise<ListResult<ProductResponse>> {
  const halaman = parsePage(query.halaman);
  const limit = parseLimit(query.limit);
  const aktif = resolveAktifFilter(query, requesterRole);
  const { key, direction } = parseSort(query.sort);
  const where = buildWhere(query, aktif);
  const orderBy = [orderByFor(key, direction), { id: 'asc' } as const];
  const statusFilter = query.status_stok;

  if (statusFilter !== undefined) {
    const rows = await productRepository.findMany({ where, orderBy });
    const filtered = rows.map((row) => toProductResponse(row)).filter((item) => item.status_stok === statusFilter);
    const offset = (halaman - 1) * limit;

    return {
      items: filtered.slice(offset, offset + limit),
      metadata: buildMetadata(halaman, limit, filtered.length),
    };
  }

  const [rows, total] = await Promise.all([
    productRepository.findMany({ where, orderBy, skip: (halaman - 1) * limit, take: limit }),
    productRepository.count(where),
  ]);

  return { items: rows.map((row) => toProductResponse(row)), metadata: buildMetadata(halaman, limit, total) };
}

export async function getProductById(id: string, requesterRole: string): Promise<ProductResponse> {
  const row = await productRepository.findById(id);

  if (!row) {
    throw new NotFoundError('Produk tidak ditemukan');
  }

  if (row.isDeleted && !isOwner(requesterRole)) {
    throw new ForbiddenError(DEACTIVATED_VISIBILITY_MESSAGE);
  }

  return toProductResponse(row);
}

export async function createProduct(input: createProductInput, actorId:  number, file?: Express.Multer.File): Promise<ProductResponse> {
  const nama = input.nama.trim();
  const satuan = input.satuan.trim();
  const duplicate = await productRepository.findDuplicate(nama, satuan);

  if (duplicate) {
    throw new ConflictError(DUPLICATE_NAME_MESSAGE);
  }

  await categoryService.assertExists(input.id_kategori);

  // Upload gambar ke object storage setelah validasi lolos (hindari objek yatim bila request gagal).
  let imageId: string | null = null;
  let imageUrl: string | null = null;
  if (file) {
    const ext = path.extname(file.originalname) || '.jpg';
    const key = `products/${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    await uploadObject(key, file.buffer, file.mimetype);
    imageId = key;
    imageUrl = publicUrlFor(key);
  }

  const stokAwal = input.jumlah_stok_awal !== undefined ? Number(input.jumlah_stok_awal) : 0;
  const data: Prisma.ProductUncheckedCreateInput = {
    name: nama,
    categoryId: input.id_kategori,
    unit: satuan,
    supplier: normalizeOptionalSupplier(input.pemasok),
    purchasePrice: Number(input.harga_beli),
    price: Number(input.harga_jual),
    stock: stokAwal,
    imageId: imageId,
    imageUrl: imageUrl,
    minStock: Number(input.stok_minimum),
    inventoryType: input.jenis_persediaan ? toPrismaInventoryType(input.jenis_persediaan) : 'FISIK',
    createdById: actorId,
  };

  try {
    const created = await productRepository.createWithInitialStock(data, actorId);

    return toProductResponse(created);
  } catch (error) {
    if (imageId) {
      await deleteObject(imageId).catch(() => {});
    }

    if (isUniqueViolation(error)) {
      throw new ConflictError(DUPLICATE_NAME_MESSAGE);
    }

    throw error;
  }
}

export async function updateProduct(id: string, input: updateProductInput): Promise<ProductResponse> {
  const existing = await productRepository.findById(id);

  if (!existing) {
    throw new NotFoundError('Produk tidak ditemukan');
  }

  if (input.id_kategori !== undefined) {
    await categoryService.assertExists(input.id_kategori);
  }

  const nama = input.nama?.trim() ?? existing.name;
  const satuan = input.satuan?.trim() ?? existing.unit;

  if (nama !== existing.name || satuan !== existing.unit) {
      const duplicate = await productRepository.findDuplicate(nama, satuan, id);

      if (duplicate) {
        throw new ConflictError(DUPLICATE_NAME_MESSAGE);
      }
    }

  const data: Prisma.ProductUncheckedUpdateInput = {
    ...(input.nama === undefined ? {} : { name: nama }),
    ...(input.satuan === undefined ? {} : { unit: satuan }),
    ...(input.pemasok === undefined ? {} : { supplier: normalizeOptionalSupplier(input.pemasok) }),
    ...(input.id_kategori === undefined ? {} : { categoryId: input.id_kategori }),
    ...(input.harga_beli === undefined ? {} : { purchasePrice: input.harga_beli }),
    ...(input.harga_jual === undefined ? {} : { price: input.harga_jual }),
    ...(input.stok_minimum === undefined ? {} : { minStock: input.stok_minimum }),
    ...(input.jenis_persediaan === undefined ? {} : { inventoryType: toPrismaInventoryType(input.jenis_persediaan) }),
    ...(input.aktif === undefined ? {} : { isDeleted: !input.aktif }),
  };

  try {
    const updated = await productRepository.update(id, data);

    return toProductResponse(updated);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ConflictError(DUPLICATE_NAME_MESSAGE);
    }

    throw error;
  }
}

export async function deleteProduct(id: string): Promise<void> {
  const existing = await productRepository.findById(id);

  if (!existing) {
    throw new NotFoundError('Produk tidak ditemukan');
  }

  if (existing.isDeleted) {
    return;
  }

  await productRepository.softDelete(id);
}
