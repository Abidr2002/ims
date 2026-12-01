import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, ArrowUpFromLine, AlertCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import { stockService } from "../services/stockService.js";
import { productService } from "../services/productService.js";
import { Product } from "../types/index.js";
import { formatNumber } from "../utils/formatters.js";
import { Button } from "../components/common/Button.js";

interface FormItem {
  productId: string;
  quantity: number;
}

export const StockOut: React.FC = () => {
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const [destination, setDestination] = useState("");
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<FormItem[]>([
    { productId: "", quantity: 1 }
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successDoc, setSuccessDoc] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const prodRes = await productService.list({ isActive: true, limit: 100 });
        setProducts(prodRes.products);

        if (prodRes.products.length > 0) {
          setItems([{ productId: prodRes.products[0].id, quantity: 1 }]);
        }
      } catch (err) {
        console.error("Gagal memuat produk:", err);
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchData();
  }, []);

  const handleProductChange = (index: number, newProductId: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], productId: newProductId };
    setItems(newItems);
  };

  const handleQuantityChange = (index: number, quantity: number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], quantity };
    setItems(newItems);
  };

  const addItemRow = () => {
    const usedIds = new Set(items.map((i) => i.productId));
    const available = products.find((p) => !usedIds.has(p.id)) || products[0];

    if (items.length >= 50) {
      alert("Maksimal 50 item per dokumen transaksi.");
      return;
    }

    setItems([...items, { productId: available?.id || "", quantity: 1 }]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) {
      alert("Dokumen minimal harus memiliki 1 item barang.");
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  // Cek apakah ada item yang melebihi stok yang tersedia
  const hasInsufficientStock = items.some((item) => {
    const prod = products.find((p) => p.id === item.productId);
    return !prod || prod.currentStock < item.quantity;
  });

  const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (hasInsufficientStock) {
      setErrorMsg("Satu atau lebih item melebihi kuantitas stok yang tersedia di gudang saat ini.");
      return;
    }

    const ids = items.map((i) => i.productId);
    if (new Set(ids).size !== ids.length) {
      setErrorMsg("Tidak boleh memilih produk yang sama lebih dari satu kali di baris berbeda.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await stockService.createStockOut({
        destination,
        transactionDate,
        notes,
        items
      });
      setSuccessDoc(res.docNumber);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || "Gagal mencatat pengeluaran barang.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="py-12 text-center text-xs text-slate-500">
        Menyiapkan formulir pengeluaran barang...
      </div>
    );
  }

  if (successDoc) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-lg p-8 text-center shadow-xs">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Pengeluaran Barang Berhasil Dicatat</h3>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          Dokumen transaksi nomor <span className="font-mono font-bold text-slate-800">{successDoc}</span> telah
          tersimpan ke dalam buku besar dan mengurangi saldo persediaan produk terkait secara aman.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" onClick={() => navigate("/transactions")}>
            Lihat Riwayat Transaksi
          </Button>
          <Button
            onClick={() => {
              setSuccessDoc(null);
              setDestination("");
              setNotes("");
              setItems([{ productId: products[0]?.id || "", quantity: 1 }]);
            }}
          >
            Catat Pengeluaran Lainnya
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded bg-amber-50 text-amber-600 flex items-center justify-center">
          <ArrowUpFromLine className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Formulir Barang Keluar (Stock Out)</h2>
          <p className="text-xs text-slate-500">
            Pencatatan pengeluaran barang dari gudang untuk pesanan penjualan atau pemakaian internal
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header Dokumen */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
          <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
            1. Tujuan & Keterangan Pengeluaran
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Tujuan / Nama Klien Penerima <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Misal: PT Permata Abadi (PO-889) / Pemakaian Kantor"
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Tanggal Transaksi Pengeluaran</label>
              <input
                type="date"
                required
                max={new Date().toISOString().split("T")[0]}
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">Catatan Tambahan (Opsional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Keterangan kondisi barang atau nomor resi kurir pengiriman..."
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Tabel Multi-Item */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              2. Daftar Item Produk Dikeluarkan
            </h3>
            <span className="text-xs text-slate-500">{items.length} Baris Produk</span>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => {
              const selectedProduct = products.find((p) => p.id === item.productId);
              const availableStock = selectedProduct?.currentStock ?? 0;
              const isOver = item.quantity > availableStock;

              return (
                <div
                  key={idx}
                  className={`p-3 border rounded flex flex-col md:flex-row items-start md:items-center gap-3 text-xs transition-colors ${
                    isOver ? "bg-rose-50/60 border-rose-200" : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <span className="font-semibold text-slate-500 w-6">#{idx + 1}</span>

                  {/* Produk Dropdown */}
                  <div className="flex-1 min-w-[240px]">
                    <label className="block font-medium text-slate-600 mb-0.5 md:hidden">Produk</label>
                    <select
                      required
                      value={item.productId}
                      onChange={(e) => handleProductChange(idx, e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} — {p.name} (Tersedia: {p.currentStock} {p.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Sisa Stok Tersedia */}
                  <div className="w-28 text-slate-500 hidden md:block">
                    <span className="text-[11px] block">Stok Tersedia:</span>
                    <span
                      className={`font-semibold tabular-nums ${
                        availableStock === 0 ? "text-rose-600" : "text-slate-800"
                      }`}
                    >
                      {availableStock} {selectedProduct?.unit}
                    </span>
                  </div>

                  {/* Kuantitas Keluar */}
                  <div className="w-32">
                    <label className="block font-medium text-slate-600 mb-0.5 md:hidden">Jumlah Keluar</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        required
                        value={item.quantity}
                        onChange={(e) => handleQuantityChange(idx, Number(e.target.value))}
                        className={`w-full px-2.5 py-1.5 border rounded bg-white text-right tabular-nums focus:outline-none focus:ring-1 pr-8 ${
                          isOver ? "border-rose-400 focus:ring-rose-500 text-rose-700" : "border-slate-300 focus:ring-blue-600"
                        }`}
                      />
                      <span className="absolute right-2 top-1.5 text-slate-400 text-[11px]">
                        {selectedProduct?.unit || "pcs"}
                      </span>
                    </div>
                  </div>

                  {/* Status Validasi Baris */}
                  {isOver && (
                    <div className="flex items-center gap-1 text-rose-600 text-[11px] font-medium shrink-0">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Melebihi stok</span>
                    </div>
                  )}

                  {/* Hapus Baris */}
                  <button
                    type="button"
                    onClick={() => removeItemRow(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-slate-200 transition-colors self-end md:self-center"
                    title="Hapus baris"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <Button type="button" variant="outline" size="sm" onClick={addItemRow}>
            <Plus className="w-3.5 h-3.5" />
            Tambah Baris Produk Lainnya
          </Button>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-600">
              Total Barang Keluar: <span className="font-bold text-slate-900 tabular-nums">{formatNumber(totalQty)} unit</span>
            </span>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Batal
          </Button>
          <Button type="submit" isLoading={submitting} disabled={hasInsufficientStock}>
            Simpan Dokumen Pengeluaran Barang
          </Button>
        </div>
      </form>
    </div>
  );
};

