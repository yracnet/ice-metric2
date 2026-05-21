import { Request, Response } from "express";
import { parseToXML } from "../utils/parseToXML";
import { parseToYml } from "../utils/parseToYml";
import { PaymentRepository } from "../shared/repositories/PaymentRepository";

const _paymentRepo = new PaymentRepository();

const processPaymentService = (id: string) => {
    const payment = _paymentRepo.getPaymentById(id);
    return { payment, locked: 0 };
};


export const processPaymentHandler = (req: Request, res: Response) => {
    const id = req.params.id ?? "pay-1";
    const { payment, locked } = processPaymentService(id);
    const xml = parseToXML({ payment, locked });
    const yml = parseToYml({ paymentId: id, locked: String(locked) });
    res.json({ payment, locked, xml, yml });
};
