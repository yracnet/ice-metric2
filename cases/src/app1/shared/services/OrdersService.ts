import { OrdersRepository } from "../repositories/OrdersRepository";
import { ItemRepository } from "../repositories/ItemRepository";
import { PaymentRepository } from "../repositories/PaymentRepository";


export class OrdersService {
    private _ordersRepo = new OrdersRepository();
    private _itemRepo = new ItemRepository();
    private _paymentRepo = new PaymentRepository();
    findOrders(filter: object, orderId: string) {
        const orders = this._ordersRepo.getOrderByFilter(filter);
        const items = this._itemRepo.getListByOrderId(orderId);
        const payment = this._paymentRepo.getPaymentByOrder(orderId);
        return { orders, items, payment };
    }
}
