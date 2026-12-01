import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  History,
  AlertCircle
} from "lucide-react";
import { productService } from "../services/productService.js";
import { categoryService } from "../services/categoryService.js";
import { Product, Category } from "../types/index.js";
import { formatRupiah, formatNumber, formatDate } from "../utils/formatters.js";
import { Badge } from "../components/common/Badge.js";
import { Button } from "../components/common/Button.js";
import { Modal } from "../components/common/Modal.js";
import { TableSkeleton } from "../components/tables/TableSkeleton.js";
import { EmptyState } from "../components/tables/EmptyState.js";
import { Pagination } from "../components/tables/Pagination.js";
import { useAuth } from "../context/AuthContext.js";

export const Products: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Filter state dari URL params
  const search = searchParams.get("search") || "";
  const categoryId = searchParams.get("categoryId") || "";
  const stockStatus = (searchParams.get("stockStatus") as "all" | "low" | "out") || "all";
  const page = Number(searchParams.get("page")) || 1;

  // Modal State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [formData, setFormData] = useState({
    sku: "",
    name: "",
    description: "",
    categoryId: "",
    unit: "pcs",
    purchasePrice: 0,
    sellingPrice: 0,
    minStock: 5
  });

  const canManage = user?.role === "ADMIN" || user?.role === "STAFF";
  const canDelete = user?.role === "ADMIN";

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await productService.list({
        search,
        categoryId: categoryId || undefined,
        stockStatus: stockStatus !== "all" ? stockStatus : undefined,
        page,
        limit: 10
      });
      setProducts(res.products);
      setMeta(res.meta);
    } catch (err) {
      console.error("Gagal memuat produk:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await categoryService.list({ limit: "all" });
      setCategories(res.categories);
    } catch (err) {
      console.error("Gagal memuat kategori:", err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [search, categoryId, stockStatus, page]);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val && val !== "all") {
      next.set(key, val);
    } else {
      next.delete(key);
    }
    next.set("page", "1");
    setSearchParams(next);
  };

  const handleOpenCreate = () => {
    setFormMode("create");
    setFormData({
      sku: "",
      name: "",
      description: "",
      categoryId: categories[0]?.id || "",
      unit: "pcs",
      purchasePrice: 0,
      sellingPrice: 0,
      minStock: 5
    });
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setFormMode("edit");
    setSelectedProduct(p);
    setFormData({
      sku: p.sku,
      name: p.name,
      description: p.description || "",
      categoryId: p.category.id,
      unit: p.unit,
      purchasePrice: Number(p.purchasePrice),
      sellingPrice: Number(p.sellingPrice),
      minStock: p.minStock
    });
    setFormError(null);
    setIsFormModalOpen(true);
  };

  const handleOpenDetail = async (id: string) => {
    try {
      const detail = await productService.getById(id);
      setSelectedProduct(detail);
      setIsDetailModalOpen(true);
    } catch (err) {
      alert("Gagal mengambil detail produk");
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormLoading(true);

    try {
      if (formMode === "create") {
        await productService.create(formData);
      } else if (selectedProduct) {
        await productService.update(selectedProduct.id, formData);
      }
      setIsFormModalOpen(false);
      fetchProducts();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || "Gagal menyimpan produk.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Yakin ingin menghapus produk '${p.name}'? Jika produk sudah memiliki riwayat mutasi, sistem akan menonaktifkannya secara aman.`)) {
      return;
    }

    try {
      const res = await productService.delete(p.id);
      if (res.deactivated) {
        alert("Produk dinonaktifkan karena telah memiliki riwayat transaksi.");
      } else {
        alert("Produk berhasil dihapus secara permanen.");
      }
      fetchProducts();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || "Gagal menghapus produk.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Katalog Master Produk</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola identitas produk, satuan, penetapan harga, dan ambang batas stok minimum
          </p>
        </div>

        {canManage && (
          <Button onClick={handleOpenCreate}>
            <Plus className="w-4 h-4" />
            Tambah Produk
          </Button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-3 shadow-2xs">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari SKU atau nama produk..."
            value={search}
            onChange={(e) => updateParam("search", e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>

        {/* Filter Kategori */}
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={categoryId}
            onChange={(e) => updateParam("categoryId", e.target.value)}
            className="text-xs border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
          >
            <option value="">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Filter Status Stok */}
        <select
          value={stockStatus}
          onChange={(e) => updateParam("stockStatus", e.target.value)}
          className="text-xs border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
        >
          <option value="all">Semua Status Stok</option>
          <option value="low">Stok Rendah (&le; Min)</option>
          <option value="out">Stok Habis (0)</option>
        </select>
      </div>

      {/* Table Data */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">SKU / Nama Produk</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4 text-right">Harga Beli</th>
                <th className="py-3 px-4 text-right">Harga Jual</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Stok Terkini</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-center w-28 min-w-[110px] whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    <TableSkeleton rows={5} cols={7} />
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      title="Tidak ada produk ditemukan"
                      description="Coba ubah kata kunci pencarian atau sesuaikan filter kategori Anda."
                    />
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{p.sku}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{p.category.name}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-600 whitespace-nowrap">
                      {formatRupiah(p.purchasePrice)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {formatRupiah(p.sellingPrice)}
                    </td>
                    <td className="py-3 px-4 text-center tabular-nums whitespace-nowrap">
                      <span className="font-bold text-slate-900">{formatNumber(p.currentStock)}</span>{" "}
                      <span className="text-slate-400">{p.unit}</span>
                      <div className="text-[10px] text-slate-400">Min: {p.minStock}</div>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <Badge
                        variant={
                          p.stockStatus === "HABIS"
                            ? "danger"
                            : p.stockStatus === "RENDAH"
                            ? "warning"
                            : "success"
                        }
                      >
                        {p.stockStatus === "HABIS"
                          ? "Habis"
                          : p.stockStatus === "RENDAH"
                          ? "Rendah"
                          : "Aman"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(p.id)}
                          className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded transition-colors"
                          title="Lihat Detail & Mutasi"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canManage && (
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-amber-600 hover:bg-slate-100 rounded transition-colors"
                            title="Edit Data Produk"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(p)}
                            className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded transition-colors"
                            title="Hapus / Nonaktifkan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          total={meta.total}
          onPageChange={(p) => {
            const next = new URLSearchParams(searchParams);
            next.set("page", String(p));
            setSearchParams(next);
          }}
        />
      </div>

      {/* Modal Form Tambah/Edit Produk */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={formMode === "create" ? "Tambah Produk Baru" : "Edit Informasi Produk"}
        description={
          formMode === "create"
            ? "Stok awal produk selalu 0. Penambahan stok fisik dilakukan melalui menu Barang Masuk."
            : "Field stok fisik terkunci dan hanya dapat berubah melalui transaksi pergerakan stok resmi."
        }
      >
        {formError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Kode SKU</label>
              <input
                type="text"
                required
                disabled={formMode === "edit"}
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                placeholder="MISAL: ELK-MOU-001"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono uppercase bg-white disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Satuan Produk</label>
              <input
                type="text"
                required
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                placeholder="pcs, box, rim, kg"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Nama Produk</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: Mouse Wireless Ergonomis 2.4GHz"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Kategori</label>
            <select
              required
              value={formData.categoryId}
              onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="" disabled>Pilih Kategori Produk</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Harga Beli (Rp)</label>
              <input
                type="number"
                min="0"
                value={formData.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Harga Jual (Rp)</label>
              <input
                type="number"
                min="0"
                value={formData.sellingPrice}
                onChange={(e) => setFormData({ ...formData, sellingPrice: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Stok Minimum</label>
              <input
                type="number"
                min="0"
                value={formData.minStock}
                onChange={(e) => setFormData({ ...formData, minStock: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsFormModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={formLoading}>
              {formMode === "create" ? "Simpan Produk" : "Perbarui Data"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Detail & Mutasi Produk */}
      {selectedProduct && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title={`Detail: ${selectedProduct.name}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded border border-slate-200">
              <div><span className="text-slate-400">SKU:</span> <span className="font-mono font-bold text-slate-900">{selectedProduct.sku}</span></div>
              <div><span className="text-slate-400">Kategori:</span> <span className="font-medium text-slate-800">{selectedProduct.category?.name}</span></div>
              <div><span className="text-slate-400">Stok Saat Ini:</span> <span className="font-bold text-blue-600">{selectedProduct.currentStock} {selectedProduct.unit}</span></div>
              <div><span className="text-slate-400">Stok Minimum:</span> <span className="font-semibold text-slate-700">{selectedProduct.minStock} {selectedProduct.unit}</span></div>
              <div><span className="text-slate-400">Harga Beli:</span> <span className="font-medium text-slate-800">{formatRupiah(selectedProduct.purchasePrice)}</span></div>
              <div><span className="text-slate-400">Harga Jual:</span> <span className="font-medium text-slate-800">{formatRupiah(selectedProduct.sellingPrice)}</span></div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 mb-2">
                <History className="w-4 h-4 text-slate-500" />
                <span>10 Mutasi Stok Terakhir</span>
              </div>

              {!selectedProduct.recentMovements || selectedProduct.recentMovements.length === 0 ? (
                <p className="text-slate-400 italic py-2">Belum ada catatan mutasi pergerakan stok untuk produk ini.</p>
              ) : (
                <div className="border border-slate-200 rounded overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-100 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-2.5">Tanggal</th>
                        <th className="py-2 px-2.5">No. Dokumen</th>
                        <th className="py-2 px-2.5 text-center">Jenis</th>
                        <th className="py-2 px-2.5 text-right">Perubahan</th>
                        <th className="py-2 px-2.5 text-right">Stok Akhir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedProduct.recentMovements.map((m) => (
                        <tr key={m.id}>
                          <td className="py-1.5 px-2.5">{formatDate(m.transactionDate)}</td>
                          <td className="py-1.5 px-2.5 font-mono">{m.docNumber}</td>
                          <td className="py-1.5 px-2.5 text-center">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100">
                              {m.type}
                            </span>
                          </td>
                          <td className={`py-1.5 px-2.5 text-right font-semibold tabular-nums ${m.quantityChange > 0 ? "text-emerald-600" : "text-amber-600"}`}>
                            {m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}
                          </td>
                          <td className="py-1.5 px-2.5 text-right tabular-nums font-bold">
                            {m.stockAfter}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

