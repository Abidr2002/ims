import { Router } from "express";
import { Role } from "@prisma/client";
import { StockTransactionController } from "../controllers/transaction.controller.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  reversalSchema,
  stockAdjustmentSchema,
  stockInSchema,
  stockOutSchema
} from "../validations/transaction.validation.js";

const router = Router();

router.use(authenticate);

// LIST & DETAIL TRANSAKSI: ADMIN, STAFF, MANAGER
router.get("/", authorize(Role.ADMIN, Role.STAFF, Role.MANAGER), StockTransactionController.list);
router.get("/:id", authorize(Role.ADMIN, Role.STAFF, Role.MANAGER), StockTransactionController.getById);

// REVERSAL TRANSAKSI: KHUSUS ADMIN (BR-015)
router.post(
  "/:id/reverse",
  authorize(Role.ADMIN),
  validate(reversalSchema),
  StockTransactionController.reverse
);

export default router;

