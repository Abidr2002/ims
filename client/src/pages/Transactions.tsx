import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  History,
  Search,
  Filter,
  Eye,
  RotateCcw,
  Plus,
  AlertCircle,
  FileText
} from "lucide-react";
import { stockService } from "../services/stockService.js";
import { productService } from "../services/productService.js";
import { TransactionSummary, TransactionDetail, Product } from "../types/index.js";
import { formatDate, formatDateTime, formatRupiah } from "../utils/formatters.js";
import { Badge } from "../components/common/Badge.js";
import { Button } from "../components/common/Button.js";
import { Modal } from "../components/common/Modal.js";
import { TableSkeleton } from "../components/tables/TableSkeleton.js";
import { EmptyState } from "../components/tables/EmptyState.js";
import { Pagination } from "../components/tables/Pagination.js";
import { useAuth } from "../context/AuthContext.js";

export const Transactions: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [transactions, setTransactions] = useState<TransactionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });

  // Filters
  const search = searchParams.get("search") || "";
  const type = searchParams.get("type") || "";
  const dateFrom = searchParams.get("dateFrom") || "";
  const dateTo = searchParams.get("dateTo") || "";
  const page = Number(searchParams.get("page")) || 1;

  // Modals
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<TransactionDetail | null>(null);
  const [reversalModalOpen, setReversalModalOpen] = useState(false);
  const [targetReversalId, setTargetReversalId] = useState<string | null>(null);
  const [targetDocNumber, setTargetDocNumber] = useState<string>("");
  const [reversalReason, setReversalReason] = useState("");
  const [reversalLoading, setReversalLoading] = useState(false);
  const [reversalError, setReversalError] = useState<string | null>(null);

  // Adjustment Modal
  const [adjustmentModalOpen, setAdjustmentModalOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [adjProductId, setAdjProductId] = useState("");
  const [adjChange, setAdjChange] = useState<number>(1);
  const [adjReason, setAdjReason] = useState("");
  const [adjLoading, setAdjLoading] = useState(false);
  const [adjError, setAdjError] = useState<string | null>(null);

  const isAdmin = user?.role === "ADMIN";

  const fetchTransactions = async () => {
    setLoading(true);
    try {
      const res = await stockService.listTransactions({
        search,
        type: type || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit: 10
      });
      setTransactions(res.transactions);
      setMeta(res.meta);
    } catch (err) {
      console.error("Gagal memuat transaksi:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, [search, type, dateFrom, dateTo, page]);

  const updateParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    next.set("page", "1");
    setSearchParams(next);
  };

  const handleOpenDetail = async (id: string) => {
    try {
      const detail = await stockService.getTransactionById(id);
      setSelectedDetail(detail);
      setDetailModalOpen(true);
    } catch (err) {
      alert("Gagal memuat detail transaksi");
    }
  };

  const handleOpenReversal = (id: string, docNumber: string) => {
    setTargetReversalId(id);
    setTargetDocNumber(docNumber);
    setReversalReason("");
    setReversalError(null);
    setReversalModalOpen(true);
  };

  const handleConfirmReversal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetReversalId) return;

    if (reversalReason.trim().length < 10) {
      setReversalError("Alasan pembatalan minimal harus 10 karakter.");
      return;
    }

    setReversalLoading(true);
    setReversalError(null);
    try {
      await stockService.reverse(targetReversalId, reversalReason);
      setReversalModalOpen(false);
      fetchTransactions();
      if (selectedDetail && selectedDetail.id === targetReversalId) {
        setDetailModalOpen(false);
      }
    } catch (err: any) {
      setReversalError(err.response?.data?.error?.message || "Gagal membatalkan transaksi.");
    } finally {
      setReversalLoading(false);
    }
  };

  const handleOpenAdjustment = async () => {
    try {
      const pRes = await productService.list({ isActive: true, limit: 100 });
      setProducts(pRes.products);
      if (pRes.products.length > 0) {
        setAdjProductId(pRes.products[0].id);
      }
      setAdjChange(1);
      setAdjReason("");
      setAdjError(null);
      setAdjustmentModalOpen(true);
    } catch (err) {
      alert("Gagal menyiapkan form penyesuaian stok.");
    }
  };

  const handleConfirmAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjProductId || adjChange === 0) {
      setAdjError("Pilih produk dan tentukan jumlah perubahan non-nol.");
      return;
    }

    setAdjLoading(true);
    setAdjError(null);
    try {
      await stockService.createAdjustment({
        reason: adjReason,
        items: [{ productId: adjProductId, quantityChange: adjChange }]
      });
      setAdjustmentModalOpen(false);
      fetchTransactions();
    } catch (err: any) {
      setAdjError(err.response?.data?.error?.message || "Gagal melakukan penyesuaian stok.");
    } finally {
      setAdjLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Riwayat Buku Besar Mutasi Stok</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit trail immutable seluruh transaksi barang masuk, keluar, penyesuaian fisik, dan pembatalan
          </p>
        </div>

        {(isAdmin || user?.role === "STAFF") && (
          <Button variant="outline" size="sm" onClick={handleOpenAdjustment}>
            <Plus className="w-3.5 h-3.5" />
            Koreksi Stok (Adjustment)
          </Button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-3 shadow-2xs text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari no. dokumen, tujuan, atau alasan..."
            value={search}
            onChange={(e) => updateParam("search", e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={type}
            onChange={(e) => updateParam("type", e.target.value)}
            className="border border-slate-200 rounded px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
          >
            <option value="">Semua Jenis Dokumen</option>
            <option value="IN">Barang Masuk (IN)</option>
            <option value="OUT">Barang Keluar (OUT)</option>
            <option value="ADJUSTMENT">Penyesuaian (ADJ)</option>
            <option value="REVERSAL">Pembatalan (REV)</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 text-slate-500">
          <span>Dari:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => updateParam("dateFrom", e.target.value)}
            className="border border-slate-200 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
          <span>Sampai:</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => updateParam("dateTo", e.target.value)}
            className="border border-slate-200 rounded px-2 py-1 bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Table Data */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4 whitespace-nowrap">Tanggal</th>
                <th className="py-3 px-4 whitespace-nowrap">No. Dokumen</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Jenis</th>
                <th className="py-3 px-4 min-w-[160px]">Rekanan / Keterangan</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Item</th>
                <th className="py-3 px-4 whitespace-nowrap">Petugas</th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Status</th>
                <th className="py-3 px-3 text-center w-24 min-w-[96px] whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-0">
                    <TableSkeleton rows={5} cols={8} />
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      icon={<History className="w-6 h-6" />}
                      title="Tidak ada transaksi mutasi"
                      description="Belum ada riwayat pergerakan stok yang cocok dengan kriteria filter Anda."
                    />
                  </td>
                </tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/75 transition-colors">
                    <td className="py-3 px-4 text-slate-600 tabular-nums whitespace-nowrap">{formatDate(t.transactionDate)}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">{t.docNumber}</td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <Badge
                        variant={
                          t.type === "IN"
                            ? "info"
                            : t.type === "OUT"
                            ? "warning"
                            : t.type === "ADJUSTMENT"
                            ? "neutral"
                            : "danger"
                        }
                      >
                        {t.type}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">{t.partner}</td>
                    <td className="py-3 px-4 text-center tabular-nums text-slate-600 whitespace-nowrap">{t.itemCount} item</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{t.createdBy}</td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {t.isReversed ? (
                        <Badge variant="danger" className="text-[10px]">
                          Dibatalkan ({t.reversalDocNumber})
                        </Badge>
                      ) : t.reversalOfDocNumber ? (
                        <Badge variant="neutral" className="text-[10px]">
                          Pembalik {t.reversalOfDocNumber}
                        </Badge>
                      ) : (
                        <Badge variant="success" className="text-[10px]">
                          Tercatat
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenDetail(t.id)}
                          className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded transition-colors"
                          title="Lihat Detail Dokumen"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isAdmin && !t.isReversed && (t.type === "IN" || t.type === "OUT") ? (
                          <button
                            onClick={() => handleOpenReversal(t.id, t.docNumber)}
                            className="w-7 h-7 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Batalkan Dokumen (Reversal)"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        ) : isAdmin ? (
                          <span className="w-7 h-7 inline-block" />
                        ) : null}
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

      {/* Modal Detail Transaksi */}
      {selectedDetail && (
        <Modal
          isOpen={detailModalOpen}
          onClose={() => setDetailModalOpen(false)}
          title={`Detail Dokumen: ${selectedDetail.docNumber}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded border border-slate-200">
              <div><span className="text-slate-400">Tipe Dokumen:</span> <span className="font-semibold text-slate-900">{selectedDetail.type}</span></div>
              <div><span className="text-slate-400">Tanggal Transaksi:</span> <span className="font-medium text-slate-800">{formatDate(selectedDetail.transactionDate)}</span></div>
              <div><span className="text-slate-400">Pencatat:</span> <span className="text-slate-800">{selectedDetail.creator.name} ({selectedDetail.creator.role})</span></div>
              <div>
                <span className="text-slate-400">Status:</span>{" "}
                {selectedDetail.isReversed ? (
                  <span className="text-rose-600 font-bold">Dibatalkan oleh {selectedDetail.reversedBy?.docNumber}</span>
                ) : (
                  <span className="text-emerald-600 font-medium">Sah / Tercatat</span>
                )}
              </div>
              {selectedDetail.supplier && (
                <div className="col-span-2"><span className="text-slate-400">Supplier:</span> <span className="font-medium text-slate-900">{selectedDetail.supplier.name}</span></div>
              )}
              {selectedDetail.destination && (
                <div className="col-span-2"><span className="text-slate-400">Tujuan:</span> <span className="font-medium text-slate-900">{selectedDetail.destination}</span></div>
              )}
              {selectedDetail.reason && (
                <div className="col-span-2"><span className="text-slate-400">Alasan:</span> <span className="font-medium text-slate-900">{selectedDetail.reason}</span></div>
              )}
              {selectedDetail.notes && (
                <div className="col-span-2"><span className="text-slate-400">Catatan:</span> <span className="text-slate-700">{selectedDetail.notes}</span></div>
              )}
            </div>

            <div>
              <h4 className="font-semibold text-slate-900 mb-2">Rincian Perubahan Saldo Stok Item</h4>
              <div className="border border-slate-200 rounded overflow-hidden">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-100 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-2.5">SKU & Nama Produk</th>
                      <th className="py-2 px-2.5 text-right">Stok Sebelum</th>
                      <th className="py-2 px-2.5 text-right">Perubahan</th>
                      <th className="py-2 px-2.5 text-right">Stok Sesudah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedDetail.items.map((i) => (
                      <tr key={i.id}>
                        <td className="py-2 px-2.5">
                          <div className="font-semibold text-slate-800">{i.productName}</div>
                          <div className="font-mono text-slate-400">{i.productSku}</div>
                        </td>
                        <td className="py-2 px-2.5 text-right tabular-nums text-slate-500">{i.stockBefore} {i.unit}</td>
                        <td className={`py-2 px-2.5 text-right font-bold tabular-nums ${i.quantityChange > 0 ? "text-emerald-600" : "text-amber-600"}`}>
                          {i.quantityChange > 0 ? `+${i.quantityChange}` : i.quantityChange} {i.unit}
                        </td>
                        <td className="py-2 px-2.5 text-right font-bold tabular-nums text-slate-900">{i.stockAfter} {i.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {isAdmin && !selectedDetail.isReversed && (selectedDetail.type === "IN" || selectedDetail.type === "OUT") && (
              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleOpenReversal(selectedDetail.id, selectedDetail.docNumber)}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Batalkan Transaksi Ini (Reversal)
                </Button>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Modal Reversal Pembatalan */}
      <Modal
        isOpen={reversalModalOpen}
        onClose={() => setReversalModalOpen(false)}
        title={`Konfirmasi Pembatalan: ${targetDocNumber}`}
        description="Pembatalan akan membuat dokumen pembalik (REV) dan mengembalikan saldo kuantitas produk ke kondisi semula tanpa menghapus catatan historis."
      >
        {reversalError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{reversalError}</span>
          </div>
        )}

        <form onSubmit={handleConfirmReversal} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Alasan Pembatalan Transaksi <span className="text-rose-500">* (Min. 10 karakter)</span>
            </label>
            <textarea
              required
              rows={3}
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              placeholder="Contoh: Kesalahan input kuantitas barang oleh petugas, dibatalkan atas persetujuan manajer..."
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-rose-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReversalModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="danger" isLoading={reversalLoading}>
              Eksekusi Pembatalan Dokumen
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Stock Adjustment */}
      <Modal
        isOpen={adjustmentModalOpen}
        onClose={() => setAdjustmentModalOpen(false)}
        title="Formulir Koreksi Stok (Stock Adjustment)"
        description="Digunakan untuk penyesuaian fisik hasil stock opname berkala atau pencatatan barang rusak/hilang."
      >
        {adjError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{adjError}</span>
          </div>
        )}

        <form onSubmit={handleConfirmAdjustment} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Pilih Produk</label>
            <select
              required
              value={adjProductId}
              onChange={(e) => setAdjProductId(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name} (Stok Saat Ini: {p.currentStock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Jumlah Penyesuaian (+ untuk bertambah, - untuk berkurang)
            </label>
            <input
              type="number"
              required
              value={adjChange}
              onChange={(e) => setAdjChange(Number(e.target.value))}
              placeholder="Misal: -2 atau +5"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white tabular-nums focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Alasan Penyesuaian <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="Contoh: Selisih opname fisik kuartal IV / Kemasan rusak saat pemindahan"
              className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAdjustmentModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" isLoading={adjLoading}>
              Simpan Penyesuaian Stok
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

