import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Stock Core Engine Suite (IN, OUT, LOCKING, REVERSAL)", () => {
  let adminToken: string;
  let testProductId: string;
  let sampleSupplierId: string;

  beforeAll(async () => {
    // 1. Login
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "admin@ims.local", password: "Admin12345!" });
    adminToken = loginRes.body.data.token;

    // 2. Ambil supplier & kategori
    const [supRes, catRes] = await Promise.all([
      request(app).get("/api/v1/suppliers").set("Authorization", `Bearer ${adminToken}`),
      request(app).get("/api/v1/categories").set("Authorization", `Bearer ${adminToken}`)
    ]);
    sampleSupplierId = supRes.body.data[0].id;
    const catId = catRes.body.data[0].id;

    // 3. Buat produk khusus untuk pengujian stok ini (stok awal 0)
    const prodRes = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        sku: `STK-TEST-${Date.now()}`,
        name: "Produk Khusus Test Mesin Stok",
        categoryId: catId,
        unit: "box",
        purchasePrice: 50000,
        sellingPrice: 75000,
        minStock: 5
      });
    testProductId = prodRes.body.data.id;
  });

  it("BR-003: Stock In harus menambah stok secara tepat dan menerbitkan nomor dokumen berurutan", async () => {
    const res = await request(app)
      .post("/api/v1/stock-in")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        supplierId: sampleSupplierId,
        notes: "Uji coba penerimaan barang masuk",
        items: [{ productId: testProductId, quantity: 30, unitCost: 50000 }]
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.docNumber).toMatch(/^IN-\d{8}-\d{4}$/);
    expect(res.body.data.items[0].stockBefore).toBe(0);
    expect(res.body.data.items[0].quantityChange).toBe(30);
    expect(res.body.data.items[0].stockAfter).toBe(30);

    // Cek saldo di produk
    const prodDetail = await request(app)
      .get(`/api/v1/products/${testProductId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(prodDetail.body.data.currentStock).toBe(30);
  });

  it("BR-004: Stock Out harus mengurangi stok produk secara tepat", async () => {
    const res = await request(app)
      .post("/api/v1/stock-out")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        destination: "Pesanan Pengujian QA",
        items: [{ productId: testProductId, quantity: 10 }]
      });

    expect(res.status).toBe(201);
    expect(res.body.data.docNumber).toMatch(/^OUT-\d{8}-\d{4}$/);
    expect(res.body.data.items[0].stockBefore).toBe(30);
    expect(res.body.data.items[0].quantityChange).toBe(-10);
    expect(res.body.data.items[0].stockAfter).toBe(20);

    // Cek saldo akhir produk
    const prodDetail = await request(app)
      .get(`/api/v1/products/${testProductId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(prodDetail.body.data.currentStock).toBe(20);
  });

  it("BR-002 & BR-004: Menolak Stock Out jika kuantitas melebihi stok tersedia (422)", async () => {
    // Saat ini stok tersisa 20, kita coba keluarkan 100
    const res = await request(app)
      .post("/api/v1/stock-out")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        destination: "Percobaan Over-Stock",
        items: [{ productId: testProductId, quantity: 100 }]
      });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("INSUFFICIENT_STOCK");

    // Pastikan stok fisik sama sekali tidak berkurang
    const prodDetail = await request(app)
      .get(`/api/v1/products/${testProductId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(prodDetail.body.data.currentStock).toBe(20);
  });

  it("BR-015: Reversal berhasil membalikkan mutasi dan mengembalikan saldo ke kondisi semula", async () => {
    // 1. Buat transaksi Stock Out 8 unit (saldo 20 -> 12)
    const outRes = await request(app)
      .post("/api/v1/stock-out")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        destination: "Pesanan yang akan dibatalkan",
        items: [{ productId: testProductId, quantity: 8 }]
      });

    const outDocId = outRes.body.data.id;

    // 2. Batalkan transaksi tersebut melalui Reversal
    const revRes = await request(app)
      .post(`/api/v1/transactions/${outDocId}/reverse`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        reason: "Pembatalan order resmi karena pembeli membatalkan pesanan"
      });

    expect(revRes.status).toBe(201);
    expect(revRes.body.data.reversal.docNumber).toMatch(/^REV-\d{8}-\d{4}$/);
    expect(revRes.body.data.reversal.items[0].quantityChange).toBe(8); // Kebalikan dari -8
    expect(revRes.body.data.reversal.items[0].stockAfter).toBe(20); // Saldo pulih ke 20

    // 3. Reversal ganda pada dokumen yang sama harus ditolak (422)
    const doubleRevRes = await request(app)
      .post(`/api/v1/transactions/${outDocId}/reverse`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        reason: "Percobaan pembatalan kedua kali yang tidak sah"
      });

    expect(doubleRevRes.status).toBe(422);
    expect(doubleRevRes.body.error.code).toBe("ALREADY_REVERSED");
  });
});

