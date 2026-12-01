import { Prisma, Role } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/apiError.js";
import { hashPassword } from "../utils/security.js";

export interface UserQueryFilter {
  page?: number;
  limit?: number;
  search?: string;
  role?: Role;
  isActive?: boolean;
}

export class UserService {
  static async listUsers(filter: UserQueryFilter) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: "insensitive" } },
        { email: { contains: filter.search, mode: "insensitive" } }
      ];
    }

    if (filter.role) {
      where.role = filter.role;
    }

    if (typeof filter.isActive === "boolean") {
      where.isActive = filter.isActive;
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true
        }
      })
    ]);

    return {
      users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  static async createUser(data: {
    name: string;
    email: string;
    passwordPlain: string;
    role: Role;
  }) {
    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase() }
    });

    if (existing) {
      throw ApiError.conflict("Email sudah digunakan oleh pengguna lain", "EMAIL_EXISTS");
    }

    const passwordHash = await hashPassword(data.passwordPlain);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        passwordHash,
        role: data.role,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true
      }
    });

    return user;
  }

  static async updateUser(
    targetUserId: string,
    currentUserId: string,
    data: { name?: string; email?: string; role?: Role }
  ) {
    const targetIdBig = BigInt(targetUserId);
    const currentIdBig = BigInt(currentUserId);

    const targetUser = await prisma.user.findUnique({ where: { id: targetIdBig } });
    if (!targetUser) {
      throw ApiError.notFound("Pengguna tidak ditemukan");
    }

    // BR-020: Admin tidak dapat menurunkan role dirinya sendiri
    if (targetIdBig === currentIdBig && data.role && data.role !== Role.ADMIN) {
      throw ApiError.unprocessableEntity(
        "Anda tidak dapat menurunkan role Administrator akun Anda sendiri",
        "CANNOT_DEMOTE_SELF"
      );
    }

    if (data.email && data.email.toLowerCase() !== targetUser.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email: data.email.toLowerCase() }
      });
      if (emailExists) {
        throw ApiError.conflict("Email sudah digunakan oleh pengguna lain", "EMAIL_EXISTS");
      }
    }

    const updated = await prisma.user.update({
      where: { id: targetIdBig },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.email && { email: data.email.toLowerCase() }),
        ...(data.role && { role: data.role })
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        updatedAt: true
      }
    });

    return updated;
  }

  static async updateStatus(
    targetUserId: string,
    currentUserId: string,
    isActive: boolean
  ) {
    const targetIdBig = BigInt(targetUserId);
    const currentIdBig = BigInt(currentUserId);

    const targetUser = await prisma.user.findUnique({ where: { id: targetIdBig } });
    if (!targetUser) {
      throw ApiError.notFound("Pengguna tidak ditemukan");
    }

    // BR-020: Admin tidak dapat menonaktifkan akun sendiri
    if (targetIdBig === currentIdBig && !isActive) {
      throw ApiError.unprocessableEntity(
        "Anda tidak dapat menonaktifkan akun Administrator Anda sendiri",
        "CANNOT_DEACTIVATE_SELF"
      );
    }

    // BR-020: Minimal 1 Admin aktif harus selalu tersisa di sistem
    if (targetUser.role === Role.ADMIN && !isActive) {
      const activeAdminCount = await prisma.user.count({
        where: { role: Role.ADMIN, isActive: true }
      });

      if (activeAdminCount <= 1) {
        throw ApiError.unprocessableEntity(
          "Tidak dapat menonaktifkan Admin ini karena merupakan satu-satunya Admin aktif di sistem",
          "LAST_ADMIN_PROTECTION"
        );
      }
    }

    const updated = await prisma.user.update({
      where: { id: targetIdBig },
      data: { isActive },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true
      }
    });

    // Revoke sessions jika dinonaktifkan
    if (!isActive) {
      await prisma.refreshToken.deleteMany({
        where: { userId: targetIdBig }
      });
    }

    return updated;
  }

  static async resetPassword(targetUserId: string, newPasswordPlain: string) {
    const targetIdBig = BigInt(targetUserId);
    const targetUser = await prisma.user.findUnique({ where: { id: targetIdBig } });
    if (!targetUser) {
      throw ApiError.notFound("Pengguna tidak ditemukan");
    }

    const newHash = await hashPassword(newPasswordPlain);
    await prisma.user.update({
      where: { id: targetIdBig },
      data: { passwordHash: newHash }
    });

    await prisma.refreshToken.deleteMany({
      where: { userId: targetIdBig }
    });
  }
}

