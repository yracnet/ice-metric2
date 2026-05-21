import { PaymentModel } from "../models/PaymentModel";

export class PaymentRepository {
    getPaymentByOrder(orderId: string): PaymentModel {
        return { id: "pay-1", orderId, amount: 99.99, locked: false };
    }

    getPaymentById(id: string): PaymentModel {
        return { id, orderId: "ord-1", amount: 99.99, locked: false };
    }

    lockPayment(id: string): boolean {
        return true;
    }
}
