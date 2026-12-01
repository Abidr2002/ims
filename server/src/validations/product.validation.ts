import { z } from "zod";

const skuRegex = /^[A-Z0-9_-]+$/;

export const createProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "SKU minimal 3 karakter")
    .max(50, "SKU maksimal 50 karakter")
    .regex(skuRegex, "SKU hanya boleh mengandung huruf kapital, angka, '-', dan '_'"),
  name: z.string().trim().min(2, "Nama produk minimal 2 karakter").max(150, "Nama produk maksimal 150 karakter"),
  description: z.string().trim().max(1000).optional(),
  categoryId: z.union([z.string(), z.number()]).transform((val) => val.toString()),
  unit: z.string().trim().min(1, "Satuan wajib diisi").max(20, "Satuan maksimal 20 karakter"),
  purchasePrice: z.coerce.number().min(0, "Harga beli tidak boleh negatif").default(0),
  sellingPrice: z.coerce.number().min(0, "Harga jual tidak boleh negatif").default(0),
  minStock: z.coerce.number().int().min(0, "Stok minimum tidak boleh negatif").default(0)
});

export const updateProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, "SKU minimal 3 karakter")
    .max(50, "SKU maksimal 50 karakter")
    .regex(skuRegex, "SKU hanya boleh mengandung huruf kapital, angka, '-', dan '_'")
    .optional(),
  name: z.string().trim().min(2, "Nama produk minimal 2 karakter").max(150).optional(),
  description: z.string().trim().max(1000).optional(),
  categoryId: z.union([z.string(), z.number()]).transform((val) => val.toString()).optional(),
  unit: z.string().trim().min(1).max(20).optional(),
  purchasePrice: z.coerce.number().min(0, "Harga beli tidak boleh negatif").optional(),
  sellingPrice: z.coerce.number().min(0, "Harga jual tidak boleh negatif").optional(),
  minStock: z.coerce.number().int().min(0, "Stok minimum tidak boleh negatif").optional()
});

export const updateProductStatusSchema = z.object({
  isActive: z.boolean({ required_error: "Status isActive wajib diisi (true/false)" })
});

