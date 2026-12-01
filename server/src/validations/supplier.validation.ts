import { z } from "zod";

export const createSupplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama supplier minimal 2 karakter")
    .max(150, "Nama supplier maksimal 150 karakter"),
  contactPerson: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email("Format email supplier tidak valid").max(150).optional().or(z.literal("")),
  address: z.string().trim().max(1000).optional()
});

export const updateSupplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama supplier minimal 2 karakter")
    .max(150, "Nama supplier maksimal 150 karakter")
    .optional(),
  contactPerson: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email("Format email supplier tidak valid").max(150).optional().or(z.literal("")),
  address: z.string().trim().max(1000).optional(),
  isActive: z.boolean().optional()
});

