import { api } from "./api.js";
import { User, ApiResponse, PaginationMeta } from "../types/index.js";

export const userService = {
  async list(params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    isActive?: boolean;
  }): Promise<{ users: User[]; meta: PaginationMeta }> {
    const res = await api.get<ApiResponse<User[]>>("/users", { params });
    return {
      users: res.data.data,
      meta: res.data.meta!
    };
  },

  async create(data: Partial<User> & { password: string }): Promise<User> {
    const res = await api.post<ApiResponse<User>>("/users", data);
    return res.data.data;
  },

  async update(id: string, data: Partial<User>): Promise<User> {
    const res = await api.put<ApiResponse<User>>(`/users/${id}`, data);
    return res.data.data;
  },

  async updateStatus(id: string, isActive: boolean): Promise<User> {
    const res = await api.patch<ApiResponse<User>>(`/users/${id}/status`, { isActive });
    return res.data.data;
  },

  async resetPassword(id: string, newPassword: string): Promise<void> {
    await api.patch(`/users/${id}/password`, { newPassword });
  }
};

