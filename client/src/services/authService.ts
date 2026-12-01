import { api, setAccessToken } from "./api.js";
import { User, ApiResponse } from "../types/index.js";

export const authService = {
  async login(email: string, password: string):Promise<{ token: string; user: User }> {
    const res = await api.post<ApiResponse<{ token: string; user: User }>>("/auth/login", {
      email,
      password
    });
    setAccessToken(res.data.data.token);
    return res.data.data;
  },

  async refresh(): Promise<string> {
    const res = await api.post<ApiResponse<{ token: string }>>("/auth/refresh");
    setAccessToken(res.data.data.token);
    return res.data.data.token;
  },

  async me(): Promise<User> {
    const res = await api.get<ApiResponse<User>>("/auth/me");
    return res.data.data;
  },

  async logout(): Promise<void> {
    try {
      await api.post("/auth/logout");
    } finally {
      setAccessToken(null);
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api.patch("/auth/password", { currentPassword, newPassword });
    setAccessToken(null);
  }
};

