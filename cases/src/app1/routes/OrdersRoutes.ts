import { Router } from "express";
import { withAuthorization } from "../middleware/withAuthorization";
import { withValidatePayload } from "../middleware/withValidatePayload";
import { OrdersController } from "../controllers/OrdersController";

const _ctrl = new OrdersController();

export const ordersRouter = Router();
ordersRouter.get(
    "/",
    withAuthorization(["admin", "member"]),
    withValidatePayload({ query: {} }),
    _ctrl.findOrders
);
