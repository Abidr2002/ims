import { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { env } from "../config/env.js";

const COOKIE_NAME = "refreshToken";

const getCookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 hari
});

const getClearCookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/"
});

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);

      res.cookie(COOKIE_NAME, result.refreshToken, getCookieOptions());

      return ApiResponse.success(res, {
        token: result.accessToken,
        user: result.user
      });
    } catch (error) {
      next(error);
    }
  }

  static async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const rawRefreshToken = req.cookies[COOKIE_NAME];
      const result = await AuthService.refresh(rawRefreshToken);

      res.cookie(COOKIE_NAME, result.refreshToken, getCookieOptions());

      return ApiResponse.success(res, {
        token: result.accessToken
      });
    } catch (error) {
      next(error);
    }
  }

  static async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const rawRefreshToken = req.cookies[COOKIE_NAME];
      await AuthService.logout(rawRefreshToken);

      res.clearCookie(COOKIE_NAME, getClearCookieOptions());

      return ApiResponse.noContent(res);
    } catch (error) {
      next(error);
    }
  }

  static async me(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const profile = await AuthService.getProfile(userId);

      return ApiResponse.success(res, profile);
    } catch (error) {
      next(error);
    }
  }

  static async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { currentPassword, newPassword } = req.body;

      await AuthService.changePassword(userId, currentPassword, newPassword);

      res.clearCookie(COOKIE_NAME, getClearCookieOptions());

      return ApiResponse.success(res, {
        message: "Password berhasil diperbarui. Silakan login kembali dengan password baru."
      });
    } catch (error) {
      next(error);
    }
  }
}

