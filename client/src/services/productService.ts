import { api } from "./api.js";
import { Product, ApiResponse, PaginationMeta } from "../types/index.js";

export interface ProductListParams {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  stockStatus?: "all" | "low" | "out";
  isActive?: boolean;
  sortBy?: "name" | "sku" | "currentStock" | "createdAt";
  order?: "asc" | "desc";
}

export const productService = {
  async list(params?: ProductListParams): Promise<{ products: Product[]; meta: PaginationMeta }> {
    const res = await api.get<ApiResponse<Product[]>>("/products", { params });
    return {
      products: res.data.data,
      meta: res.data.meta!
    };
  },

  async getById(id: string): Promise<Product> {
    const res = await api.get<ApiResponse<Product>>(`/products/${id}`);
    return res.data.data;
  },

  async create(data: {
    sku: string;
    name: string;
    description?: string;
    categoryId: string;
    unit: string;
    purchasePrice: number;
    sellingPrice: number;
    minStock: number;
  }): Promise<Product> {
    const res = await api.post<ApiResponse<Product>>("/products", data);
    return res.data.data;
  },

  async update(id: string, data: Partial<Product> & { categoryId?: string }): Promise<Product> {
    const res = await api.put<ApiResponse<Product>>(`/products/${id}`, data);
    return res.data.data;
  },

  async delete(id: string): Promise<{ deleted: boolean; deactivated: boolean }> {
    const res = await api.delete<ApiResponse<{ deleted: boolean; deactivated: boolean }>>(`/products/${id}`);
    return res.data.data;
  },

  async updateStatus(id: string, isActive: boolean): Promise<Product> {
    const res = await api.patch<ApiResponse<Product>>(`/products/${id}/status`, { isActive });
    return res.data.data;
  }
};

