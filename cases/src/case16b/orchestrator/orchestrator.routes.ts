import { Router } from "express";
import { orchestratorController } from "./orchestrator.controller";

const router = Router();

router.get("/", orchestratorController.getResult);

router.get("/step", orchestratorController.getResultFromExecuter);
router.post(
  "/request-plan",
  orchestratorController.createPlan
);
router.post(
  "/regenerate-plan-prompt",
  orchestratorController.regeneratePlanPrompt
);
router.get(
  "/get-plans",
  orchestratorController.getPlans
);
router.get(
  "/get-plan-versions",
  orchestratorController.getPlanVersions
);
router.get(
  "/get-plan",
  orchestratorController.getPlan
);
router.get(
  "/get-plan-version",
  orchestratorController.getPlan
);
router.delete(
  "/delete-plan-version/:plan_id/:plan_version_id",
  orchestratorController.deletePlan
);
router.get(
  "/get-plan-status",
  orchestratorController.getPlanStatus
);
router.post(
  "/get-prompts",
  orchestratorController.getPrompts
);
router.get("/reprocess-orphans", orchestratorController.reprocessOrphanPlans);

router.get(
  "/get-similar-companies",
  orchestratorController.getSimilarCompanies
);

export default router;
