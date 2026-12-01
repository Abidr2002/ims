import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/apiError.js";
import {
  comparePassword,
  generateAccessToken,
  generateRefreshTokenString,
  hashPassword,
  hashRefreshToken
} from "../utils/security.js";

const REFRESH_TOKEN_DAYS = 7;

export class AuthService {
  static async login(email: string, passwordPlain: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      throw ApiError.unauthorized("Email atau password salah", "INVALID_CREDENTIALS");
    }

    const isMatch = await comparePassword(passwordPlain, user.passwordHash);
    if (!isMatch) {
      throw ApiError.unauthorized("Email atau password salah", "INVALID_CREDENTIALS");
    }

    if (!user.isActive) {
      throw ApiError.forbidden("Akun telah dinonaktifkan, hubungi administrator", "ACCOUNT_DEACTIVATED");
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    const accessToken = generateAccessToken({
      userId: user.id.toString(),
      email: user.email,
      role: user.role
    });

    const rawRefreshToken = generateRefreshTokenString();
    const tokenHash = hashRefreshToken(rawRefreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_DAYS);

    await prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: user.id,
        expiresAt
      }
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      user: {
        id: user.id.toString(),
        name: user.name,
        email: user.email,
        role: user.role
      }
    };
  }

  static async refresh(rawRefreshToken: string) {
    if (!rawRefreshToken) {
      throw ApiError.unauthorized("Refresh token tidak ditemukan", "MISSING_REFRESH_TOKEN");
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true }
    });

    if (!storedToken) {
      throw ApiError.unauthorized("Refresh token tidak valid", "INVALID_REFRESH_TOKEN");
    }

    if (new Date() > storedToken.expiresAt) {
      await prisma.refreshToken.deleteMany({ where: { id: storedToken.id } });
      throw ApiError.unauthorized("Refresh token telah kedaluwarsa", "REFRESH_TOKEN_EXPIRED");
    }

    if (!storedToken.user.isActive) {
      await prisma.refreshToken.deleteMany({ where: { id: storedToken.id } });
      throw ApiError.forbidden("Akun telah dinonaktifkan", "ACCOUNT_DEACTIVATED");
    }

    // Rotasi refresh token: Terbitkan token baru dan hapus token lama secara atomik
    const newRawRefreshToken = generateRefreshTokenString();
    const newTokenHash = hashRefreshToken(newRawRefreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_DAYS);

    await prisma.$transaction([
      prisma.refreshToken.deleteMany({ where: { id: storedToken.id } }),
      prisma.refreshToken.create({
        data: {
          tokenHash: newTokenHash,
          userId: storedToken.userId,
          expiresAt
        }
      })
    ]);

    const accessToken = generateAccessToken({
      userId: storedToken.user.id.toString(),
      email: storedToken.user.email,
      role: storedToken.user.role
    });

    return {
      accessToken,
      refreshToken: newRawRefreshToken
    };
  }

  static async logout(rawRefreshToken?: string) {
    if (rawRefreshToken) {
      const tokenHash = hashRefreshToken(rawRefreshToken);
      await prisma.refreshToken.deleteMany({
        where: { tokenHash }
      });
    }
  }

  static async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: BigInt(userId) },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true
      }
    });

    if (!user) {
      throw ApiError.notFound("Pengguna tidak ditemukan");
    }

    return user;
  }

  static async changePassword(
    userId: string,
    currentPasswordPlain: string,
    newPasswordPlain: string
  ) {
    const user = await prisma.user.findUnique({
      where: { id: BigInt(userId) }
    });

    if (!user) {
      throw ApiError.notFound("Pengguna tidak ditemukan");
    }

    const isMatch = await comparePassword(currentPasswordPlain, user.passwordHash);
    if (!isMatch) {
      throw ApiError.badRequest("Password saat ini salah", "INVALID_CURRENT_PASSWORD");
    }

    const newHash = await hashPassword(newPasswordPlain);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash }
    });

    // Revoke all existing refresh tokens for security
    await prisma.refreshToken.deleteMany({
      where: { userId: user.id }
    });
  }
}

