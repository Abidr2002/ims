import { api, API_BASE_URL } from "./api.js";
import { ApiResponse, PaginationMeta } from "../types/index.js";

export const reportService = {
  async getStockReport(params?: {
    categoryId?: string;
    stockStatus?: string;
    includeInactive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ data: any[]; summary: any; meta: PaginationMeta }> {
    const res = await api.get<ApiResponse<any[]>>("/reports/stock", { params });
    return {
      data: res.data.data,
      summary: (res.data.meta as any)?.summary || {},
      meta: res.data.meta!
    };
  },

  async getTransactionReport(params?: {
    dateFrom?: string;
    dateTo?: string;
    type?: string;
    productId?: string;
    supplierId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: any[]; summary: any; meta: PaginationMeta }> {
    const res = await api.get<ApiResponse<any[]>>("/reports/transactions", { params });
    return {
      data: res.data.data,
      summary: (res.data.meta as any)?.summary || {},
      meta: res.data.meta!
    };
  },

  getExportUrl(type: "stock" | "transactions", format: "csv" | "pdf", params?: Record<string, any>): string {
    const query = new URLSearchParams({ ...params, format }).toString();
    return `${API_BASE_URL}/reports/${type}/export?${query}`;
  }
};

