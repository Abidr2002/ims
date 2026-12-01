import { z } from "zod";

const dateValidator = z.coerce.date().refine(
  (date) => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return date <= today;
  },
  { message: "Tanggal transaksi tidak boleh di masa depan" }
);

const stockInItemSchema = z.object({
  productId: z.union([z.string(), z.number()]).transform((val) => val.toString()),
  quantity: z.coerce.number().int("Jumlah harus bilangan bulat").positive("Jumlah barang masuk harus > 0"),
  unitCost: z.coerce.number().min(0, "Harga beli per unit tidak boleh negatif").optional()
});

const stockOutItemSchema = z.object({
  productId: z.union([z.string(), z.number()]).transform((val) => val.toString()),
  quantity: z.coerce.number().int("Jumlah harus bilangan bulat").positive("Jumlah barang keluar harus > 0")
});

const adjustmentItemSchema = z.object({
  productId: z.union([z.string(), z.number()]).transform((val) => val.toString()),
  quantityChange: z.coerce
    .number()
    .int("Jumlah penyesuaian harus bilangan bulat")
    .refine((val) => val !== 0, { message: "Jumlah penyesuaian tidak boleh 0" })
});

export const stockInSchema = z.object({
  supplierId: z.union([z.string(), z.number()]).transform((val) => val.toString()),
  transactionDate: dateValidator.default(() => new Date()),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(stockInItemSchema)
    .min(1, "Dokumen minimal harus memiliki 1 item produk")
    .max(50, "Dokumen maksimal memiliki 50 item produk")
    .refine(
      (items) => {
        const ids = items.map((i) => i.productId);
        return new Set(ids).size === ids.length;
      },
      { message: "Satu dokumen tidak boleh memuat produk yang sama lebih dari satu kali" }
    )
});

export const stockOutSchema = z.object({
  destination: z
    .string()
    .trim()
    .min(2, "Tujuan/keterangan pengeluaran minimal 2 karakter")
    .max(255, "Tujuan/keterangan pengeluaran maksimal 255 karakter"),
  transactionDate: dateValidator.default(() => new Date()),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(stockOutItemSchema)
    .min(1, "Dokumen minimal harus memiliki 1 item produk")
    .max(50, "Dokumen maksimal memiliki 50 item produk")
    .refine(
      (items) => {
        const ids = items.map((i) => i.productId);
        return new Set(ids).size === ids.length;
      },
      { message: "Satu dokumen tidak boleh memuat produk yang sama lebih dari satu kali" }
    )
});

export const stockAdjustmentSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Alasan penyesuaian minimal 5 karakter")
    .max(500, "Alasan penyesuaian maksimal 500 karakter"),
  transactionDate: dateValidator.default(() => new Date()),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(adjustmentItemSchema)
    .min(1, "Dokumen minimal harus memiliki 1 item produk")
    .max(50, "Dokumen maksimal memiliki 50 item produk")
    .refine(
      (items) => {
        const ids = items.map((i) => i.productId);
        return new Set(ids).size === ids.length;
      },
      { message: "Satu dokumen tidak boleh memuat produk yang sama lebih dari satu kali" }
    )
});

export const reversalSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, "Alasan pembatalan minimal 10 karakter")
    .max(500, "Alasan pembatalan maksimal 500 karakter")
});

