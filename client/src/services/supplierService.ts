import { api } from "./api.js";
import { Supplier, ApiResponse, PaginationMeta } from "../types/index.js";

export const supplierService = {
  async list(params?: { search?: string; isActive?: boolean; page?: number; limit?: number | "all" }): Promise<{ suppliers: Supplier[]; meta?: PaginationMeta }> {
    const res = await api.get<ApiResponse<Supplier[]>>("/suppliers", { params });
    return {
      suppliers: res.data.data,
      meta: res.data.meta
    };
  },

  async getById(id: string): Promise<Supplier> {
    const res = await api.get<ApiResponse<Supplier>>(`/suppliers/${id}`);
    return res.data.data;
  },

  async create(data: Partial<Supplier>): Promise<Supplier> {
    const res = await api.post<ApiResponse<Supplier>>("/suppliers", data);
    return res.data.data;
  },

  async update(id: string, data: Partial<Supplier>): Promise<Supplier> {
    const res = await api.put<ApiResponse<Supplier>>(`/suppliers/${id}`, data);
    return res.data.data;
  },

  async delete(id: string): Promise<{ deleted: boolean; deactivated: boolean }> {
    const res = await api.delete<ApiResponse<{ deleted: boolean; deactivated: boolean }>>(`/suppliers/${id}`);
    return res.data.data;
  }
};

