import { Request, Response } from "express";
import { parseToXML } from "../utils/parseToXML";
import { parseToYml } from "../utils/parseToYml";
import { OrdersService } from "../shared/services/OrdersService";

const _ordersService = new OrdersService();

export class OrdersController {
    findOrders(req: Request, res: Response) {
        const orderId = (req.query.orderId as string) ?? "ord-1";
        const { orders, items, payment } = _ordersService.findOrders(req.query, orderId);
        const xml = parseToXML({ orders, items, payment });
        const yml = parseToYml({ totalOrders: orders.length, paymentId: payment.id });
        res.json({ orders, items, payment, xml, yml });
    }
}
