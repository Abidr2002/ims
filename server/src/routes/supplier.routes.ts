import { Router } from "express";
import { Role } from "@prisma/client";
import { SupplierController } from "../controllers/supplier.controller.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createSupplierSchema, updateSupplierSchema } from "../validations/supplier.validation.js";

const router = Router();

router.use(authenticate);

// GET: ADMIN, STAFF, MANAGER
router.get("/", authorize(Role.ADMIN, Role.STAFF, Role.MANAGER), SupplierController.list);
router.get("/:id", authorize(Role.ADMIN, Role.STAFF, Role.MANAGER), SupplierController.getById);

// POST & PUT: ADMIN dan STAFF
router.post(
  "/",
  authorize(Role.ADMIN, Role.STAFF),
  validate(createSupplierSchema),
  SupplierController.create
);
router.put(
  "/:id",
  authorize(Role.ADMIN, Role.STAFF),
  validate(updateSupplierSchema),
  SupplierController.update
);

// DELETE: Khusus ADMIN
router.delete("/:id", authorize(Role.ADMIN), SupplierController.delete);

export default router;

