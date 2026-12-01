import { z } from "zod";

const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const passwordMessage =
  "Password minimal 8 karakter dan harus mengandung kombinasi huruf serta angka";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  password: z.string().min(1, "Password wajib diisi")
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
  newPassword: z.string().regex(passwordRegex, passwordMessage)
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100, "Nama maksimal 100 karakter"),
  email: z.string().trim().email("Format email tidak valid").toLowerCase(),
  password: z.string().regex(passwordRegex, passwordMessage),
  role: z.enum(["ADMIN", "STAFF", "MANAGER"], {
    errorMap: () => ({ message: "Role harus salah satu dari: ADMIN, STAFF, MANAGER" })
  })
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100, "Nama maksimal 100 karakter").optional(),
  email: z.string().trim().email("Format email tidak valid").toLowerCase().optional(),
  role: z.enum(["ADMIN", "STAFF", "MANAGER"], {
    errorMap: () => ({ message: "Role harus salah satu dari: ADMIN, STAFF, MANAGER" })
  }).optional()
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean({ required_error: "Status isActive wajib diisi (true/false)" })
});

export const resetPasswordSchema = z.object({
  newPassword: z.string().regex(passwordRegex, passwordMessage)
});

