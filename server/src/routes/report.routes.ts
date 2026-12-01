import { Router } from "express";
import { Role } from "@prisma/client";
import { ReportController } from "../controllers/report.controller.js";
import { authenticate, authorize } from "../middlewares/auth.js";

const router = Router();

router.use(authenticate, authorize(Role.ADMIN, Role.STAFF, Role.MANAGER));

router.get("/stock", ReportController.stockReport);
router.get("/stock/export", ReportController.exportStockReport);

router.get("/transactions", ReportController.transactionReport);
router.get("/transactions/export", ReportController.exportTransactionReport);

export default router;

