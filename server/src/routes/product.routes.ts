import { Router } from "express";
import { Role } from "@prisma/client";
import { ProductController } from "../controllers/product.controller.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  createProductSchema,
  updateProductSchema,
  updateProductStatusSchema
} from "../validations/product.validation.js";

const router = Router();

router.use(authenticate);

// GET: ADMIN, STAFF, MANAGER
router.get("/", authorize(Role.ADMIN, Role.STAFF, Role.MANAGER), ProductController.list);
router.get("/:id", authorize(Role.ADMIN, Role.STAFF, Role.MANAGER), ProductController.getById);

// POST & PUT: ADMIN dan STAFF
router.post(
  "/",
  authorize(Role.ADMIN, Role.STAFF),
  validate(createProductSchema),
  ProductController.create
);
router.put(
  "/:id",
  authorize(Role.ADMIN, Role.STAFF),
  validate(updateProductSchema),
  ProductController.update
);

// DELETE & STATUS: Khusus ADMIN
router.delete("/:id", authorize(Role.ADMIN), ProductController.delete);
router.patch(
  "/:id/status",
  authorize(Role.ADMIN),
  validate(updateProductStatusSchema),
  ProductController.updateStatus
);

export default router;

