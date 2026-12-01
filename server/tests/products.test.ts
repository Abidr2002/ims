import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Product Business Rules Suite", () => {
  let adminToken: string;
  let sampleCategoryId: string;

  beforeAll(async () => {
    // Login Admin
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "admin@ims.local", password: "Admin12345!" });

    adminToken = loginRes.body.data.token;

    // Ambil kategori untuk referensi
    const catRes = await request(app)
      .get("/api/v1/categories")
      .set("Authorization", `Bearer ${adminToken}`);

    sampleCategoryId = catRes.body.data[0].id;
  });

  it("BR-010: Produk baru dibuat selalu dengan current_stock = 0", async () => {
    const testSku = `TEST-PROD-${Date.now()}`;

    const res = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        sku: testSku,
        name: "Produk Pengujian Stok Nol",
        categoryId: sampleCategoryId,
        unit: "pcs",
        purchasePrice: 15000,
        sellingPrice: 25000,
        minStock: 5
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.currentStock).toBe(0);
  });

  it("BR-001: Menolak pembuatan produk dengan SKU duplikat (409)", async () => {
    const duplicateSku = `DUP-${Date.now()}`;

    // Buat pertama kali
    await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        sku: duplicateSku,
        name: "Produk Asli",
        categoryId: sampleCategoryId,
        unit: "pcs"
      });

    // Coba buat kedua kali dengan SKU yang sama
    const duplicateRes = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        sku: duplicateSku.toLowerCase(), // Uji case-insensitivity
        name: "Produk Duplikat",
        categoryId: sampleCategoryId,
        unit: "pcs"
      });

    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body.error.code).toBe("SKU_EXISTS");
  });

  it("BR-026: Menolak produk dengan harga beli bernilai negatif (400)", async () => {
    const res = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        sku: `NEG-PRIC-${Date.now()}`,
        name: "Produk Harga Minus",
        categoryId: sampleCategoryId,
        unit: "pcs",
        purchasePrice: -5000
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

