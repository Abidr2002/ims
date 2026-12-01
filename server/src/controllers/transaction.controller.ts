import { Request, Response, NextFunction } from "express";
import { StockTransactionService } from "../services/transaction.service.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { TransactionType } from "@prisma/client";

export class StockTransactionController {
  static async createStockIn(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const result = await StockTransactionService.createStockIn(userId, req.body);
      return ApiResponse.created(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async createStockOut(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const result = await StockTransactionService.createStockOut(userId, req.body);
      return ApiResponse.created(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async createAdjustment(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const result = await StockTransactionService.createAdjustment(userId, req.body);
      return ApiResponse.created(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async reverse(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { reason } = req.body;
      const result = await StockTransactionService.reverseTransaction(userId, req.params.id, reason);
      return ApiResponse.created(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, type, dateFrom, dateTo, productId, supplierId, search } = req.query;

      const result = await StockTransactionService.listTransactions({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        type: type as TransactionType,
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        productId: productId as string,
        supplierId: supplierId as string,
        search: search as string
      });

      return ApiResponse.success(res, result.transactions, 200, result.meta);
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await StockTransactionService.getTransactionById(req.params.id);
      return ApiResponse.success(res, result);
    } catch (error) {
      next(error);
    }
  }
}

