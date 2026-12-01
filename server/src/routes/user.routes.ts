import { Router } from "express";
import { Role } from "@prisma/client";
import { UserController } from "../controllers/user.controller.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
  updateUserStatusSchema
} from "../validations/auth.validation.js";

const router = Router();

// Seluruh endpoint User Management mewajibkan token dan role ADMIN
router.use(authenticate, authorize(Role.ADMIN));

router.get("/", UserController.list);
router.post("/", validate(createUserSchema), UserController.create);
router.put("/:id", validate(updateUserSchema), UserController.update);
router.patch("/:id/status", validate(updateUserStatusSchema), UserController.updateStatus);
router.patch("/:id/password", validate(resetPasswordSchema), UserController.resetPassword);

export default router;

