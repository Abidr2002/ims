import { Response } from "express";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    statusCode = 200,
    meta?: PaginationMeta
  ) {
    return res.status(statusCode).json({
      success: true,
      data,
      ...(meta && { meta })
    });
  }

  static created<T>(res: Response, data: T, meta?: PaginationMeta) {
    return this.success(res, data, 201, meta);
  }

  static noContent(res: Response) {
    return res.status(204).send();
  }
}

