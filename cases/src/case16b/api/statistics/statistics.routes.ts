import { Router } from "express";
import { statisticsController } from "./statistics.controller";
import { validate } from "../middleware/validate";
import { pagerPlanSchema, statisticsSchema } from "./statistics.schema";

const router = Router();

router.get(
  "/summary",
  validate(statisticsSchema),
  statisticsController.getSummary
);



router.get(
  "/plans",
  validate(pagerPlanSchema),
  statisticsController.getPlans
);

export default router;
