import { Router } from "express";
import { Role } from "@prisma/client";
import { DashboardController } from "../controllers/dashboard.controller.js";
import { authenticate, authorize } from "../middlewares/auth.js";

const router = Router();

router.use(authenticate, authorize(Role.ADMIN, Role.STAFF, Role.MANAGER));

router.get("/summary", DashboardController.summary);
router.get("/transaction-chart", DashboardController.transactionChart);
router.get("/low-stock", DashboardController.lowStock);

export default router;

