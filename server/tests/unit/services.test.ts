import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthService } from "../../src/services/auth.service.js";
import { CategoryService } from "../../src/services/category.service.js";
import { SupplierService } from "../../src/services/supplier.service.js";
import { ProductService } from "../../src/services/product.service.js";
import { StockTransactionService } from "../../src/services/transaction.service.js";
import { DashboardService } from "../../src/services/dashboard.service.js";
import { UserService } from "../../src/services/user.service.js";
import { ReportService } from "../../src/services/report.service.js";
import { ApiError } from "../../src/utils/apiError.js";
import * as security from "../../src/utils/security.js";
import { prisma } from "../../src/config/prisma.js";

vi.mock("../../src/config/prisma.js", () => {
  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn()
    },
    refreshToken: {
      create: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn()
    },
    category: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    },
    supplier: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    },
    product: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    },
    stockTransaction: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn()
    },
    stockTransactionItem: {
      findMany: vi.fn(),
      create: vi.fn(),
      count: vi.fn()
    },
    $transaction: vi.fn((callback) => {
      if (typeof callback === "function") {
        return callback(mockPrisma);
      }
      return Promise.all(callback);
    })
  };
  return { prisma: mockPrisma };
});

describe("Server Services Unit Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("AuthService", () => {
    it("should login successfully with correct credentials and active user", async () => {
      const mockUser = {
        id: BigInt(1),
        name: "Admin User",
        email: "admin@ims.local",
        passwordHash: "$2b$10$hashedpassword",
        role: "ADMIN",
        isActive: true
      };
      (prisma.user.findUnique as any).mockResolvedValue(mockUser);
      vi.spyOn(security, "comparePassword").mockResolvedValue(true);
      (prisma.user.update as any).mockResolvedValue(mockUser);
      (prisma.refreshToken.create as any).mockResolvedValue({ id: BigInt(1) });

      const result = await AuthService.login("admin@ims.local", "Password123!");
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.user.email).toBe("admin@ims.local");
      expect(prisma.refreshToken.create).toHaveBeenCalled();
    });

    it("should throw INVALID_CREDENTIALS if user not found", async () => {
      (prisma.user.findUnique as any).mockResolvedValue(null);
      await expect(AuthService.login("unknown@ims.local", "Pass123")).rejects.toThrowError(
        ApiError
      );
    });

    it("should throw ACCOUNT_DEACTIVATED if user is not active", async () => {
      const mockUser = {
        id: BigInt(2),
        email: "deactivated@ims.local",
        passwordHash: "hash",
        isActive: false
      };
      (prisma.user.findUnique as any).mockResolvedValue(mockUser);
      vi.spyOn(security, "comparePassword").mockResolvedValue(true);

      await expect(AuthService.login("deactivated@ims.local", "Pass123")).rejects.toThrowError(
        ApiError
      );
    });

    it("should handle logout by deleting matching refresh token", async () => {
      (prisma.refreshToken.deleteMany as any).mockResolvedValue({ count: 1 });
      await AuthService.logout("raw-token-123");
      expect(prisma.refreshToken.deleteMany).toHaveBeenCalled();
    });
  });

  describe("CategoryService", () => {
    it("should return category list with metadata", async () => {
      (prisma.category.count as any).mockResolvedValue(1);
      (prisma.category.findMany as any).mockResolvedValue([
        {
          id: BigInt(1),
          name: "Elektronik",
          description: "Barang elektronik",
          _count: { products: 5 },
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]);

      const result = await CategoryService.list("Elektro", 1, 10, false);
      expect(result.categories.length).toBe(1);
      expect(result.categories[0].productCount).toBe(5);
      expect(result.meta?.total).toBe(1);
    });

    it("should prevent creating category with duplicate name (409)", async () => {
      (prisma.category.findFirst as any).mockResolvedValue({ id: BigInt(1), name: "ATK" });
      await expect(CategoryService.create({ name: "ATK" })).rejects.toThrowError(ApiError);
    });

    it("should prevent deleting category that has products (BR-014)", async () => {
      (prisma.category.findUnique as any).mockResolvedValue({
        id: BigInt(1),
        name: "Elektronik",
        _count: { products: 3 }
      });

      await expect(CategoryService.delete("1")).rejects.toThrowError(
        "Kategori tidak dapat dihapus karena masih digunakan oleh 3 produk"
      );
    });
  });

  describe("SupplierService", () => {
    it("should list suppliers and create new supplier", async () => {
      (prisma.supplier.findFirst as any).mockResolvedValue(null);
      (prisma.supplier.create as any).mockResolvedValue({
        id: BigInt(1),
        name: "PT Mitra Mandiri",
        isActive: true
      });

      const created = await SupplierService.create({ name: "PT Mitra Mandiri" });
      expect(created.name).toBe("PT Mitra Mandiri");
      expect(prisma.supplier.create).toHaveBeenCalled();
    });

    it("should reject creating duplicate supplier name", async () => {
      (prisma.supplier.findFirst as any).mockResolvedValue({ id: BigInt(1), name: "PT Ada" });
      await expect(SupplierService.create({ name: "PT Ada" })).rejects.toThrowError(ApiError);
    });
  });

  describe("ProductService", () => {
    it("should list products and format stock status correctly", async () => {
      (prisma.product.count as any).mockResolvedValue(2);
      (prisma.product.findMany as any).mockResolvedValue([
        {
          id: BigInt(1),
          sku: "PRD-001",
          name: "Item Habis",
          currentStock: 0,
          minStock: 5,
          purchasePrice: 1000,
          sellingPrice: 1500,
          category: { id: BigInt(1), name: "Umum" }
        },
        {
          id: BigInt(2),
          sku: "PRD-002",
          name: "Item Rendah",
          currentStock: 3,
          minStock: 5,
          purchasePrice: 2000,
          sellingPrice: 2500,
          category: { id: BigInt(1), name: "Umum" }
        }
      ]);

      const result = await ProductService.list({});
      expect(result.products[0].stockStatus).toBe("HABIS");
      expect(result.products[1].stockStatus).toBe("RENDAH");
    });

    it("should reject create product if SKU already exists (BR-001)", async () => {
      (prisma.product.findUnique as any).mockResolvedValue({ id: BigInt(1), sku: "SKU-DUP" });
      await expect(
        ProductService.create({
          sku: "SKU-DUP",
          name: "Item Duplikat",
          categoryId: "1",
          unit: "PCS"
        })
      ).rejects.toThrowError("SKU sudah digunakan oleh produk lain");
    });
  });

  describe("DashboardService", () => {
    it("should calculate summary totals accurately", async () => {
      (prisma.product.count as any).mockResolvedValue(10);
      (prisma.category.count as any).mockResolvedValue(3);
      (prisma.supplier.count as any).mockResolvedValue(5);
      (prisma.product.findMany as any).mockResolvedValue([
        { currentStock: 20, purchasePrice: 5000 },
        { currentStock: 10, purchasePrice: 10000 }
      ]);
      (prisma.stockTransactionItem.findMany as any).mockResolvedValue([
        { quantityChange: 30, transaction: { type: "IN" } },
        { quantityChange: -5, transaction: { type: "OUT" } }
      ]);

      const summary = await DashboardService.getSummary(30);
      expect(summary.totalProducts).toBe(10);
      expect(summary.totalCategories).toBe(3);
      expect(summary.totalSuppliers).toBe(5);
      expect(summary.totalStock).toBe(30);
      expect(summary.inventoryValue).toBe(200000); // 20*5000 + 10*10000
      expect(summary.stockInQty).toBe(30);
      expect(summary.stockOutQty).toBe(5);
    });
  });

  describe("UserService", () => {
    it("should list users with pagination", async () => {
      (prisma.user.count as any).mockResolvedValue(1);
      (prisma.user.findMany as any).mockResolvedValue([
        {
          id: BigInt(1),
          name: "Staff 1",
          email: "staff1@ims.local",
          role: "STAFF",
          isActive: true
        }
      ]);

      const result = await UserService.listUsers({});
      expect(result.users.length).toBe(1);
      expect(result.meta.total).toBe(1);
    });

    it("should reject creating user with existing email", async () => {
      (prisma.user.findUnique as any).mockResolvedValue({ id: BigInt(1) });
      await expect(
        UserService.createUser({
          name: "Existing",
          email: "exist@ims.local",
          password: "Password123",
          role: "STAFF"
        })
      ).rejects.toThrowError("Email sudah digunakan oleh pengguna lain");
    });
  });

  describe("ReportService CSV Sanitization (R-S7)", () => {
    it("should escape special CSV formula characters", async () => {
      const mockRes = {
        setHeader: vi.fn(),
        write: vi.fn(),
        end: vi.fn()
      } as any;

      (prisma.product.findMany as any).mockResolvedValue([
        {
          id: BigInt(1),
          sku: "=cmd|' /C calc'!A0",
          name: "+Dangerous Formula",
          category: { name: "@Mention" },
          unit: "-Minus",
          purchasePrice: 100,
          sellingPrice: 150,
          currentStock: 5,
          minStock: 2,
          isActive: true
        }
      ]);

      await ReportService.exportStockCsv(mockRes, {});
      expect(mockRes.write).toHaveBeenCalled();
      const output = mockRes.write.mock.calls.map((c: any) => c[0]).join("");
      expect(output).toContain("\"'=cmd");
      expect(output).toContain("\"'+Dangerous");
      expect(output).toContain("\"'@Mention");
      expect(output).toContain("\"'-Minus");
    });
  });
});
