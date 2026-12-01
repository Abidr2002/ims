import { describe, it, expect, vi, beforeEach } from "vitest";
import { z } from "zod";
import { authenticate, authorize } from "../../src/middlewares/auth.js";
import { errorHandler } from "../../src/middlewares/errorHandler.js";
import { validate, validateQuery } from "../../src/middlewares/validate.js";
import { ApiError } from "../../src/utils/apiError.js";
import * as security from "../../src/utils/security.js";
import { prisma } from "../../src/config/prisma.js";

vi.mock("../../src/config/prisma.js", () => ({
  prisma: {
    user: {
      findUnique: vi.fn()
    }
  }
}));

describe("Middlewares Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("authenticate middleware", () => {
    it("should throw MISSING_TOKEN if no authorization header", async () => {
      const req = { headers: {} } as any;
      const res = {} as any;
      const next = vi.fn();

      await authenticate(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next.mock.calls[0][0].code).toBe("MISSING_TOKEN");
    });

    it("should throw USER_NOT_FOUND if user does not exist in DB", async () => {
      vi.spyOn(security, "verifyAccessToken").mockReturnValue({
        userId: "99",
        email: "unknown@example.com",
        role: "ADMIN"
      });
      (prisma.user.findUnique as any).mockResolvedValue(null);

      const req = { headers: { authorization: "Bearer valid-token" } } as any;
      const res = {} as any;
      const next = vi.fn();

      await authenticate(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next.mock.calls[0][0].code).toBe("USER_NOT_FOUND");
    });

    it("should throw ACCOUNT_DEACTIVATED if user isActive is false", async () => {
      vi.spyOn(security, "verifyAccessToken").mockReturnValue({
        userId: "1",
        email: "inactive@example.com",
        role: "STAFF"
      });
      (prisma.user.findUnique as any).mockResolvedValue({
        id: BigInt(1),
        email: "inactive@example.com",
        role: "STAFF",
        isActive: false
      });

      const req = { headers: { authorization: "Bearer valid-token" } } as any;
      const res = {} as any;
      const next = vi.fn();

      await authenticate(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next.mock.calls[0][0].code).toBe("ACCOUNT_DEACTIVATED");
    });

    it("should set req.user and call next() on valid token and active user", async () => {
      vi.spyOn(security, "verifyAccessToken").mockReturnValue({
        userId: "1",
        email: "admin@example.com",
        role: "ADMIN"
      });
      (prisma.user.findUnique as any).mockResolvedValue({
        id: BigInt(1),
        email: "admin@example.com",
        role: "ADMIN",
        isActive: true
      });

      const req = { headers: { authorization: "Bearer valid-token" } } as any;
      const res = {} as any;
      const next = vi.fn();

      await authenticate(req, res, next);
      expect(next).toHaveBeenCalledWith();
      expect(req.user).toEqual({
        userId: "1",
        email: "admin@example.com",
        role: "ADMIN"
      });
    });
  });

  describe("authorize middleware", () => {
    it("should reject if req.user is missing", () => {
      const middleware = authorize("ADMIN");
      const req = {} as any;
      const res = {} as any;
      const next = vi.fn();

      middleware(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
    });

    it("should reject if user role is not allowed", () => {
      const middleware = authorize("ADMIN");
      const req = { user: { role: "STAFF" } } as any;
      const res = {} as any;
      const next = vi.fn();

      middleware(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(ApiError));
      expect(next.mock.calls[0][0].code).toBe("FORBIDDEN_ROLE");
    });

    it("should call next() if user role is allowed", () => {
      const middleware = authorize("ADMIN", "MANAGER");
      const req = { user: { role: "ADMIN" } } as any;
      const res = {} as any;
      const next = vi.fn();

      middleware(req, res, next);
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe("validate & validateQuery middleware", () => {
    const dummySchema = z.object({
      name: z.string().min(2)
    });

    it("should parse valid body and call next", async () => {
      const req = { body: { name: "Antigravity" } } as any;
      const res = {} as any;
      const next = vi.fn();

      await validate(dummySchema)(req, res, next);
      expect(next).toHaveBeenCalledWith();
      expect(req.body.name).toBe("Antigravity");
    });

    it("should pass error to next for invalid body", async () => {
      const req = { body: { name: "A" } } as any;
      const res = {} as any;
      const next = vi.fn();

      await validate(dummySchema)(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.any(z.ZodError));
    });

    it("should parse valid query and call next", async () => {
      const req = { query: { name: "Search" } } as any;
      const res = {} as any;
      const next = vi.fn();

      await validateQuery(dummySchema)(req, res, next);
      expect(next).toHaveBeenCalledWith();
    });
  });

  describe("errorHandler middleware", () => {
    it("should format ApiError correctly", () => {
      const err = ApiError.notFound("Barang tidak ada", "NOT_FOUND");
      const req = {} as any;
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis()
      } as any;
      const next = vi.fn();

      errorHandler(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Barang tidak ada"
        }
      });
    });

    it("should format ZodError with 400 status and details", () => {
      const schema = z.object({ email: z.string().email() });
      try {
        schema.parse({ email: "notanemail" });
      } catch (err: any) {
        const req = {} as any;
        const res = {
          status: vi.fn().mockReturnThis(),
          json: vi.fn().mockReturnThis()
        } as any;
        const next = vi.fn();

        errorHandler(err, req, res, next);
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(
          expect.objectContaining({
            success: false,
            error: expect.objectContaining({
              code: "VALIDATION_ERROR"
            })
          })
        );
      }
    });

    it("should format unknown generic Error as 500 INTERNAL_SERVER_ERROR", () => {
      const err = new Error("Unexpected crash");
      const req = {} as any;
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis()
      } as any;
      const next = vi.fn();

      errorHandler(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Terjadi kesalahan internal pada server"
        }
      });
    });
  });
});

