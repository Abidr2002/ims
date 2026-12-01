import React from "react";
import { useAuth } from "../../context/AuthContext.js";
import { Badge } from "../common/Badge.js";

export const Navbar: React.FC = () => {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <span className="text-xs font-medium text-slate-500">Gudang Utama:</span>
        <span className="text-xs font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
          Warehouse Alpha (Pusat)
        </span>
      </div>

      <div className="flex items-center gap-3">
        <Badge variant={user?.role === "ADMIN" ? "info" : user?.role === "MANAGER" ? "warning" : "neutral"}>
          Peran: {user?.role}
        </Badge>
        <span className="text-xs text-slate-600 font-medium">{user?.name}</span>
      </div>
    </header>
  );
};

