import React, { useEffect, useState } from "react";
import {
  FileBarChart,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
  Layers
} from "lucide-react";
import { reportService } from "../services/reportService.js";
import { categoryService } from "../services/categoryService.js";
import { Category } from "../types/index.js";
import { formatRupiah, formatNumber, formatDate } from "../utils/formatters.js";
import { Button } from "../components/common/Button.js";
import { Badge } from "../components/common/Badge.js";
import { TableSkeleton } from "../components/tables/TableSkeleton.js";
import { EmptyState } from "../components/tables/EmptyState.js";
import { Pagination } from "../components/tables/Pagination.js";

export const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"stock" | "transactions">("stock");

  // Stock Report State
  const [stockData, setStockData] = useState<any[]>([]);
  const [stockSummary, setStockSummary] = useState<any>({});
  const [stockLoading, setStockLoading] = useState(true);
  const [stockPage, setStockPage] = useState(1);
  const [stockCategory, setStockCategory] = useState("");
  const [stockStatus, setStockStatus] = useState("all");

  // Transaction Report State
  const [txData, setTxData] = useState<any[]>([]);
  const [txSummary, setTxSummary] = useState<any>({});
  const [txLoading, setTxLoading] = useState(true);
  const [txPage, setTxPage] = useState(1);
  const [txType, setTxType] = useState("");
  const [txDateFrom, setTxDateFrom] = useState("");
  const [txDateTo, setTxDateTo] = useState("");

  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    categoryService.list({ limit: "all" }).then((res) => setCategories(res.categories));
  }, []);

  const fetchStockReport = async () => {
    setStockLoading(true);
    try {
      const res = await reportService.getStockReport({
        categoryId: stockCategory || undefined,
        stockStatus: stockStatus !== "all" ? stockStatus : undefined,
        page: stockPage,
        limit: 15
      });
      setStockData(res.data);
      setStockSummary(res.summary);
    } catch (err) {
      console.error("Gagal mengambil laporan stok:", err);
    } finally {
      setStockLoading(false);
    }
  };

  const fetchTxReport = async () => {
    setTxLoading(true);
    try {
      const res = await reportService.getTransactionReport({
        type: txType || undefined,
        dateFrom: txDateFrom || undefined,
        dateTo: txDateTo || undefined,
        page: txPage,
        limit: 15
      });
      setTxData(res.data);
      setTxSummary(res.summary);
    } catch (err) {
      console.error("Gagal mengambil laporan mutasi:", err);
    } finally {
      setTxLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "stock") {
      fetchStockReport();
    } else {
      fetchTxReport();
    }
  }, [activeTab, stockPage, stockCategory, stockStatus, txPage, txType, txDateFrom, txDateTo]);

  const handleExport = (format: "csv" | "pdf") => {
    if (activeTab === "stock") {
      const url = reportService.getExportUrl("stock", format, {
        categoryId: stockCategory,
        stockStatus
      });
      window.open(url, "_blank");
    } else {
      const url = reportService.getExportUrl("transactions", format, {
        type: txType,
        dateFrom: txDateFrom,
        dateTo: txDateTo
      });
      window.open(url, "_blank");
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Laporan & Evaluasi Persediaan</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Analisis kondisi stok, rekapitulasi nilai barang, dan ekspor dokumen resmi CSV / PDF
          </p>
        </div>

        {/* Action Export Buttons */}
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExport("csv")}>
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Ekspor CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            Ekspor PDF
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 text-xs">
        <button
          onClick={() => setActiveTab("stock")}
          className={`py-2 px-4 font-semibold border-b-2 transition-colors ${
            activeTab === "stock"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Laporan Posisi Stok & Valuasi
        </button>
        <button
          onClick={() => setActiveTab("transactions")}
          className={`py-2 px-4 font-semibold border-b-2 transition-colors ${
            activeTab === "transactions"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          Laporan Riwayat Mutasi Lengkap
        </button>
      </div>

      {activeTab === "stock" ? (
        /* TAB 1: LAPORAN STOK */
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border border-slate-200 rounded p-3 text-xs">
              <span className="text-slate-500">Total Macam Produk:</span>
              <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                {stockLoading ? "..." : formatNumber(stockSummary.totalItems)} Item
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded p-3 text-xs">
              <span className="text-slate-500">Total Kuantitas Fisik:</span>
              <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                {stockLoading ? "..." : formatNumber(stockSummary.totalStock)} Unit
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded p-3 text-xs">
              <span className="text-slate-500">Total Nilai Persediaan:</span>
              <p className="text-lg font-bold text-blue-600 mt-0.5 tabular-nums">
                {stockLoading ? "..." : formatRupiah(stockSummary.totalValue)}
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-3 shadow-2xs text-xs">
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={stockCategory}
                onChange={(e) => {
                  setStockCategory(e.target.value);
                  setStockPage(1);
                }}
                className="border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                <option value="">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={stockStatus}
                onChange={(e) => {
                  setStockStatus(e.target.value);
                  setStockPage(1);
                }}
                className="border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                <option value="all">Semua Status</option>
                <option value="low">Stok Rendah (&le; Min)</option>
                <option value="out">Stok Habis (0)</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">SKU / Nama Produk</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4 text-center">Stok Fisik</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Harga Beli</th>
                    <th className="py-3 px-4 text-right">Total Nilai Persediaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {stockLoading ? (
                    <tr>
                      <td colSpan={6} className="p-0">
                        <TableSkeleton rows={5} cols={6} />
                      </td>
                    </tr>
                  ) : stockData.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <EmptyState title="Tidak ada data stok" description="Tidak ada produk yang sesuai dengan kriteria filter." />
                      </td>
                    </tr>
                  ) : (
                    stockData.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-900 block">{item.name}</span>
                          <span className="font-mono text-[11px] text-slate-400">{item.sku}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{item.category}</td>
                        <td className="py-3 px-4 text-center tabular-nums font-bold text-slate-900">
                          {formatNumber(item.currentStock)} {item.unit}
                          <span className="block text-[10px] font-normal text-slate-400">Min: {item.minStock}</span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge variant={item.status === "Habis" ? "danger" : item.status === "Stok Rendah" ? "warning" : "success"}>
                            {item.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                          {formatRupiah(item.purchasePrice)}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums font-bold text-blue-600">
                          {formatRupiah(item.stockValue)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: LAPORAN MUTASI TRANSAKSI */
        <div className="space-y-4">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white border border-slate-200 rounded p-3 text-xs">
              <span className="text-slate-500">Total Kuantitas Masuk:</span>
              <p className="text-lg font-bold text-emerald-600 mt-0.5 tabular-nums">
                +{formatNumber(txSummary.totalIn || 0)} Unit
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded p-3 text-xs">
              <span className="text-slate-500">Total Kuantitas Keluar:</span>
              <p className="text-lg font-bold text-amber-600 mt-0.5 tabular-nums">
                -{formatNumber(txSummary.totalOut || 0)} Unit
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-3 shadow-2xs text-xs">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={txType}
                onChange={(e) => {
                  setTxType(e.target.value);
                  setTxPage(1);
                }}
                className="border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                <option value="">Semua Jenis Mutasi</option>
                <option value="IN">Barang Masuk</option>
                <option value="OUT">Barang Keluar</option>
                <option value="ADJUSTMENT">Penyesuaian Fisik</option>
                <option value="REVERSAL">Pembatalan Dokumen</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 text-slate-500">
              <span>Dari:</span>
              <input
                type="date"
                value={txDateFrom}
                onChange={(e) => {
                  setTxDateFrom(e.target.value);
                  setTxPage(1);
                }}
                className="border border-slate-200 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
              <span>Sampai:</span>
              <input
                type="date"
                value={txDateTo}
                onChange={(e) => {
                  setTxDateTo(e.target.value);
                  setTxPage(1);
                }}
                className="border border-slate-200 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">No. Dokumen</th>
                    <th className="py-3 px-4 text-center">Tipe</th>
                    <th className="py-3 px-4">Nama Produk</th>
                    <th className="py-3 px-4 text-right">Perubahan</th>
                    <th className="py-3 px-4 text-right">Saldo Akhir</th>
                    <th className="py-3 px-4">Rekanan / Catatan</th>
                    <th className="py-3 px-4">Petugas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800">
                  {txLoading ? (
                    <tr>
                      <td colSpan={8} className="p-0">
                        <TableSkeleton rows={5} cols={8} />
                      </td>
                    </tr>
                  ) : txData.length === 0 ? (
                    <tr>
                      <td colSpan={8}>
                        <EmptyState title="Tidak ada mutasi" description="Belum ada transaksi mutasi tercatat pada kriteria ini." />
                      </td>
                    </tr>
                  ) : (
                    txData.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/75 transition-colors">
                        <td className="py-3 px-4 text-slate-600 tabular-nums">{item.date}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900">{item.docNumber}</td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100">
                            {item.type}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800 block">{item.productName}</span>
                          <span className="font-mono text-[10px] text-slate-400">{item.sku}</span>
                        </td>
                        <td className={`py-3 px-4 text-right font-bold tabular-nums ${item.quantityChange > 0 ? "text-emerald-600" : "text-amber-600"}`}>
                          {item.quantityChange > 0 ? `+${item.quantityChange}` : item.quantityChange} {item.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums text-slate-900">
                          {item.stockAfter} {item.unit}
                        </td>
                        <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{item.partner}</td>
                        <td className="py-3 px-4 text-slate-500">{item.createdBy}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

