import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/apiError.js";

export class SupplierService {
  static async list(
    search?: string,
    isActive?: boolean,
    page = 1,
    limit = 20,
    limitAll = false
  ) {
    const where: Prisma.SupplierWhereInput = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { contactPerson: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } }
      ];
    }

    if (typeof isActive === "boolean") {
      where.isActive = isActive;
    }

    if (limitAll) {
      const suppliers = await prisma.supplier.findMany({
        where,
        orderBy: { name: "asc" }
      });
      return { suppliers, meta: null };
    }

    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const skip = (safePage - 1) * safeLimit;

    const [total, suppliers] = await Promise.all([
      prisma.supplier.count({ where }),
      prisma.supplier.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy: { name: "asc" }
      })
    ]);

    return {
      suppliers,
      meta: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit)
      }
    };
  }

  static async getById(id: string) {
    const supplier = await prisma.supplier.findUnique({
      where: { id: BigInt(id) }
    });

    if (!supplier) {
      throw ApiError.notFound("Supplier tidak ditemukan");
    }

    return supplier;
  }

  static async create(data: {
    name: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
    address?: string;
  }) {
    const existing = await prisma.supplier.findFirst({
      where: { name: { equals: data.name, mode: "insensitive" } }
    });

    if (existing) {
      throw ApiError.conflict("Nama supplier sudah digunakan", "SUPPLIER_NAME_EXISTS");
    }

    const supplier = await prisma.supplier.create({
      data: {
        name: data.name.trim(),
        contactPerson: data.contactPerson?.trim() || null,
        phone: data.phone?.trim() || null,
        email: data.email?.trim() || null,
        address: data.address?.trim() || null,
        isActive: true
      }
    });

    return supplier;
  }

  static async update(
    id: string,
    data: {
      name?: string;
      contactPerson?: string;
      phone?: string;
      email?: string;
      address?: string;
      isActive?: boolean;
    }
  ) {
    const supplierId = BigInt(id);
    const existing = await prisma.supplier.findUnique({ where: { id: supplierId } });

    if (!existing) {
      throw ApiError.notFound("Supplier tidak ditemukan");
    }

    if (data.name && data.name.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await prisma.supplier.findFirst({
        where: {
          name: { equals: data.name, mode: "insensitive" },
          id: { not: supplierId }
        }
      });

      if (duplicate) {
        throw ApiError.conflict("Nama supplier sudah digunakan", "SUPPLIER_NAME_EXISTS");
      }
    }

    const updated = await prisma.supplier.update({
      where: { id: supplierId },
      data: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.contactPerson !== undefined && { contactPerson: data.contactPerson?.trim() || null }),
        ...(data.phone !== undefined && { phone: data.phone?.trim() || null }),
        ...(data.email !== undefined && { email: data.email?.trim() || null }),
        ...(data.address !== undefined && { address: data.address?.trim() || null }),
        ...(typeof data.isActive === "boolean" && { isActive: data.isActive })
      }
    });

    return updated;
  }

  static async delete(id: string) {
    const supplierId = BigInt(id);
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
      include: {
        _count: { select: { transactions: true } }
      }
    });

    if (!supplier) {
      throw ApiError.notFound("Supplier tidak ditemukan");
    }

    // BR-013: Jika sudah memiliki transaksi, soft-delete (nonaktifkan). Jika belum, delete permanen.
    if (supplier._count.transactions > 0) {
      await prisma.supplier.update({
        where: { id: supplierId },
        data: { isActive: false }
      });
      return { deleted: false, deactivated: true };
    }

    await prisma.supplier.delete({ where: { id: supplierId } });
    return { deleted: true, deactivated: false };
  }
}

