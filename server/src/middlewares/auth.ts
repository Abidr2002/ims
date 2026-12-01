import { Request, Response, NextFunction } from "express";
import { Role } from "@prisma/client";
import { ApiError } from "../utils/apiError.js";
import { verifyAccessToken } from "../utils/security.js";
import { prisma } from "../config/prisma.js";

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw ApiError.unauthorized("Token autentikasi tidak ditemukan", "MISSING_TOKEN");
    }

    const token = authHeader.split(" ")[1];
    const decoded = verifyAccessToken(token);

    // Verifikasi user masih aktif di database
    const user = await prisma.user.findUnique({
      where: { id: BigInt(decoded.userId) },
      select: { id: true, email: true, role: true, isActive: true }
    });

    if (!user) {
      throw ApiError.unauthorized("Akun pengguna tidak ditemukan", "USER_NOT_FOUND");
    }

    if (!user.isActive) {
      throw ApiError.forbidden("Akun telah dinonaktifkan, hubungi administrator", "ACCOUNT_DEACTIVATED");
    }

    req.user = {
      userId: user.id.toString(),
      email: user.email,
      role: user.role
    };

    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...allowedRoles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(ApiError.unauthorized());
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Akses ditolak. Fitur ini memerlukan salah satu hak akses: ${allowedRoles.join(", ")}`,
          "FORBIDDEN_ROLE"
        )
      );
    }

    next();
  };
};

