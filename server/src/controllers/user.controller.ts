import { Request, Response, NextFunction } from "express";
import { UserService } from "../services/user.service.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { Role } from "@prisma/client";

export class UserController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, search, role, isActive } = req.query;

      const result = await UserService.listUsers({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        search: search as string,
        role: role as Role,
        isActive: isActive !== undefined ? isActive === "true" : undefined
      });

      return ApiResponse.success(res, result.users, 200, result.meta);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, email, password, role } = req.body;
      const user = await UserService.createUser({
        name,
        email,
        passwordPlain: password,
        role
      });

      return ApiResponse.created(res, user);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const targetId = req.params.id;
      const currentUserId = req.user!.userId;
      const { name, email, role } = req.body;

      const updated = await UserService.updateUser(targetId, currentUserId, {
        name,
        email,
        role
      });

      return ApiResponse.success(res, updated);
    } catch (error) {
      next(error);
    }
  }

  static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const targetId = req.params.id;
      const currentUserId = req.user!.userId;
      const { isActive } = req.body;

      const updated = await UserService.updateStatus(targetId, currentUserId, isActive);

      return ApiResponse.success(res, updated);
    } catch (error) {
      next(error);
    }
  }

  static async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const targetId = req.params.id;
      const { newPassword } = req.body;

      await UserService.resetPassword(targetId, newPassword);

      return ApiResponse.success(res, {
        message: "Password pengguna berhasil direset."
      });
    } catch (error) {
      next(error);
    }
  }
}

