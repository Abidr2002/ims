import React, { useEffect, useState } from "react";
import { Plus, Edit, Trash2, Search, Layers, AlertCircle } from "lucide-react";
import { categoryService } from "../services/categoryService.js";
import { Category } from "../types/index.js";
import { Button } from "../components/common/Button.js";
import { Modal } from "../components/common/Modal.js";
import { TableSkeleton } from "../components/tables/TableSkeleton.js";
import { EmptyState } from "../components/tables/EmptyState.js";
import { useAuth } from "../context/AuthContext.js";

export const Categories: React.FC = () => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canManage = user?.role === "ADMIN" || user?.role === "STAFF";
  const canDelete = user?.role === "ADMIN";

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await categoryService.list({ search, limit: "all" });
      setCategories(res.categories);
    } catch (err) {
      console.error("Gagal memuat kategori:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCategories();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenCreate = () => {
    setModalMode("create");
    setName("");
    setDescription("");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: Category) => {
    setModalMode("edit");
    setSelectedCategory(c);
    setName(c.name);
    setDescription(c.description || "");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormLoading(true);

    try {
      if (modalMode === "create") {
        await categoryService.create({ name, description });
      } else if (selectedCategory) {
        await categoryService.update(selectedCategory.id, { name, description });
      }
      setIsModalOpen(false);
      fetchCategories();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || "Gagal menyimpan kategori.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (c: Category) => {
    if (!window.confirm(`Yakin ingin menghapus kategori '${c.name}'?`)) {
      return;
    }

    try {
      await categoryService.delete(c.id);
      fetchCategories();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || "Gagal menghapus kategori.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Kategori Produk</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pengelompokan klasifikasi barang untuk penataan katalog pergudangan
          </p>
        </div>

        {canManage && (
          <Button onClick={handleOpenCreate}>
            <Plus className="w-4 h-4" />
            Tambah Kategori
          </Button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-2xs">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama kategori..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Nama Kategori</th>
              <th className="py-3 px-4">Deskripsi</th>
              <th className="py-3 px-4 text-center">Jumlah Produk</th>
              <th className="py-3 px-4 text-center w-28 min-w-[100px] whitespace-nowrap">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {loading ? (
              <tr>
                <td colSpan={4} className="p-0">
                  <TableSkeleton rows={4} cols={4} />
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={4}>
                  <EmptyState
                    icon={<Layers className="w-6 h-6" />}
                    title="Belum ada kategori"
                    description="Tambahkan kategori pertama Anda untuk mengelompokkan produk."
                  />
                </td>
              </tr>
            ) : (
              categories.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/75 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">{c.name}</td>
                  <td className="py-3 px-4 text-slate-500 max-w-md truncate">{c.description || "-"}</td>
                  <td className="py-3 px-4 text-center tabular-nums font-semibold text-slate-700 whitespace-nowrap">
                    {c.productCount || 0} produk
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5">
                      {canManage && (
                        <button
                          onClick={() => handleOpenEdit(c)}
                          className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-amber-600 hover:bg-slate-100 rounded transition-colors"
                          title="Edit Kategori"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(c)}
                          className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-slate-100 rounded transition-colors"
                          title="Hapus Kategori"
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

      {/* Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === "create" ? "Tambah Kategori Baru" : "Edit Kategori"}
      >
        {formError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Nama Kategori</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Elektronik & Aksesoris"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Deskripsi (Opsional)</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Keterangan singkat tentang kelompok barang ini..."
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={formLoading}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

