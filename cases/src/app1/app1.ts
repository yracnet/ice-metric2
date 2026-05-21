import express, { Router } from "express";
import { withAuthentication } from "./middleware/withAuthentication";
import { ordersRouter } from "./routes/OrdersRoutes";
import { paymentsRouter } from "./routes/PaymentsRoutes";

const mainRouter = Router();
mainRouter.use("/api/orders", ordersRouter);
mainRouter.use("/api/payments", paymentsRouter);

export const app1 = express();
app1.use(withAuthentication("Bearer"), mainRouter);

