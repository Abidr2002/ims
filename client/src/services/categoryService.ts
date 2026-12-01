import { api } from "./api.js";
import { Category, ApiResponse, PaginationMeta } from "../types/index.js";

export const categoryService = {
  async list(params?: { search?: string; page?: number; limit?: number | "all" }): Promise<{ categories: Category[]; meta?: PaginationMeta }> {
    const res = await api.get<ApiResponse<Category[]>>("/categories", { params });
    return {
      categories: res.data.data,
      meta: res.data.meta
    };
  },

  async getById(id: string): Promise<Category> {
    const res = await api.get<ApiResponse<Category>>(`/categories/${id}`);
    return res.data.data;
  },

  async create(data: { name: string; description?: string }): Promise<Category> {
    const res = await api.post<ApiResponse<Category>>("/categories", data);
    return res.data.data;
  },

  async update(id: string, data: { name?: string; description?: string }): Promise<Category> {
    const res = await api.put<ApiResponse<Category>>(`/categories/${id}`, data);
    return res.data.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/categories/${id}`);
  }
};

