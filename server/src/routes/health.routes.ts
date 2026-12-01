import { Router, Request, Response } from "express";
import { ApiResponse } from "../utils/apiResponse.js";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  return ApiResponse.success(res, {
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "ims-backend"
  });
});

export default router;

