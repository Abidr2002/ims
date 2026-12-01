import React from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Layers,
  Truck,
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  FileBarChart,
  Users,
  LogOut,
  Boxes
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.js";
import { Role } from "../../types/index.js";

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();

  const userRole = user?.role as Role;

  const navItems = [
    {
      group: "Operasional Utama",
      items: [
        { label: "Dashboard", path: "/", icon: LayoutDashboard, roles: ["ADMIN", "STAFF", "MANAGER"] },
        { label: "Daftar Produk", path: "/products", icon: Package, roles: ["ADMIN", "STAFF", "MANAGER"] },
        { label: "Kategori", path: "/categories", icon: Layers, roles: ["ADMIN", "STAFF", "MANAGER"] },
        { label: "Supplier", path: "/suppliers", icon: Truck, roles: ["ADMIN", "STAFF", "MANAGER"] }
      ]
    },
    {
      group: "Persediaan & Mutasi",
      items: [
        { label: "Barang Masuk", path: "/stock-in", icon: ArrowDownToLine, roles: ["ADMIN", "STAFF"] },
        { label: "Barang Keluar", path: "/stock-out", icon: ArrowUpFromLine, roles: ["ADMIN", "STAFF"] },
        { label: "Riwayat Transaksi", path: "/transactions", icon: History, roles: ["ADMIN", "STAFF", "MANAGER"] }
      ]
    },
    {
      group: "Laporan & Evaluasi",
      items: [
        { label: "Laporan Persediaan", path: "/reports", icon: FileBarChart, roles: ["ADMIN", "STAFF", "MANAGER"] }
      ]
    },
    {
      group: "Pengaturan Sistem",
      items: [
        { label: "Manajemen Pengguna", path: "/users", icon: Users, roles: ["ADMIN"] }
      ]
    }
  ];

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 z-30 h-screen">
      {/* Brand Header */}
      <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800">
        <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center text-white font-bold">
          <Boxes className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-white tracking-tight">IMS Pergudangan</h1>
          <p className="text-xs text-slate-400">Inventory System</p>
        </div>
      </div>

      {/* Navigasi Menu */}
      <div className="flex-1 py-5 px-3 space-y-6 overflow-y-auto">
        {navItems.map((grp, idx) => {
          const visibleItems = grp.items.filter((item) => item.roles.includes(userRole));
          if (visibleItems.length === 0) return null;

          return (
            <div key={idx}>
              <div className="px-3 mb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                {grp.group}
              </div>
              <nav className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === "/"}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                          isActive
                            ? "bg-blue-600 text-white"
                            : "text-slate-300 hover:bg-slate-800 hover:text-white"
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      {/* Footer Profile & Logout */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        <div className="flex items-center justify-between">
          <div className="truncate mr-2">
            <p className="text-xs font-medium text-white truncate">{user?.name}</p>
            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            <span className="inline-block mt-1 text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 uppercase font-semibold">
              {user?.role}
            </span>
          </div>
          <button
            onClick={() => logout()}
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
            title="Keluar dari sistem"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

