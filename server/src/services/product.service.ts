import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/apiError.js";

export interface ProductQueryFilter {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  stockStatus?: "all" | "low" | "out";
  isActive?: boolean;
  sortBy?: "name" | "sku" | "currentStock" | "createdAt";
  order?: "asc" | "desc";
}

export class ProductService {
  static async list(filter: ProductQueryFilter) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: "insensitive" } },
        { sku: { contains: filter.search, mode: "insensitive" } }
      ];
    }

    if (filter.categoryId) {
      where.categoryId = BigInt(filter.categoryId);
    }

    if (typeof filter.isActive === "boolean") {
      where.isActive = filter.isActive;
    }

    if (filter.stockStatus === "out") {
      where.currentStock = 0;
    }

    const orderByField = filter.sortBy || "createdAt";
    const orderDirection = filter.order === "asc" ? "asc" : "desc";

    let [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [orderByField]: orderDirection },
        include: {
          category: {
            select: { id: true, name: true }
          }
        }
      })
    ]);

    // Handle filter "low" stock (currentStock <= minStock and minStock > 0)
    if (filter.stockStatus === "low") {
      products = products.filter((p) => p.minStock > 0 && p.currentStock <= p.minStock);
    }

    const formatted = products.map((p) => {
      let stockStatus = "NORMAL";
      if (p.currentStock === 0) {
        stockStatus = "HABIS";
      } else if (p.minStock > 0 && p.currentStock <= p.minStock) {
        stockStatus = "RENDAH";
      }

      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        description: p.description,
        category: p.category,
        unit: p.unit,
        purchasePrice: p.purchasePrice,
        sellingPrice: p.sellingPrice,
        currentStock: p.currentStock,
        minStock: p.minStock,
        stockStatus,
        isActive: p.isActive,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt
      };
    });

    return {
      products: formatted,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  static async getById(id: string) {
    const productId = BigInt(id);
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: {
          select: { id: true, name: true }
        },
        items: {
          take: 10,
          orderBy: { id: "desc" },
          include: {
            transaction: {
              select: {
                docNumber: true,
                type: true,
                transactionDate: true,
                destination: true,
                supplier: { select: { name: true } },
                creator: { select: { name: true } }
              }
            }
          }
        }
      }
    });

    if (!product) {
      throw ApiError.notFound("Produk tidak ditemukan");
    }

    let stockStatus = "NORMAL";
    if (product.currentStock === 0) {
      stockStatus = "HABIS";
    } else if (product.minStock > 0 && product.currentStock <= product.minStock) {
      stockStatus = "RENDAH";
    }

    const recentMovements = product.items.map((item) => ({
      id: item.id,
      docNumber: item.transaction.docNumber,
      type: item.transaction.type,
      transactionDate: item.transaction.transactionDate,
      partner: item.transaction.supplier?.name || item.transaction.destination || "-",
      quantityChange: item.quantityChange,
      stockBefore: item.stockBefore,
      stockAfter: item.stockAfter,
      createdBy: item.transaction.creator.name
    }));

    return {
      id: product.id,
      sku: product.sku,
      name: product.name,
      description: product.description,
      category: product.category,
      unit: product.unit,
      purchasePrice: product.purchasePrice,
      sellingPrice: product.sellingPrice,
      currentStock: product.currentStock,
      minStock: product.minStock,
      stockStatus,
      isActive: product.isActive,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
      recentMovements
    };
  }

  static async create(data: {
    sku: string;
    name: string;
    description?: string;
    categoryId: string;
    unit: string;
    purchasePrice?: number;
    sellingPrice?: number;
    minStock?: number;
  }) {
    const skuFormatted = data.sku.trim().toUpperCase();

    const existingSku = await prisma.product.findUnique({
      where: { sku: skuFormatted }
    });

    if (existingSku) {
      throw ApiError.conflict("SKU sudah digunakan oleh produk lain", "SKU_EXISTS");
    }

    const category = await prisma.category.findUnique({
      where: { id: BigInt(data.categoryId) }
    });

    if (!category) {
      throw ApiError.notFound("Kategori yang dipilih tidak ditemukan");
    }

    // BR-010: Produk baru dibuat selalu dengan currentStock = 0
    const product = await prisma.product.create({
      data: {
        sku: skuFormatted,
        name: data.name.trim(),
        description: data.description?.trim() || null,
        categoryId: category.id,
        unit: data.unit.trim(),
        purchasePrice: data.purchasePrice || 0,
        sellingPrice: data.sellingPrice || 0,
        currentStock: 0,
        minStock: data.minStock || 0,
        isActive: true
      },
      include: {
        category: { select: { id: true, name: true } }
      }
    });

    return product;
  }

  static async update(
    id: string,
    data: {
      sku?: string;
      name?: string;
      description?: string;
      categoryId?: string;
      unit?: string;
      purchasePrice?: number;
      sellingPrice?: number;
      minStock?: number;
    }
  ) {
    const productId = BigInt(id);
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        _count: { select: { items: true } }
      }
    });

    if (!product) {
      throw ApiError.notFound("Produk tidak ditemukan");
    }

    const hasTransactions = product._count.items > 0;

    // BR-025: SKU tidak boleh diubah jika produk sudah memiliki riwayat transaksi
    if (data.sku) {
      const newSku = data.sku.trim().toUpperCase();
      if (newSku !== product.sku) {
        if (hasTransactions) {
          throw ApiError.unprocessableEntity(
            "SKU tidak dapat diubah karena produk sudah memiliki riwayat transaksi",
            "SKU_LOCKED"
          );
        }

        const duplicate = await prisma.product.findUnique({ where: { sku: newSku } });
        if (duplicate) {
          throw ApiError.conflict("SKU sudah digunakan oleh produk lain", "SKU_EXISTS");
        }
      }
    }

    // BR-023: Satuan tidak boleh diubah jika produk sudah memiliki riwayat transaksi
    if (data.unit && data.unit.trim() !== product.unit && hasTransactions) {
      throw ApiError.unprocessableEntity(
        "Satuan tidak dapat diubah karena produk sudah memiliki riwayat transaksi",
        "UNIT_LOCKED"
      );
    }

    if (data.categoryId) {
      const categoryExists = await prisma.category.findUnique({
        where: { id: BigInt(data.categoryId) }
      });
      if (!categoryExists) {
        throw ApiError.notFound("Kategori yang dipilih tidak ditemukan");
      }
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: {
        ...(data.sku && { sku: data.sku.trim().toUpperCase() }),
        ...(data.name && { name: data.name.trim() }),
        ...(data.description !== undefined && { description: data.description?.trim() || null }),
        ...(data.categoryId && { categoryId: BigInt(data.categoryId) }),
        ...(data.unit && { unit: data.unit.trim() }),
        ...(data.purchasePrice !== undefined && { purchasePrice: data.purchasePrice }),
        ...(data.sellingPrice !== undefined && { sellingPrice: data.sellingPrice }),
        ...(data.minStock !== undefined && { minStock: data.minStock })
      },
      include: {
        category: { select: { id: true, name: true } }
      }
    });

    return updated;
  }

  static async delete(id: string) {
    const productId = BigInt(id);
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        _count: { select: { items: true } }
      }
    });

    if (!product) {
      throw ApiError.notFound("Produk tidak ditemukan");
    }

    // BR-013: Produk yang sudah ada transaksi dinonaktifkan (soft delete)
    if (product._count.items > 0) {
      await prisma.product.update({
        where: { id: productId },
        data: { isActive: false }
      });
      return { deleted: false, deactivated: true };
    }

    await prisma.product.delete({ where: { id: productId } });
    return { deleted: true, deactivated: false };
  }

  static async updateStatus(id: string, isActive: boolean) {
    const productId = BigInt(id);
    const product = await prisma.product.findUnique({ where: { id: productId } });

    if (!product) {
      throw ApiError.notFound("Produk tidak ditemukan");
    }

    const updated = await prisma.product.update({
      where: { id: productId },
      data: { isActive }
    });

    return updated;
  }
}

