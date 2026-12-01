import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthController } from "../../src/controllers/auth.controller.js";
import { CategoryController } from "../../src/controllers/category.controller.js";
import { ProductController } from "../../src/controllers/product.controller.js";
import { SupplierController } from "../../src/controllers/supplier.controller.js";
import { DashboardController } from "../../src/controllers/dashboard.controller.js";
import { UserController } from "../../src/controllers/user.controller.js";
import { ReportController } from "../../src/controllers/report.controller.js";
import { StockTransactionController } from "../../src/controllers/transaction.controller.js";
import { AuthService } from "../../src/services/auth.service.js";
import { CategoryService } from "../../src/services/category.service.js";
import { ProductService } from "../../src/services/product.service.js";
import { SupplierService } from "../../src/services/supplier.service.js";
import { DashboardService } from "../../src/services/dashboard.service.js";
import { UserService } from "../../src/services/user.service.js";
import { ReportService } from "../../src/services/report.service.js";
import { StockTransactionService } from "../../src/services/transaction.service.js";

describe("Controllers Suite", () => {
  let mockRes: any;
  let mockNext: any;

  beforeEach(() => {
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      cookie: vi.fn().mockReturnThis(),
      clearCookie: vi.fn().mockReturnThis()
    };
    mockNext = vi.fn();
    vi.clearAllMocks();
  });

  describe("AuthController", () => {
    it("should login and set cookie", async () => {
      const mockReq = {
        body: { email: "admin@ims.local", password: "Password123" }
      } as any;

      vi.spyOn(AuthService, "login").mockResolvedValue({
        accessToken: "access-token-123",
        refreshToken: "refresh-token-123",
        user: { id: "1", name: "Admin", email: "admin@ims.local", role: "ADMIN" as any }
      });

      await AuthController.login(mockReq, mockRes, mockNext);
      expect(mockRes.cookie).toHaveBeenCalledWith("refreshToken", "refresh-token-123", expect.any(Object));
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({ token: "access-token-123" })
        })
      );
    });

    it("should handle error in login", async () => {
      const mockReq = { body: {} } as any;
      const error = new Error("Login failed");
      vi.spyOn(AuthService, "login").mockRejectedValue(error);

      await AuthController.login(mockReq, mockRes, mockNext);
      expect(mockNext).toHaveBeenCalledWith(error);
    });

    it("should logout and clear cookie", async () => {
      const mockReq = { cookies: { refreshToken: "ref-123" } } as any;
      vi.spyOn(AuthService, "logout").mockResolvedValue(undefined);

      await AuthController.logout(mockReq, mockRes, mockNext);
      expect(mockRes.clearCookie).toHaveBeenCalledWith("refreshToken", expect.any(Object));
      expect(mockRes.status).toHaveBeenCalledWith(204);
    });
  });

  describe("CategoryController", () => {
    it("should list categories with ApiResponse.success", async () => {
      const mockReq = { query: {} } as any;
      vi.spyOn(CategoryService, "list").mockResolvedValue({
        categories: [{ id: BigInt(1), name: "Kategori 1" } as any],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 }
      });

      await CategoryController.list(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: [{ id: BigInt(1), name: "Kategori 1" }]
        })
      );
    });

    it("should create category with ApiResponse.created", async () => {
      const mockReq = { body: { name: "Buku" } } as any;
      vi.spyOn(CategoryService, "create").mockResolvedValue({ id: BigInt(2), name: "Buku" } as any);

      await CategoryController.create(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(201);
    });
  });

  describe("ProductController", () => {
    it("should get product list", async () => {
      const mockReq = { query: { page: "1", limit: "10" } } as any;
      vi.spyOn(ProductService, "list").mockResolvedValue({
        products: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 }
      });

      await ProductController.list(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });

  describe("DashboardController", () => {
    it("should get summary", async () => {
      const mockReq = { query: { days: "7" } } as any;
      vi.spyOn(DashboardService, "getSummary").mockResolvedValue({
        totalProducts: 10,
        totalCategories: 2,
        totalSuppliers: 3,
        totalStock: 50,
        inventoryValue: 1000000,
        stockInQty: 100,
        stockOutQty: 50,
        activeStockAlerts: 1
      });

      await DashboardController.summary(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });

  describe("UserController", () => {
    it("should list users", async () => {
      const mockReq = { query: {} } as any;
      vi.spyOn(UserService, "listUsers").mockResolvedValue({
        users: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 }
      });

      await UserController.list(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });

  describe("SupplierController", () => {
    it("should list suppliers", async () => {
      const mockReq = { query: {} } as any;
      vi.spyOn(SupplierService, "list").mockResolvedValue({
        suppliers: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 }
      });

      await SupplierController.list(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });

  describe("StockTransactionController", () => {
    it("should create stock in transaction", async () => {
      const mockReq = {
        user: { userId: "1" },
        body: { supplierId: "1", transactionDate: new Date(), items: [] }
      } as any;

      vi.spyOn(StockTransactionService, "createStockIn").mockResolvedValue({
        transaction: { id: BigInt(1), docNumber: "IN-20261103-0001" } as any,
        items: []
      });

      await StockTransactionController.createStockIn(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(201);
    });
  });

  describe("ReportController", () => {
    it("should get stock report data", async () => {
      const mockReq = { query: {} } as any;
      vi.spyOn(ReportService, "getStockReport").mockResolvedValue({
        data: [],
        summary: { totalItems: 0, totalStock: 0, totalValuation: 0 },
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 }
      });

      await ReportController.stockReport(mockReq, mockRes, mockNext);
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });
  });
});
