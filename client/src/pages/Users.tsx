import React, { useEffect, useState } from "react";
import { Plus, Users as UsersIcon, KeyRound, AlertCircle, Shield } from "lucide-react";
import { userService } from "../services/userService.js";
import { User, Role } from "../types/index.js";
import { formatDateTime } from "../utils/formatters.js";
import { Button } from "../components/common/Button.js";
import { Badge } from "../components/common/Badge.js";
import { Modal } from "../components/common/Modal.js";
import { TableSkeleton } from "../components/tables/TableSkeleton.js";
import { EmptyState } from "../components/tables/EmptyState.js";
import { useAuth } from "../context/AuthContext.js";

export const Users: React.FC = () => {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Create
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<Role>("STAFF");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Modal Reset Password
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await userService.list({ limit: 50 });
      setUsers(res.users);
    } catch (err) {
      console.error("Gagal memuat pengguna:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateError(null);

    try {
      await userService.create({
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole
      });
      setCreateModalOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      fetchUsers();
    } catch (err: any) {
      setCreateError(err.response?.data?.error?.message || "Gagal membuat pengguna baru.");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleToggleStatus = async (targetUser: User) => {
    if (targetUser.id === currentUser?.id) {
      alert("Anda tidak dapat menonaktifkan akun Anda sendiri.");
      return;
    }

    const nextStatus = !targetUser.isActive;
    const confirmMsg = nextStatus
      ? `Aktifkan kembali akun '${targetUser.name}'?`
      : `Nonaktifkan akun '${targetUser.name}'? Pengguna tidak akan dapat masuk ke sistem.`;

    if (!window.confirm(confirmMsg)) return;

    try {
      await userService.updateStatus(targetUser.id, nextStatus);
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || "Gagal mengubah status akun.");
    }
  };

  const handleOpenReset = (u: User) => {
    setSelectedUser(u);
    setResetPasswordVal("");
    setResetError(null);
    setResetModalOpen(true);
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    setResetLoading(true);
    setResetError(null);

    try {
      await userService.resetPassword(selectedUser.id, resetPasswordVal);
      alert(`Password untuk ${selectedUser.name} berhasil direset.`);
      setResetModalOpen(false);
    } catch (err: any) {
      setResetError(err.response?.data?.error?.message || "Gagal mereset password.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Manajemen Akses Pengguna</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola kredensial staf, penugasan peran (Role-Based Access Control), dan status akun
          </p>
        </div>

        <Button onClick={() => {
          setCreateError(null);
          setCreateModalOpen(true);
        }}>
          <Plus className="w-4 h-4" />
          Tambah Pengguna Baru
        </Button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Nama & Email</th>
                <th className="py-3 px-4 whitespace-nowrap">Peran (Role)</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Status Akun</th>
                <th className="py-3 px-4 whitespace-nowrap">Login Terakhir</th>
                <th className="py-3 px-4 text-center w-44 min-w-[170px] whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-0">
                    <TableSkeleton rows={4} cols={5} />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState icon={<UsersIcon className="w-6 h-6" />} title="Belum ada pengguna" />
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-slate-900 block">{u.name}</span>
                      <span className="text-[11px] text-slate-500">{u.email}</span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <Badge variant={u.role === "ADMIN" ? "info" : u.role === "MANAGER" ? "warning" : "neutral"}>
                        {u.role}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <Badge variant={u.isActive ? "success" : "danger"}>
                        {u.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums whitespace-nowrap">{formatDateTime(u.lastLoginAt)}</td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenReset(u)}
                          className="px-2 py-1 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded border border-slate-200 transition-colors flex items-center gap-1.5 text-xs font-medium"
                          title="Reset Password Akun"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                          <span>Reset</span>
                        </button>

                        {u.id !== currentUser?.id ? (
                          <button
                            onClick={() => handleToggleStatus(u)}
                            className={`text-xs px-2.5 py-1 rounded border font-medium transition-colors ${
                              u.isActive
                                ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                            title={u.isActive ? "Nonaktifkan akun pengguna" : "Aktifkan akun pengguna"}
                          >
                            {u.isActive ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic px-2 py-1 select-none">
                            (Akun Anda)
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Buat Pengguna */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Buat Akun Pengguna Baru"
        description="Password awal harus minimal 8 karakter dan mengandung kombinasi huruf serta angka."
      >
        {createError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{createError}</span>
          </div>
        )}

        <form onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Nama Lengkap</label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Sari Wahyuni"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Alamat Email Login</label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="sari@perusahaan.com"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Password Awal</label>
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter (huruf + angka)"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Peran Akses (Role)</label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as Role)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="STAFF">Staff Gudang (Pencatatan Produk & Transaksi)</option>
              <option value="MANAGER">Manager (Pemantauan Dashboard & Laporan)</option>
              <option value="ADMIN">Administrator (Seluruh Akses Sistem & User)</option>
            </select>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={createLoading}>
              Simpan Pengguna
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Reset Password */}
      <Modal
        isOpen={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title={`Reset Password: ${selectedUser?.name}`}
      >
        {resetError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{resetError}</span>
          </div>
        )}

        <form onSubmit={handleResetSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Password Baru</label>
            <input
              type="password"
              required
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              placeholder="Minimal 8 karakter huruf + angka"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setResetModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={resetLoading}>
              Terapkan Password Baru
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

