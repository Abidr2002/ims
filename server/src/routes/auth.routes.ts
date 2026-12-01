import { Router } from "express";
import rateLimit from "express-rate-limit";
import { AuthController } from "../controllers/auth.controller.js";
import { validate } from "../middlewares/validate.js";
import { authenticate } from "../middlewares/auth.js";
import { changePasswordSchema, loginSchema } from "../validations/auth.validation.js";

const router = Router();

// NFR-006: Rate limit login (maks 5 request gagal per 15 menit)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // Memberikan sedikit buffer untuk interaksi
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "TOO_MANY_REQUESTS",
      message: "Terlalu banyak percobaan login. Silakan coba kembali dalam 15 menit."
    }
  }
});

router.post("/login", loginLimiter, validate(loginSchema), AuthController.login);
router.post("/refresh", AuthController.refresh);
router.post("/logout", AuthController.logout);

// Protected routes
router.get("/me", authenticate, AuthController.me);
router.patch(
  "/password",
  authenticate,
  validate(changePasswordSchema),
  AuthController.changePassword
);

export default router;

