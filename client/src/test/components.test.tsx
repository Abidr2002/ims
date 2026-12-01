import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { Badge } from "../components/common/Badge";
import { Button } from "../components/common/Button";
import { Modal } from "../components/common/Modal";
import { EmptyState } from "../components/tables/EmptyState";
import { Pagination } from "../components/tables/Pagination";
import { TableSkeleton } from "../components/tables/TableSkeleton";
import { Navbar } from "../components/layout/Navbar";
import { ProtectedRoute } from "../components/layout/ProtectedRoute";
import * as AuthContextModule from "../context/AuthContext";

describe("Client Components Suite", () => {
  describe("Badge Component", () => {
    it("renders children and default style", () => {
      render(<Badge>Test Badge</Badge>);
      expect(screen.getByText("Test Badge")).toBeInTheDocument();
    });

    it("renders variant classes properly", () => {
      const { container } = render(<Badge variant="danger">Danger</Badge>);
      expect(container.firstChild).toHaveClass("bg-rose-50");
    });
  });

  describe("Button Component", () => {
    it("renders button text and handles click", () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Click Me</Button>);
      const btn = screen.getByRole("button", { name: "Click Me" });
      fireEvent.click(btn);
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it("disables button when isLoading is true", () => {
      render(<Button isLoading>Loading</Button>);
      const btn = screen.getByRole("button");
      expect(btn).toBeDisabled();
      expect(btn).toHaveClass("cursor-not-allowed");
    });
  });

  describe("Modal Component", () => {
    it("renders modal when isOpen is true", () => {
      render(
        <Modal isOpen={true} onClose={vi.fn()} title="Test Modal" description="Modal Desc">
          <p>Modal Body</p>
        </Modal>
      );
      expect(screen.getByText("Test Modal")).toBeInTheDocument();
      expect(screen.getByText("Modal Desc")).toBeInTheDocument();
      expect(screen.getByText("Modal Body")).toBeInTheDocument();
    });

    it("does not render when isOpen is false", () => {
      render(
        <Modal isOpen={false} onClose={vi.fn()} title="Hidden Modal">
          <p>Hidden</p>
        </Modal>
      );
      expect(screen.queryByText("Hidden Modal")).not.toBeInTheDocument();
    });

    it("calls onClose when close button clicked", () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose} title="Closeable">
          <p>Content</p>
        </Modal>
      );
      const closeBtn = screen.getByLabelText("Tutup modal");
      fireEvent.click(closeBtn);
      expect(handleClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("EmptyState Component", () => {
    it("renders custom title and action button", () => {
      render(
        <EmptyState
          title="Tidak Ada Data"
          description="Coba filter lain"
          action={<button>Tambah</button>}
        />
      );
      expect(screen.getByText("Tidak Ada Data")).toBeInTheDocument();
      expect(screen.getByText("Coba filter lain")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Tambah" })).toBeInTheDocument();
    });
  });

  describe("Pagination Component", () => {
    it("renders pagination and triggers page change", () => {
      const onPageChange = vi.fn();
      render(
        <Pagination page={2} totalPages={5} total={50} onPageChange={onPageChange} />
      );
      expect(screen.getByText(/Halaman/i)).toBeInTheDocument();

      const prevBtn = screen.getByLabelText("Halaman sebelumnya");
      fireEvent.click(prevBtn);
      expect(onPageChange).toHaveBeenCalledWith(1);

      const nextBtn = screen.getByLabelText("Halaman berikutnya");
      fireEvent.click(nextBtn);
      expect(onPageChange).toHaveBeenCalledWith(3);
    });

    it("returns null if totalPages <= 1", () => {
      const { container } = render(
        <Pagination page={1} totalPages={1} total={5} onPageChange={vi.fn()} />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  describe("TableSkeleton Component", () => {
    it("renders specified rows and cols", () => {
      const { container } = render(<TableSkeleton rows={3} cols={4} />);
      const rows = container.querySelectorAll(".py-3\\.5");
      expect(rows.length).toBe(3);
    });
  });

  describe("Navbar Component", () => {
    it("renders user role and name from AuthContext", () => {
      vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
        user: { id: "1", name: "Budi Santoso", email: "budi@ims.local", role: "ADMIN" },
        loading: false,
        login: vi.fn(),
        logout: vi.fn(),
        setUser: vi.fn()
      });

      render(<Navbar />);
      expect(screen.getByText("Budi Santoso")).toBeInTheDocument();
      expect(screen.getByText("Peran: ADMIN")).toBeInTheDocument();
    });
  });

  describe("ProtectedRoute Component", () => {
    it("shows loader when loading is true", () => {
      vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
        user: null,
        loading: true,
        login: vi.fn(),
        logout: vi.fn(),
        setUser: vi.fn()
      });

      render(
        <MemoryRouter>
          <ProtectedRoute />
        </MemoryRouter>
      );
      expect(screen.getByText("Memeriksa sesi login...")).toBeInTheDocument();
    });

    it("shows Akses Ditolak if role is not allowed", () => {
      vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
        user: { id: "1", name: "Staff User", email: "staff@ims.local", role: "STAFF" },
        loading: false,
        login: vi.fn(),
        logout: vi.fn(),
        setUser: vi.fn()
      });

      render(
        <MemoryRouter>
          <Routes>
            <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
              <Route path="/" element={<div>Halaman Admin</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      );

      expect(screen.getByText("Akses Ditolak")).toBeInTheDocument();
      expect(screen.queryByText("Halaman Admin")).not.toBeInTheDocument();
    });
  });
});

