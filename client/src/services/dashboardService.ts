import { api } from "./api.js";
import { ApiResponse } from "../types/index.js";

export interface DashboardSummary {
  totalProducts: number;
  totalCategories: number;
  totalSuppliers: number;
  totalStock: number;
  inventoryValue: number;
  stockInQty: number;
  stockOutQty: number;
  periodDays: number;
}

export interface ChartPoint {
  date: string;
  stockIn: number;
  stockOut: number;
}

export interface LowStockProduct {
  id: string;
  sku: string;
  name: string;
  categoryName: string;
  unit: string;
  currentStock: number;
  minStock: number;
  isOutOfStock: boolean;
}

export const dashboardService = {
  async getSummary(days = 30): Promise<DashboardSummary> {
    const res = await api.get<ApiResponse<DashboardSummary>>("/dashboard/summary", {
      params: { days }
    });
    return res.data.data;
  },

  async getTransactionChart(days = 30): Promise<ChartPoint[]> {
    const res = await api.get<ApiResponse<ChartPoint[]>>("/dashboard/transaction-chart", {
      params: { days }
    });
    return res.data.data;
  },

  async getLowStock(limit = 10): Promise<LowStockProduct[]> {
    const res = await api.get<ApiResponse<LowStockProduct[]>>("/dashboard/low-stock", {
      params: { limit }
    });
    return res.data.data;
  }
};

