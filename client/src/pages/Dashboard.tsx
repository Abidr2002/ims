import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  Boxes,
  DollarSign,
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertTriangle,
  ArrowRight
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from "recharts";
import {
  dashboardService,
  DashboardSummary,
  ChartPoint,
  LowStockProduct
} from "../services/dashboardService.js";
import { formatRupiah, formatNumber } from "../utils/formatters.js";
import { Badge } from "../components/common/Badge.js";
import { TableSkeleton } from "../components/tables/TableSkeleton.js";

export const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartDays, setChartDays] = useState<number>(30);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [sumRes, chartRes, lowRes] = await Promise.all([
        dashboardService.getSummary(chartDays),
        dashboardService.getTransactionChart(chartDays),
        dashboardService.getLowStock(10)
      ]);
      setSummary(sumRes);
      setChartData(chartRes);
      setLowStock(lowRes);
    } catch (err) {
      console.error("Gagal memuat data dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [chartDays]);

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Dashboard Ringkasan Stok</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Pemantauan volume persediaan, pergerakan barang, dan peringatan stok kritis
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Produk */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Produk Aktif</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {loading ? "..." : formatNumber(summary?.totalProducts)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">{summary?.totalCategories} Kategori terdaftar</p>
          </div>
          <div className="w-10 h-10 rounded bg-blue-50 text-blue-600 flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
        </div>

        {/* Total Stok Fisik */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Stok Fisik</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {loading ? "..." : formatNumber(summary?.totalStock)} <span className="text-sm font-normal text-slate-500">unit</span>
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Seluruh varian produk</p>
          </div>
          <div className="w-10 h-10 rounded bg-slate-100 text-slate-700 flex items-center justify-center">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        {/* Valuasi Persediaan */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Nilai Persediaan</p>
            <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
              {loading ? "..." : formatRupiah(summary?.inventoryValue)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Berdasarkan harga beli saat ini</p>
          </div>
          <div className="w-10 h-10 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Mutasi Periode */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Mutasi ({chartDays} Hari)</p>
            <div className="flex items-center gap-3 mt-1.5">
              <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                <ArrowDownToLine className="w-3.5 h-3.5" /> +{formatNumber(summary?.stockInQty)}
              </span>
              <span className="text-xs font-semibold text-amber-700 flex items-center gap-1">
                <ArrowUpFromLine className="w-3.5 h-3.5" /> -{formatNumber(summary?.stockOutQty)}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Masuk vs Keluar</p>
          </div>
          <div className="w-10 h-10 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ArrowDownToLine className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Grid Grafik & Stok Kritis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri: Chart Transaksi (2 Cols) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Aktivitas Pergerakan Barang</h3>
              <p className="text-xs text-slate-500">Volume barang masuk vs barang keluar harian</p>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded border border-slate-200 text-xs">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setChartDays(d)}
                  className={`px-2.5 py-1 rounded font-medium transition-colors ${
                    chartDays === d
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {d} Hari
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Memuat grafik transaksi...
              </div>
            ) : chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Belum ada catatan transaksi pada periode ini
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickFormatter={(val) => val.split("-").slice(1).join("/")}
                  />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      borderColor: "#e2e8f0",
                      fontSize: "12px",
                      borderRadius: "6px"
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                  <Bar dataKey="stockIn" name="Barang Masuk" fill="#2563eb" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="stockOut" name="Barang Keluar" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Low Stock Alerts (1 Col) */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5 text-rose-700">
              <AlertTriangle className="w-4 h-4" />
              <h3 className="text-sm font-semibold text-slate-900">Perhatian Stok Kritis</h3>
            </div>
            <Link
              to="/products?stockStatus=low"
              className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-0.5"
            >
              Lihat Semua <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <TableSkeleton rows={4} cols={2} />
            ) : lowStock.length === 0 ? (
              <div className="h-48 flex flex-col items-center justify-center text-center p-4">
                <span className="text-2xl mb-1">🎉</span>
                <p className="text-xs font-medium text-slate-700">Kondisi Stok Aman</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Tidak ada produk yang berada di bawah stok minimum saat ini.
                </p>
              </div>
            ) : (
              lowStock.map((prod) => (
                <div key={prod.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="truncate mr-2">
                    <p className="text-xs font-medium text-slate-900 truncate">{prod.name}</p>
                    <p className="text-[11px] text-slate-400 font-mono">{prod.sku} • {prod.categoryName}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold tabular-nums text-rose-600">
                      {prod.currentStock} / {prod.minStock} {prod.unit}
                    </p>
                    <Badge variant={prod.isOutOfStock ? "danger" : "warning"} className="mt-0.5">
                      {prod.isOutOfStock ? "Habis" : "Rendah"}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

