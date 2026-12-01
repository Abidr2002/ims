import { describe, it, expect, vi } from "vitest";
import { ApiError } from "../../src/utils/apiError.js";
import { ApiResponse } from "../../src/utils/apiResponse.js";
import {
  hashPassword,
  comparePassword,
  generateAccessToken,
  generateRefreshTokenString,
  hashRefreshToken,
  verifyAccessToken
} from "../../src/utils/security.js";
import { DocumentSequenceService } from "../../src/utils/documentSequence.js";
import "../../src/utils/bigintSerializer.js";

describe("Server Utils Suite", () => {
  describe("ApiError", () => {
    it("should instantiate with default status and code", () => {
      const err = new ApiError(500, "Something broke");
      expect(err.statusCode).toBe(500);
      expect(err.code).toBe("INTERNAL_SERVER_ERROR");
      expect(err.message).toBe("Something broke");
    });

    it("should create badRequest error with details", () => {
      const details = [{ field: "email", message: "Invalid email" }];
      const err = ApiError.badRequest("Validation failed", "INVALID_INPUT", details);
      expect(err.statusCode).toBe(400);
      expect(err.code).toBe("INVALID_INPUT");
      expect(err.details).toEqual(details);
    });

    it("should create unauthorized, forbidden, notFound, conflict, unprocessableEntity, internal", () => {
      expect(ApiError.unauthorized().statusCode).toBe(401);
      expect(ApiError.forbidden().statusCode).toBe(403);
      expect(ApiError.notFound().statusCode).toBe(404);
      expect(ApiError.conflict("Sudah ada").statusCode).toBe(409);
      expect(ApiError.unprocessableEntity("Stok kurang").statusCode).toBe(422);
      expect(ApiError.internal().statusCode).toBe(500);
    });
  });

  describe("ApiResponse", () => {
    it("should return formatted success response", () => {
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnThis()
      } as any;

      ApiResponse.success(res, { id: 1 }, 200, {
        page: 1,
        limit: 10,
        total: 1,
        totalPages: 1
      });

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: { id: 1 },
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 }
      });
    });

    it("should return created 201 response", () => {
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis()
      } as any;

      ApiResponse.created(res, { created: true });
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: { created: true }
      });
    });

    it("should return 204 noContent response", () => {
      const res = {
        status: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnThis()
      } as any;

      ApiResponse.noContent(res);
      expect(res.status).toHaveBeenCalledWith(204);
      expect(res.send).toHaveBeenCalled();
    });
  });

  describe("bigintSerializer", () => {
    it("should serialize BigInt to string in JSON.stringify", () => {
      const obj = { value: BigInt(9007199254740991) };
      const serialized = JSON.stringify(obj);
      expect(serialized).toBe('{"value":"9007199254740991"}');
    });
  });

  describe("security", () => {
    it("should hash and compare passwords correctly", async () => {
      const password = "StrongPassword123!";
      const hash = await hashPassword(password);
      expect(hash).not.toBe(password);
      expect(await comparePassword(password, hash)).toBe(true);
      expect(await comparePassword("WrongPassword", hash)).toBe(false);
    });

    it("should generate and verify JWT access token", () => {
      const payload = {
        userId: "user-123",
        email: "test@example.com",
        role: "ADMIN" as any
      };
      const token = generateAccessToken(payload);
      expect(token).toBeDefined();

      const decoded = verifyAccessToken(token);
      expect(decoded.userId).toBe(payload.userId);
      expect(decoded.email).toBe(payload.email);
      expect(decoded.role).toBe(payload.role);
    });

    it("should throw ApiError for invalid token", () => {
      expect(() => verifyAccessToken("invalid.token.here")).toThrowError(ApiError);
    });

    it("should generate random refresh token and hash it with sha256", () => {
      const token = generateRefreshTokenString();
      expect(token.length).toBe(80); // 40 bytes in hex = 80 chars
      const hashed = hashRefreshToken(token);
      expect(hashed.length).toBe(64); // sha256 hex = 64 chars
    });
  });

  describe("DocumentSequenceService", () => {
    it("should generate sequence number formatted as PREFIX-YYYYMMDD-XXXX", async () => {
      const mockTx = {
        documentSequence: {
          upsert: vi.fn().mockResolvedValue({
            lastNumber: 5
          })
        }
      } as any;

      const testDate = new Date(2026, 10, 3); // Nov 3, 2026
      const docNum = await DocumentSequenceService.generateDocNumber(
        mockTx,
        "IN",
        testDate
      );

      expect(docNum).toBe("IN-20261103-0005");
      expect(mockTx.documentSequence.upsert).toHaveBeenCalled();
    });

    it("should handle OUT, ADJUSTMENT, and REVERSAL prefixes", async () => {
      const mockTx = {
        documentSequence: {
          upsert: vi.fn().mockResolvedValue({
            lastNumber: 1
          })
        }
      } as any;

      const testDate = new Date(2026, 0, 15);
      const docOut = await DocumentSequenceService.generateDocNumber(mockTx, "OUT", testDate);
      expect(docOut).toBe("OUT-20260115-0001");

      const docAdj = await DocumentSequenceService.generateDocNumber(mockTx, "ADJUSTMENT", testDate);
      expect(docAdj).toBe("ADJ-20260115-0001");

      const docRev = await DocumentSequenceService.generateDocNumber(mockTx, "REVERSAL", testDate);
      expect(docRev).toBe("REV-20260115-0001");
    });
  });
});

