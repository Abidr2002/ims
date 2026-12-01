import { Request, Response, NextFunction } from "express";
import { CategoryService } from "../services/category.service.js";
import { ApiResponse } from "../utils/apiResponse.js";

export class CategoryController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { search, page, limit } = req.query;
      const limitAll = limit === "all";

      const result = await CategoryService.list(
        search as string,
        page ? Number(page) : 1,
        limit && !limitAll ? Number(limit) : 20,
        limitAll
      );

      return ApiResponse.success(res, result.categories, 200, result.meta || undefined);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const category = await CategoryService.getById(req.params.id);
      return ApiResponse.success(res, category);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const category = await CategoryService.create(req.body);
      return ApiResponse.created(res, category);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await CategoryService.update(req.params.id, req.body);
      return ApiResponse.success(res, updated);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await CategoryService.delete(req.params.id);
      return ApiResponse.noContent(res);
    } catch (error) {
      next(error);
    }
  }
}

