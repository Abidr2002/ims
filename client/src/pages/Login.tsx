import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.js";
import { Button } from "../components/common/Button.js";
import { Boxes, AlertCircle, Eye, EyeOff } from "lucide-react";

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email || !password) {
      setErrorMessage("Silakan masukkan email dan password");
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err: any) {
      const msg =
        err.response?.data?.error?.message ||
        "Gagal masuk ke sistem. Silakan periksa kembali email dan password Anda.";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = (role: "admin" | "staff" | "manager") => {
    if (role === "admin") {
      setEmail("admin@ims.local");
      setPassword("Admin12345!");
    } else if (role === "staff") {
      setEmail("staff@ims.local");
      setPassword("Staff12345!");
    } else if (role === "manager") {
      setEmail("manager@ims.local");
      setPassword("Manager12345!");
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-sm p-8">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-lg bg-blue-600 flex items-center justify-center text-white mb-3 shadow-xs">
            <Boxes className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Inventory Management System
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Masuk ke portal operasional pergudangan dan manajemen stok
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-md flex items-start gap-2.5 text-sm text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="email">
              Alamat Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@perusahaan.com"
              required
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" className="w-full mt-2" isLoading={loading}>
            Masuk ke Sistem
          </Button>
        </form>

        {/* Akun Demo Praktis untuk Pengujian Role (RBAC) */}
        <div className="mt-6 pt-5 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-600 text-center mb-2.5">
            Pilihan akun demo pengujian hak akses (RBAC)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemoAccount("admin")}
              className="text-xs px-2 py-2 bg-slate-50 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 border border-slate-200 rounded text-slate-700 font-medium transition-colors text-center"
            >
              1. Admin
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("staff")}
              className="text-xs px-2 py-2 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 border border-slate-200 rounded text-slate-700 font-medium transition-colors text-center"
            >
              2. Staff Gudang
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("manager")}
              className="text-xs px-2 py-2 bg-slate-50 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 border border-slate-200 rounded text-slate-700 font-medium transition-colors text-center"
            >
              3. Manager
            </button>
          </div>
          <p className="text-xs text-slate-600 text-center mt-2.5">
            Pilih salah satu akun di atas untuk menguji otorisasi antarmuka
          </p>
        </div>
      </div>
    </div>
  );
};

