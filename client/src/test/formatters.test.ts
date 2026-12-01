import { describe, it, expect } from "vitest";
import {
  formatRupiah,
  formatNumber,
  formatDate,
  formatDateTime
} from "../utils/formatters";

describe("Client Formatters Suite", () => {
  describe("formatRupiah", () => {
    it("should format valid number to Rupiah string", () => {
      const res = formatRupiah(50000);
      expect(res.replace(/\s/g, " ")).toMatch(/Rp\s?50\.000/);
    });

    it("should handle null, undefined, or NaN safely", () => {
      expect(formatRupiah(null)).toBe("Rp 0");
      expect(formatRupiah(undefined)).toBe("Rp 0");
      expect(formatRupiah("invalid")).toBe("Rp 0");
    });
  });

  describe("formatNumber", () => {
    it("should format numbers with Indonesian separator", () => {
      const res = formatNumber(1000000);
      expect(res).toBe("1.000.000");
    });

    it("should fallback to 0 for invalid values", () => {
      expect(formatNumber(null)).toBe("0");
      expect(formatNumber(undefined)).toBe("0");
      expect(formatNumber("abc")).toBe("0");
    });
  });

  describe("formatDate and formatDateTime", () => {
    it("should return '-' for null or invalid dates", () => {
      expect(formatDate(null)).toBe("-");
      expect(formatDate("invalid-date")).toBe("-");
      expect(formatDateTime(undefined)).toBe("-");
      expect(formatDateTime("not-a-date")).toBe("-");
    });

    it("should format valid dates", () => {
      const testDate = new Date("2026-11-03T12:00:00Z");
      expect(formatDate(testDate)).not.toBe("-");
      expect(formatDateTime(testDate)).not.toBe("-");
    });
  });
});

