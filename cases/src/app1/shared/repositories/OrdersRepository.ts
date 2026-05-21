import { OrderModel } from "../models/OrderModel";

export class OrdersRepository {
    getOrderByFilter(filter: object): OrderModel[] {
        return [{ id: "ord-1", customerId: "cust-1", items: ["item-1"], status: "active" }];
    }
}
