import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import app from "../src/app.js";

describe("Authentication & RBAC Suite", () => {
  it("harus berhasil login dengan kredensial Admin yang valid", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: "admin@ims.local",
        password: "Admin12345!"
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe("ADMIN");
  });

  it("harus menolak login dengan password salah (401)", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: "admin@ims.local",
        password: "PasswordSalah123!"
      });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("harus menolak akses ke endpoint terproteksi jika tidak menyertakan Bearer token (401)", async () => {
    const res = await request(app).get("/api/v1/auth/me");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("MISSING_TOKEN");
  });

  it("harus mengembalikan informasi pengguna yang sedang login saat token valid dikirim", async () => {
    // 1. Login dulu
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "admin@ims.local", password: "Admin12345!" });

    const token = loginRes.body.data.token;

    // 2. Akses /auth/me
    const meRes = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe("admin@ims.local");
  });

  it("harus menolak role STAFF mengakses fitur eksklusif Admin (/users) dengan 403 Forbidden", async () => {
    // Login sebagai STAFF
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "staff@ims.local", password: "Staff12345!" });

    const token = loginRes.body.data.token;

    // Akses endpoint manajemen pengguna
    const res = await request(app)
      .get("/api/v1/users")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("FORBIDDEN_ROLE");
  });

  it("harus menolak role MANAGER melakukan transaksi mutasi stok fisik dengan 403 Forbidden", async () => {
    // Login sebagai MANAGER
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "manager@ims.local", password: "Manager12345!" });

    const token = loginRes.body.data.token;

    // Coba eksekusi stock-in (hanya boleh ADMIN & STAFF)
    const res = await request(app)
      .post("/api/v1/stock-in")
      .set("Authorization", `Bearer ${token}`)
      .send({
        supplierId: "1",
        items: [{ productId: "1", quantity: 5, unitCost: 10000 }]
      });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe("FORBIDDEN_ROLE");
  });
});

