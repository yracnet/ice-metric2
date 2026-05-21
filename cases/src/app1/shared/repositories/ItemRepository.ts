import { InventoryModel } from "../models/InventoryModel";

export class ItemRepository {
    getListByOrderId(orderId: string): InventoryModel[] {
        return [{ itemId: "item-1", name: "Widget", stock: 10 }];
    }
}
