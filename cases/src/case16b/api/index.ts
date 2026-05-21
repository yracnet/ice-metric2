import { Router } from "express";
import { healthCheck } from "./health/health.controller";
import { statisticsRoutes } from "./statistics/index";
import { requireAdmin } from "./middleware/requireAdmin";
import { generatorRoutes } from "./file-generator";
import { orchestratorRoutes } from "../orchestrator";

const router = Router();

router.get("/health", healthCheck);
router.use("/statistics", requireAdmin, statisticsRoutes);
router.use("/file-generator", requireAdmin, generatorRoutes);
router.use("/orchestrator", orchestratorRoutes);

export default router;
