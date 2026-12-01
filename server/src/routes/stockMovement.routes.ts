import { Router } from "express";
import { Role } from "@prisma/client";
import { StockTransactionController } from "../controllers/transaction.controller.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  stockAdjustmentSchema,
  stockInSchema,
  stockOutSchema
} from "../validations/transaction.validation.js";

const router = Router();

router.use(authenticate);

// PENCATATAN MUTASI STOK: ADMIN & STAFF
router.post(
  "/stock-in",
  authorize(Role.ADMIN, Role.STAFF),
  validate(stockInSchema),
  StockTransactionController.createStockIn
);

router.post(
  "/stock-out",
  authorize(Role.ADMIN, Role.STAFF),
  validate(stockOutSchema),
  StockTransactionController.createStockOut
);

router.post(
  "/stock-adjustments",
  authorize(Role.ADMIN, Role.STAFF),
  validate(stockAdjustmentSchema),
  StockTransactionController.createAdjustment
);

export default router;

