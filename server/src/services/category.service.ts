import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/apiError.js";

export class CategoryService {
  static async list(search?: string, page = 1, limit = 20, limitAll = false) {
    const where = search
      ? { name: { contains: search, mode: "insensitive" as const } }
      : {};

    if (limitAll) {
      const categories = await prisma.category.findMany({
        where,
        orderBy: { name: "asc" },
        include: {
          _count: { select: { products: true } }
        }
      });

      return {
        categories: categories.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description,
          productCount: c._count.products,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt
        })),
        meta: null
      };
    }

    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;

    const [total, categories] = await Promise.all([
      prisma.category.count({ where }),
      prisma.category.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy: { name: "asc" },
        include: {
          _count: { select: { products: true } }
        }
      })
    ]);

    return {
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        productCount: c._count.products,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt
      })),
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit)
      }
    };
  }

  static async getById(id: string) {
    const category = await prisma.category.findUnique({
      where: { id: BigInt(id) },
      include: {
        _count: { select: { products: true } }
      }
    });

    if (!category) {
      throw ApiError.notFound("Kategori tidak ditemukan");
    }

    return {
      id: category.id,
      name: category.name,
      description: category.description,
      productCount: category._count.products,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt
    };
  }

  static async create(data: { name: string; description?: string }) {
    const existing = await prisma.category.findFirst({
      where: { name: { equals: data.name, mode: "insensitive" } }
    });

    if (existing) {
      throw ApiError.conflict("Nama kategori sudah digunakan", "CATEGORY_NAME_EXISTS");
    }

    const category = await prisma.category.create({
      data: {
        name: data.name.trim(),
        description: data.description?.trim() || null
      }
    });

    return category;
  }

  static async update(id: string, data: { name?: string; description?: string }) {
    const categoryId = BigInt(id);
    const existing = await prisma.category.findUnique({ where: { id: categoryId } });

    if (!existing) {
      throw ApiError.notFound("Kategori tidak ditemukan");
    }

    if (data.name && data.name.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await prisma.category.findFirst({
        where: {
          name: { equals: data.name, mode: "insensitive" },
          id: { not: categoryId }
        }
      });

      if (duplicate) {
        throw ApiError.conflict("Nama kategori sudah digunakan", "CATEGORY_NAME_EXISTS");
      }
    }

    const updated = await prisma.category.update({
      where: { id: categoryId },
      data: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.description !== undefined && { description: data.description?.trim() || null })
      }
    });

    return updated;
  }

  static async delete(id: string) {
    const categoryId = BigInt(id);
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      include: {
        _count: { select: { products: true } }
      }
    });

    if (!category) {
      throw ApiError.notFound("Kategori tidak ditemukan");
    }

    // BR-014: Kategori yang masih dipakai produk tidak dapat dihapus
    if (category._count.products > 0) {
      throw ApiError.conflict(
        `Kategori tidak dapat dihapus karena masih digunakan oleh ${category._count.products} produk`,
        "CATEGORY_IN_USE"
      );
    }

    await prisma.category.delete({ where: { id: categoryId } });
  }
}

