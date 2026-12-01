import { describe, it, expect, vi, beforeEach } from "vitest";
import { api, setAccessToken, getAccessToken } from "../services/api";
import { authService } from "../services/authService";
import { categoryService } from "../services/categoryService";
import { productService } from "../services/productService";
import { supplierService } from "../services/supplierService";
import { stockService } from "../services/stockService";
import { dashboardService } from "../services/dashboardService";
import { userService } from "../services/userService";
import { reportService } from "../services/reportService";

describe("Client Services Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("API token storage", () => {
    it("should set and retrieve in-memory token", () => {
      setAccessToken("test-token-123");
      expect(getAccessToken()).toBe("test-token-123");
      setAccessToken(null);
      expect(getAccessToken()).toBeNull();
    });
  });

  describe("authService", () => {
    it("should login and store token", async () => {
      const mockUser = { id: "1", name: "User", email: "user@ims.local", role: "ADMIN" as const };
      vi.spyOn(api, "post").mockResolvedValueOnce({
        data: {
          success: true,
          data: { token: "new-token", user: mockUser }
        }
      });

      const res = await authService.login("user@ims.local", "password");
      expect(res.user.email).toBe("user@ims.local");
      expect(getAccessToken()).toBe("new-token");
    });

    it("should fetch current user via me()", async () => {
      const mockUser = { id: "1", name: "User", email: "user@ims.local", role: "ADMIN" as const };
      vi.spyOn(api, "get").mockResolvedValueOnce({
        data: { success: true, data: mockUser }
      });

      const user = await authService.me();
      expect(user.id).toBe("1");
    });

    it("should logout and clear token", async () => {
      setAccessToken("existing-token");
      vi.spyOn(api, "post").mockResolvedValueOnce({ data: {} });

      await authService.logout();
      expect(getAccessToken()).toBeNull();
    });
  });

  describe("categoryService", () => {
    it("should fetch categories list", async () => {
      vi.spyOn(api, "get").mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id: "1", name: "Kategori A" }]
        }
      });

      const res = await categoryService.list();
      expect(res.categories.length).toBe(1);
      expect(res.categories[0].name).toBe("Kategori A");
    });

    it("should create category", async () => {
      vi.spyOn(api, "post").mockResolvedValueOnce({
        data: {
          success: true,
          data: { id: "2", name: "Kategori B" }
        }
      });

      const res = await categoryService.create({ name: "Kategori B" });
      expect(res.name).toBe("Kategori B");
    });
  });

  describe("productService", () => {
    it("should list products with query params", async () => {
      vi.spyOn(api, "get").mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id: "1", sku: "PRD-01", name: "Barang A" }],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 }
        }
      });

      const res = await productService.list({ search: "Barang" });
      expect(res.products.length).toBe(1);
      expect(res.products[0].sku).toBe("PRD-01");
    });
  });

  describe("supplierService", () => {
    it("should list suppliers", async () => {
      vi.spyOn(api, "get").mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id: "1", name: "Supplier Utama" }]
        }
      });

      const res = await supplierService.list();
      expect(res.suppliers.length).toBe(1);
    });
  });

  describe("stockService", () => {
    it("should record stock in transaction", async () => {
      vi.spyOn(api, "post").mockResolvedValueOnce({
        data: {
          success: true,
          data: { transaction: { id: "1", docNumber: "IN-20261103-0001" } }
        }
      });

      const res = await stockService.createStockIn({
        supplierId: "1",
        transactionDate: "2026-11-03",
        items: [{ productId: "1", quantity: 10 }]
      });
      expect(res.transaction.docNumber).toBe("IN-20261103-0001");
    });
  });

  describe("dashboardService", () => {
    it("should fetch dashboard summary", async () => {
      vi.spyOn(api, "get").mockResolvedValueOnce({
        data: {
          success: true,
          data: { totalProducts: 10, totalStock: 50 }
        }
      });

      const res = await dashboardService.getSummary(30);
      expect(res.totalProducts).toBe(10);
    });
  });

  describe("userService", () => {
    it("should list users", async () => {
      vi.spyOn(api, "get").mockResolvedValueOnce({
        data: {
          success: true,
          data: [{ id: "1", name: "Admin User", role: "ADMIN" }],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 }
        }
      });

      const res = await userService.list();
      expect(res.users.length).toBe(1);
    });
  });

  describe("reportService", () => {
    it("should fetch stock report", async () => {
      vi.spyOn(api, "get").mockResolvedValueOnce({
        data: {
          success: true,
          data: [],
          meta: { page: 1, limit: 20, total: 0, totalPages: 0 }
        }
      });

      const res = await reportService.getStockReport({});
      expect(res.data).toEqual([]);
    });
  });
});
