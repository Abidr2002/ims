import React, { useEffect, useState } from "react";
import { Plus, Edit, Trash2, Search, Truck, Phone, Mail, MapPin, AlertCircle } from "lucide-react";
import { supplierService } from "../services/supplierService.js";
import { Supplier } from "../types/index.js";
import { Button } from "../components/common/Button.js";
import { Modal } from "../components/common/Modal.js";
import { Badge } from "../components/common/Badge.js";
import { TableSkeleton } from "../components/tables/TableSkeleton.js";
import { EmptyState } from "../components/tables/EmptyState.js";
import { useAuth } from "../context/AuthContext.js";

export const Suppliers: React.FC = () => {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: ""
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canManage = user?.role === "ADMIN" || user?.role === "STAFF";
  const canDelete = user?.role === "ADMIN";

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await supplierService.list({ search, limit: "all" });
      setSuppliers(res.suppliers);
    } catch (err) {
      console.error("Gagal memuat supplier:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSuppliers();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenCreate = () => {
    setModalMode("create");
    setFormData({ name: "", contactPerson: "", phone: "", email: "", address: "" });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (s: Supplier) => {
    setModalMode("edit");
    setSelectedSupplier(s);
    setFormData({
      name: s.name,
      contactPerson: s.contactPerson || "",
      phone: s.phone || "",
      email: s.email || "",
      address: s.address || ""
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormLoading(true);

    try {
      if (modalMode === "create") {
        await supplierService.create(formData);
      } else if (selectedSupplier) {
        await supplierService.update(selectedSupplier.id, formData);
      }
      setIsModalOpen(false);
      fetchSuppliers();
    } catch (err: any) {
      setFormError(err.response?.data?.error?.message || "Gagal menyimpan supplier.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (s: Supplier) => {
    if (!window.confirm(`Yakin ingin menghapus/menonaktifkan supplier '${s.name}'?`)) {
      return;
    }

    try {
      const res = await supplierService.delete(s.id);
      if (res.deactivated) {
        alert("Supplier dinonaktifkan karena telah terhubung dengan transaksi pergerakan stok.");
      } else {
        alert("Supplier berhasil dihapus.");
      }
      fetchSuppliers();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || "Gagal memproses supplier.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Daftar Pemasok (Supplier)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manajemen direktori kontak mitra pemasok barang masuk
          </p>
        </div>

        {canManage && (
          <Button onClick={handleOpenCreate}>
            <Plus className="w-4 h-4" />
            Tambah Supplier
          </Button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-2xs">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama supplier atau kontak..."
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
              <th className="py-3 px-4">Nama Perusahaan</th>
              <th className="py-3 px-4">Kontak Person</th>
              <th className="py-3 px-4">Telepon & Email</th>
              <th className="py-3 px-4">Alamat</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-center w-28 min-w-[100px] whitespace-nowrap">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-0">
                  <TableSkeleton rows={4} cols={6} />
                </td>
              </tr>
            ) : suppliers.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <EmptyState
                    icon={<Truck className="w-6 h-6" />}
                    title="Belum ada pemasok"
                    description="Daftarkan supplier baru untuk mencatat transaksi barang masuk."
                  />
                </td>
              </tr>
            ) : (
              suppliers.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/75 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900">{s.name}</td>
                  <td className="py-3 px-4 text-slate-700">{s.contactPerson || "-"}</td>
                  <td className="py-3 px-4 text-slate-600">
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>{s.phone || "-"}</span>
                    </div>
                    {s.email && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span>{s.email}</span>
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{s.address || "-"}</td>
                  <td className="py-3 px-4 text-center">
                    <Badge variant={s.isActive ? "success" : "neutral"}>
                      {s.isActive ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <div className="flex items-center justify-center gap-1.5">
                      {canManage && (
                        <button
                          onClick={() => handleOpenEdit(s)}
                          className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-amber-600 hover:bg-slate-100 rounded transition-colors"
                          title="Edit Supplier"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(s)}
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

      {/* Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={modalMode === "create" ? "Tambah Supplier Baru" : "Edit Supplier"}
      >
        {formError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Nama Supplier / Perusahaan</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="PT Sumber Logistik Nusantara"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Nama PIC / Kontak</label>
              <input
                type="text"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                placeholder="Budi Santoso"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Nomor Telepon</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="08123456789"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="kontak@perusahaan.com"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Alamat Kantor / Gudang</label>
            <textarea
              rows={2}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Jl. Raya Industri No. 10, Jakarta"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={formLoading}>
              Simpan Supplier
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

