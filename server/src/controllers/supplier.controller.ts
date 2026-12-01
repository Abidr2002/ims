import { Request, Response, NextFunction } from "express";
import { SupplierService } from "../services/supplier.service.js";
import { ApiResponse } from "../utils/apiResponse.js";

export class SupplierController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { search, isActive, page, limit } = req.query;
      const limitAll = limit === "all";

      const result = await SupplierService.list(
        search as string,
        isActive !== undefined ? isActive === "true" : undefined,
        page ? Number(page) : 1,
        limit && !limitAll ? Number(limit) : 20,
        limitAll
      );

      return ApiResponse.success(res, result.suppliers, 200, result.meta || undefined);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const supplier = await SupplierService.getById(req.params.id);
      return ApiResponse.success(res, supplier);
    } catch (error) {
      next(error);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const supplier = await SupplierService.create(req.body);
      return ApiResponse.created(res, supplier);
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await SupplierService.update(req.params.id, req.body);
      return ApiResponse.success(res, updated);
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await SupplierService.delete(req.params.id);
      return ApiResponse.success(res, result);
    } catch (error) {
      next(error);
    }
  }
}

