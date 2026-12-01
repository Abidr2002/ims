import { Router } from "express";
import { Role } from "@prisma/client";
import { CategoryController } from "../controllers/category.controller.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createCategorySchema, updateCategorySchema } from "../validations/category.validation.js";

const router = Router();

router.use(authenticate);

// GET: Bisa diakses oleh ADMIN, STAFF, MANAGER
router.get("/", authorize(Role.ADMIN, Role.STAFF, Role.MANAGER), CategoryController.list);
router.get("/:id", authorize(Role.ADMIN, Role.STAFF, Role.MANAGER), CategoryController.getById);

// POST & PUT: ADMIN dan STAFF
router.post(
  "/",
  authorize(Role.ADMIN, Role.STAFF),
  validate(createCategorySchema),
  CategoryController.create
);
router.put(
  "/:id",
  authorize(Role.ADMIN, Role.STAFF),
  validate(updateCategorySchema),
  CategoryController.update
);

// DELETE: Khusus ADMIN
router.delete("/:id", authorize(Role.ADMIN), CategoryController.delete);

export default router;

