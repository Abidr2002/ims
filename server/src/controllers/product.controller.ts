import { Request, Response, NextFunction } from "express";
import { ProductService } from "../services/product.service.js";
import { ApiResponse } from "../utils/apiResponse.js";

export class ProductController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        page,
        limit,
        search,
        categoryId,
        stockStatus,
        isActive,
        sortBy,
        order
      } = req.query;

      const result = await ProductService.list({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        search: search as string,
        categoryId: categoryId as string,
        stockStatus: stockStatus as "all" | "low" | "out",
        isActive: isActive !== undefined ? isActive === "true" : undefined,
        sortBy: sortBy as "name" | "sku" | "currentStock" | "createdAt",
        order: order as "asc" | "desc"
      });

      return ApiResponse.success(res, result.products, 200, result.meta);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await ProductService.getById(req.params.id);
      return ApiResponse.success(res, product);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await ProductService.create(req.body);
      return ApiResponse.created(res, product);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await ProductService.update(req.params.id, req.body);
      return ApiResponse.success(res, updated);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ProductService.delete(req.params.id);
      return ApiResponse.success(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { isActive } = req.body;
      const updated = await ProductService.updateStatus(req.params.id, isActive);
      return ApiResponse.success(res, updated);
    } catch (error) {
      next(error);
    }
  }
}

