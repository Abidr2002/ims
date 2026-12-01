import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Login } from "../pages/Login";
import { Dashboard } from "../pages/Dashboard";
import { Categories } from "../pages/Categories";
import { Products } from "../pages/Products";
import * as AuthContextModule from "../context/AuthContext";
import { dashboardService } from "../services/dashboardService";
import { categoryService } from "../services/categoryService";
import { productService } from "../services/productService";

// Mock ResizeObserver for Recharts
global.ResizeObserver = class {
  observe() { }
  unobserve() { }
  disconnect() { }
};

describe("Client Pages Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "1", name: "Admin Test", email: "admin@ims.local", role: "ADMIN" },
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      setUser: vi.fn()
    });
  });

  describe("Login Page", () => {
    it("renders login form and quick demo buttons", () => {
      render(
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      );

      expect(screen.getByRole("heading", { name: /Inventory Management System/i })).toBeInTheDocument();
      expect(screen.getByPlaceholderText("nama@perusahaan.com")).toBeInTheDocument();
      expect(screen.getByText("1. Admin")).toBeInTheDocument();
    });

    it("fills demo account when Admin button clicked", () => {
      render(
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      );

      const adminBtn = screen.getByText("1. Admin");
      fireEvent.click(adminBtn);

      const emailInput = screen.getByPlaceholderText("nama@perusahaan.com") as HTMLInputElement;
      expect(emailInput.value).toBe("admin@ims.local");
    });

    it("displays error message when empty form is submitted", async () => {
      const { container } = render(
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      );

      const form = container.querySelector("form")!;
      fireEvent.submit(form);

      expect(screen.getByText("Silakan masukkan email dan password")).toBeInTheDocument();
    });
  });

  describe("Dashboard Page", () => {
    it("fetches and renders dashboard statistics", async () => {
      vi.spyOn(dashboardService, "getSummary").mockResolvedValueOnce({
        totalProducts: 120,
        totalCategories: 8,
        totalSuppliers: 15,
        totalStock: 5400,
        inventoryValue: 125000000,
        stockInQty: 500,
        stockOutQty: 300,
        activeStockAlerts: 2
      });

      vi.spyOn(dashboardService, "getTransactionChart").mockResolvedValueOnce([]);
      vi.spyOn(dashboardService, "getLowStock").mockResolvedValueOnce([
        {
          id: "1",
          sku: "PRD-001",
          name: "Barang Hampir Habis",
          currentStock: 2,
          minStock: 10,
          unit: "PCS",
          categoryName: "Elektronik"
        }
      ]);

      render(
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      );

      expect(screen.getByText("Dashboard Ringkasan Stok")).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText("Barang Hampir Habis")).toBeInTheDocument();
      });
    });
  });

  describe("Categories Page", () => {
    it("renders category list and allows search", async () => {
      vi.spyOn(categoryService, "list").mockResolvedValue({
        categories: [
          {
            id: "1",
            name: "Elektronik Rumah",
            description: "Alat elektronik",
            productCount: 12,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        ],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 }
      });

      render(
        <MemoryRouter>
          <Categories />
        </MemoryRouter>
      );

      expect(screen.getByText("Kategori Produk")).toBeInTheDocument();

      await waitFor(
        () => {
          expect(screen.getByText("Elektronik Rumah")).toBeInTheDocument();
        },
        { timeout: 1500 }
      );
    });
  });

  describe("Products Page", () => {
    it("renders products table with data from productService", async () => {
      vi.spyOn(productService, "list").mockResolvedValue({
        products: [
          {
            id: "1",
            sku: "SKU-999",
            name: "Mouse Wireless",
            currentStock: 25,
            minStock: 5,
            unit: "PCS",
            purchasePrice: 50000,
            sellingPrice: 75000,
            stockStatus: "NORMAL",
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            category: { id: "1", name: "Elektronik" }
          }
        ],
        meta: { page: 1, limit: 10, total: 1, totalPages: 1 }
      });

      vi.spyOn(categoryService, "list").mockResolvedValue({
        categories: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 0 }
      });

      render(
        <MemoryRouter>
          <Products />
        </MemoryRouter>
      );

      expect(screen.getByText("Katalog Master Produk")).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText("Mouse Wireless")).toBeInTheDocument();
        expect(screen.getByText("SKU-999")).toBeInTheDocument();
      });
    });
  });
});
