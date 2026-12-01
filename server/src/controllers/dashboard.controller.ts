import { Request, Response, NextFunction } from "express";
import { DashboardService } from "../services/dashboard.service.js";
import { ApiResponse } from "../utils/apiResponse.js";

export class DashboardController {
  static async summary(req: Request, res: Response, next: NextFunction) {
    try {
      const days = req.query.days ? Number(req.query.days) : 30;
      const data = await DashboardService.getSummary(days);
      return ApiResponse.success(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async transactionChart(req: Request, res: Response, next: NextFunction) {
    try {
      const days = req.query.days ? Number(req.query.days) : 30;
      const data = await DashboardService.getTransactionChart(days);
      return ApiResponse.success(res, data);
    } catch (error) {
      next(error);
    }
  }

  static async lowStock(req: Request, res: Response, next: NextFunction) {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 10;
      const data = await DashboardService.getLowStockProducts(limit);
      return ApiResponse.success(res, data);
    } catch (error) {
      next(error);
    }
  }
}

