import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, ArrowDownToLine, AlertCircle, CheckCircle2 } from "lucide-react";
import { stockService } from "../services/stockService.js";
import { supplierService } from "../services/supplierService.js";
import { productService } from "../services/productService.js";
import { Supplier, Product } from "../types/index.js";
import { formatRupiah, formatNumber } from "../utils/formatters.js";
import { Button } from "../components/common/Button.js";

interface FormItem {
  productId: string;
  quantity: number;
  unitCost: number;
}

export const StockIn: React.FC = () => {
  const navigate = useNavigate();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const [supplierId, setSupplierId] = useState("");
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<FormItem[]>([
    { productId: "", quantity: 1, unitCost: 0 }
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successDoc, setSuccessDoc] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [supRes, prodRes] = await Promise.all([
          supplierService.list({ isActive: true, limit: "all" }),
          productService.list({ isActive: true, limit: 100 })
        ]);
        setSuppliers(supRes.suppliers);
        setProducts(prodRes.products);

        if (supRes.suppliers.length > 0) {
          setSupplierId(supRes.suppliers[0].id);
        }
        if (prodRes.products.length > 0) {
          setItems([
            {
              productId: prodRes.products[0].id,
              quantity: 1,
              unitCost: Number(prodRes.products[0].purchasePrice)
            }
          ]);
        }
      } catch (err) {
        console.error("Gagal memuat master data:", err);
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchData();
  }, []);

  const handleProductChange = (index: number, newProductId: string) => {
    const selectedProd = products.find((p) => p.id === newProductId);
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      productId: newProductId,
      unitCost: selectedProd ? Number(selectedProd.purchasePrice) : 0
    };
    setItems(newItems);
  };

  const handleItemFieldChange = (
    index: number,
    field: "quantity" | "unitCost",
    value: number
  ) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      [field]: value
    };
    setItems(newItems);
  };

  const addItemRow = () => {
    // Pilih produk yang belum ada di list jika memungkinkan
    const usedIds = new Set(items.map((i) => i.productId));
    const available = products.find((p) => !usedIds.has(p.id)) || products[0];

    if (items.length >= 50) {
      alert("Maksimal 50 item per dokumen transaksi.");
      return;
    }

    setItems([
      ...items,
      {
        productId: available?.id || "",
        quantity: 1,
        unitCost: available ? Number(available.purchasePrice) : 0
      }
    ]);
  };

  const removeItemRow = (index: number) => {
    if (items.length <= 1) {
      alert("Dokumen minimal harus memiliki 1 item barang.");
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  // Kalkulasi total
  const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const totalValue = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitCost) || 0),
    0
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Cek duplikasi produk di baris
    const ids = items.map((i) => i.productId);
    if (new Set(ids).size !== ids.length) {
      setErrorMsg("Tidak boleh memilih produk yang sama lebih dari satu kali di baris berbeda.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await stockService.createStockIn({
        supplierId,
        transactionDate,
        notes,
        items
      });
      setSuccessDoc(res.docNumber);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error?.message || "Gagal mencatat barang masuk.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInitial) {
    return (
      <div className="py-12 text-center text-xs text-slate-500">
        Menyiapkan formulir penerimaan barang masuk...
      </div>
    );
  }

  if (successDoc) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-lg p-8 text-center shadow-xs">
        <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Penerimaan Barang Berhasil Dicatat</h3>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          Dokumen transaksi nomor <span className="font-mono font-bold text-slate-800">{successDoc}</span> telah
          tersimpan ke dalam buku besar dan menambah saldo stok produk terkait.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" onClick={() => navigate("/transactions")}>
            Lihat Riwayat Transaksi
          </Button>
          <Button
            onClick={() => {
              setSuccessDoc(null);
              setNotes("");
              setItems([{ productId: products[0]?.id || "", quantity: 1, unitCost: Number(products[0]?.purchasePrice || 0) }]);
            }}
          >
            Catat Barang Masuk Lainnya
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded bg-blue-50 text-blue-600 flex items-center justify-center">
          <ArrowDownToLine className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Formulir Barang Masuk (Stock In)</h2>
          <p className="text-xs text-slate-500">
            Pencatatan penerimaan pengadaan fisik barang dari supplier ke gudang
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
            1. Informasi Dokumen & Rekanan
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Pilih Supplier Pemasok</label>
              <select
                required
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.contactPerson ? `(PIC: ${s.contactPerson})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Tanggal Transaksi Penerimaan</label>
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
              <label className="block font-medium text-slate-700 mb-1">Catatan / No. Surat Jalan Supplier (Opsional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Surat Jalan No. SJ-2026/08/99 dari ekspedisi"
                className="w-full px-3 py-2 border border-slate-300 rounded bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Tabel Multi-Item */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
              2. Daftar Item Produk Diterima
            </h3>
            <span className="text-xs text-slate-500">{items.length} Baris Produk</span>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => {
              const selectedProduct = products.find((p) => p.id === item.productId);
              const subtotal = (Number(item.quantity) || 0) * (Number(item.unitCost) || 0);

              return (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 border border-slate-200 rounded flex flex-col md:flex-row items-start md:items-center gap-3 text-xs"
                >
                  <span className="font-semibold text-slate-500 w-6">#{idx + 1}</span>

                  {/* Produk Dropdown */}
                  <div className="flex-1 min-w-[220px]">
                    <label className="block font-medium text-slate-600 mb-0.5 md:hidden">Produk</label>
                    <select
                      required
                      value={item.productId}
                      onChange={(e) => handleProductChange(idx, e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} — {p.name} (Stok: {p.currentStock} {p.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Jumlah Kuantitas */}
                  <div className="w-28">
                    <label className="block font-medium text-slate-600 mb-0.5 md:hidden">Jumlah</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        required
                        value={item.quantity}
                        onChange={(e) => handleItemFieldChange(idx, "quantity", Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-right tabular-nums focus:outline-none focus:ring-1 focus:ring-blue-600 pr-8"
                      />
                      <span className="absolute right-2 top-1.5 text-slate-400 text-[11px]">
                        {selectedProduct?.unit || "pcs"}
                      </span>
                    </div>
                  </div>

                  {/* Harga Beli Satuan */}
                  <div className="w-36">
                    <label className="block font-medium text-slate-600 mb-0.5 md:hidden">Harga Beli Satuan</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={item.unitCost}
                      onChange={(e) => handleItemFieldChange(idx, "unitCost", Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-right tabular-nums focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                  </div>

                  {/* Subtotal */}
                  <div className="w-32 text-right hidden md:block">
                    <span className="text-[11px] text-slate-400 block">Subtotal</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {formatRupiah(subtotal)}
                    </span>
                  </div>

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

          {/* Ringkasan Total */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs gap-3">
            <div className="text-slate-600">
              Total Barang Masuk: <span className="font-bold text-slate-900 tabular-nums">{formatNumber(totalQty)} unit</span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 mr-2">Estimasi Nilai Pengadaan:</span>
              <span className="text-base font-bold text-blue-600 tabular-nums">{formatRupiah(totalValue)}</span>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Batal
          </Button>
          <Button type="submit" isLoading={submitting}>
            Simpan Dokumen Penerimaan Barang
          </Button>
        </div>
      </form>
    </div>
  );
};

