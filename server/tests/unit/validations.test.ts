import { describe, it, expect } from "vitest";
import {
  loginSchema,
  changePasswordSchema,
  createUserSchema,
  updateUserSchema,
  updateUserStatusSchema,
  resetPasswordSchema
} from "../../src/validations/auth.validation.js";
import {
  createCategorySchema,
  updateCategorySchema
} from "../../src/validations/category.validation.js";
import {
  createProductSchema,
  updateProductSchema,
  updateProductStatusSchema
} from "../../src/validations/product.validation.js";
import {
  createSupplierSchema,
  updateSupplierSchema
} from "../../src/validations/supplier.validation.js";
import {
  stockInSchema,
  stockOutSchema,
  stockAdjustmentSchema,
  reversalSchema
} from "../../src/validations/transaction.validation.js";

describe("Validations Suite", () => {
  describe("Auth Validations", () => {
    it("should validate correct login payload and lowercase email", () => {
      const data = { email: "ADMIN@IMS.LOCAL ", password: "Password123" };
      const parsed = loginSchema.parse(data);
      expect(parsed.email).toBe("admin@ims.local");
      expect(parsed.password).toBe("Password123");
    });

    it("should reject invalid email or empty password", () => {
      expect(() => loginSchema.parse({ email: "invalid-email", password: "" })).toThrow();
    });

    it("should validate password complexity in changePasswordSchema", () => {
      expect(() =>
        changePasswordSchema.parse({ currentPassword: "Old", newPassword: "weak" })
      ).toThrow();

      const valid = changePasswordSchema.parse({
        currentPassword: "OldPassword1",
        newPassword: "NewValidPassword1"
      });
      expect(valid.newPassword).toBe("NewValidPassword1");
    });

    it("should validate createUserSchema with allowed roles", () => {
      const validData = {
        name: "Staff User",
        email: "staff@ims.local",
        password: "ValidPassword1",
        role: "STAFF"
      };
      expect(createUserSchema.parse(validData).role).toBe("STAFF");

      expect(() =>
        createUserSchema.parse({ ...validData, role: "SUPERMAN" })
      ).toThrow();
    });

    it("should validate updateUserStatusSchema and resetPasswordSchema", () => {
      expect(updateUserStatusSchema.parse({ isActive: false }).isActive).toBe(false);
      expect(() => updateUserStatusSchema.parse({})).toThrow();

      expect(resetPasswordSchema.parse({ newPassword: "Secur3Password" }).newPassword).toBe(
        "Secur3Password"
      );
    });
  });

  describe("Category Validations", () => {
    it("should validate createCategorySchema", () => {
      const parsed = createCategorySchema.parse({
        name: "  Elektronik  ",
        description: "Barang elektronik"
      });
      expect(parsed.name).toBe("Elektronik");
    });

    it("should reject category name shorter than 2 chars", () => {
      expect(() => createCategorySchema.parse({ name: "A" })).toThrow();
    });

    it("should validate updateCategorySchema optional fields", () => {
      expect(updateCategorySchema.parse({}).description).toBeUndefined();
    });
  });

  describe("Product Validations", () => {
    it("should uppercase SKU and parse valid product data", () => {
      const parsed = createProductSchema.parse({
        sku: "sku-item-01",
        name: "Barang Bagus",
        categoryId: 12,
        unit: "PCS",
        purchasePrice: "5000",
        sellingPrice: 10000,
        minStock: "5"
      });
      expect(parsed.sku).toBe("SKU-ITEM-01");
      expect(parsed.categoryId).toBe("12");
      expect(parsed.purchasePrice).toBe(5000);
      expect(parsed.sellingPrice).toBe(10000);
      expect(parsed.minStock).toBe(5);
    });

    it("should reject negative prices or invalid SKU characters", () => {
      expect(() =>
        createProductSchema.parse({
          sku: "INVALID SKU#@!",
          name: "Item",
          categoryId: "1",
          unit: "PCS",
          purchasePrice: -100
        })
      ).toThrow();
    });

    it("should validate updateProductStatusSchema", () => {
      expect(updateProductStatusSchema.parse({ isActive: true }).isActive).toBe(true);
      expect(() => updateProductStatusSchema.parse({ isActive: "yes" })).toThrow();
    });
  });

  describe("Supplier Validations", () => {
    it("should validate create and update supplier schema", () => {
      const valid = createSupplierSchema.parse({
        name: "PT Sumber Makmur",
        phone: "08123456789",
        email: "supplier@example.com",
        address: "Jakarta"
      });
      expect(valid.name).toBe("PT Sumber Makmur");

      const emptyEmail = createSupplierSchema.parse({
        name: "PT No Email",
        email: ""
      });
      expect(emptyEmail.email).toBe("");
    });

    it("should reject invalid supplier email", () => {
      expect(() =>
        createSupplierSchema.parse({
          name: "PT Maju",
          email: "not-an-email"
        })
      ).toThrow();
    });
  });

  describe("Transaction Validations", () => {
    it("should validate stockInSchema with unique product items", () => {
      const payload = {
        supplierId: 5,
        items: [
          { productId: 1, quantity: 10, unitCost: 5000 },
          { productId: 2, quantity: 20 }
        ]
      };
      const parsed = stockInSchema.parse(payload);
      expect(parsed.supplierId).toBe("5");
      expect(parsed.items.length).toBe(2);
      expect(parsed.items[0].productId).toBe("1");
    });

    it("should reject stockIn with duplicate products", () => {
      const payload = {
        supplierId: "1",
        items: [
          { productId: "10", quantity: 5 },
          { productId: "10", quantity: 15 }
        ]
      };
      expect(() => stockInSchema.parse(payload)).toThrow(
        "Satu dokumen tidak boleh memuat produk yang sama lebih dari satu kali"
      );
    });

    it("should reject stockIn with quantity <= 0", () => {
      const payload = {
        supplierId: "1",
        items: [{ productId: "1", quantity: 0 }]
      };
      expect(() => stockInSchema.parse(payload)).toThrow();
    });

    it("should validate stockOutSchema", () => {
      const valid = stockOutSchema.parse({
        destination: "Cabang Bandung",
        items: [{ productId: "1", quantity: 5 }]
      });
      expect(valid.destination).toBe("Cabang Bandung");
    });

    it("should validate stockAdjustmentSchema and reject quantityChange = 0", () => {
      const valid = stockAdjustmentSchema.parse({
        reason: "Stok Opname Akhir Bulan",
        items: [{ productId: "1", quantityChange: -3 }]
      });
      expect(valid.items[0].quantityChange).toBe(-3);

      expect(() =>
        stockAdjustmentSchema.parse({
          reason: "Koreksi",
          items: [{ productId: "1", quantityChange: 0 }]
        })
      ).toThrow();
    });

    it("should validate reversalSchema requiring min 10 chars", () => {
      expect(() => reversalSchema.parse({ reason: "Salah" })).toThrow();
      expect(
        reversalSchema.parse({ reason: "Salah memasukkan kuantitas faktur fisik" }).reason
      ).toBe("Salah memasukkan kuantitas faktur fisik");
    });
  });
});

