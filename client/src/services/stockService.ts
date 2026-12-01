import { api } from "./api.js";
import { TransactionSummary, TransactionDetail, ApiResponse, PaginationMeta } from "../types/index.js";

export const stockService = {
  async listTransactions(params?: {
    page?: number;
    limit?: number;
    type?: string;
    dateFrom?: string;
    dateTo?: string;
    productId?: string;
    supplierId?: string;
    search?: string;
  }): Promise<{ transactions: TransactionSummary[]; meta: PaginationMeta }> {
    const res = await api.get<ApiResponse<TransactionSummary[]>>("/transactions", { params });
    return {
      transactions: res.data.data,
      meta: res.data.meta!
    };
  },

  async getTransactionById(id: string): Promise<TransactionDetail> {
    const res = await api.get<ApiResponse<TransactionDetail>>(`/transactions/${id}`);
    return res.data.data;
  },

  async createStockIn(data: {
    supplierId: string;
    transactionDate?: string;
    notes?: string;
    items: Array<{ productId: string; quantity: number; unitCost?: number }>;
  }): Promise<any> {
    const res = await api.post<ApiResponse<any>>("/stock-in", data);
    return res.data.data;
  },

  async createStockOut(data: {
    destination: string;
    transactionDate?: string;
    notes?: string;
    items: Array<{ productId: string; quantity: number }>;
  }): Promise<any> {
    const res = await api.post<ApiResponse<any>>("/stock-out", data);
    return res.data.data;
  },

  async createAdjustment(data: {
    reason: string;
    transactionDate?: string;
    notes?: string;
    items: Array<{ productId: string; quantityChange: number }>;
  }): Promise<any> {
    const res = await api.post<ApiResponse<any>>("/stock-adjustments", data);
    return res.data.data;
  },

  async reverse(id: string, reason: string): Promise<any> {
    const res = await api.post<ApiResponse<any>>(`/transactions/${id}/reverse`, { reason });
    return res.data.data;
  }
};

