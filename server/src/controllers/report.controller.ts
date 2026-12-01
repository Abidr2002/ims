import { Request, Response, NextFunction } from "express";
import { ReportService } from "../services/report.service.js";
import { ApiResponse } from "../utils/apiResponse.js";
import { TransactionType } from "@prisma/client";

export class ReportController {
  static async stockReport(req: Request, res: Response, next: NextFunction) {
    try {
      const { categoryId, stockStatus, includeInactive, page, limit } = req.query;

      const result = await ReportService.getStockReport({
        categoryId: categoryId as string,
        stockStatus: stockStatus as "all" | "low" | "out",
        includeInactive: includeInactive === "true",
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined
      });

      return ApiResponse.success(res, result.data, 200, {
        ...result.meta,
        summary: result.summary
      } as any);
    } catch (error) {
      next(error);
    }
  }

  static async exportStockReport(req: Request, res: Response, next: NextFunction) {
    try {
      const { format, categoryId, stockStatus, includeInactive } = req.query;
      const filter = {
        categoryId: categoryId as string,
        stockStatus: stockStatus as "all" | "low" | "out",
        includeInactive: includeInactive === "true"
      };

      if (format === "pdf") {
        await ReportService.exportStockPdf(res, filter);
      } else {
        // Default CSV
        await ReportService.exportStockCsv(res, filter);
      }
    } catch (error) {
      next(error);
    }
  }

  static async transactionReport(req: Request, res: Response, next: NextFunction) {
    try {
      const { dateFrom, dateTo, type, productId, supplierId, page, limit } = req.query;

      const result = await ReportService.getTransactionReport({
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        type: type as TransactionType,
        productId: productId as string,
        supplierId: supplierId as string,
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined
      });

      return ApiResponse.success(res, result.data, 200, {
        ...result.meta,
        summary: result.summary
      } as any);
    } catch (error) {
      next(error);
    }
  }

  static async exportTransactionReport(req: Request, res: Response, next: NextFunction) {
    try {
      const { format, dateFrom, dateTo, type, productId, supplierId } = req.query;
      const filter = {
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
        type: type as TransactionType,
        productId: productId as string,
        supplierId: supplierId as string
      };

      if (format === "pdf") {
        await ReportService.exportTransactionPdf(res, filter);
      } else {
        await ReportService.exportTransactionCsv(res, filter);
      }
    } catch (error) {
      next(error);
    }
  }
}

