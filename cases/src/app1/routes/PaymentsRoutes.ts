import { Router } from "express";
import { withAuthorization } from "../middleware/withAuthorization";
import { processPaymentHandler } from "../handlers/ProcessPaymentHandler";

export const paymentsRouter = Router();
paymentsRouter.get(
    "/:id",
    withAuthorization(["admin"]),
    processPaymentHandler
);
