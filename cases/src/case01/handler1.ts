import { Request, Response } from "express";
import { Service1 } from "./Service1";

const service1 = new Service1();

export const handler1 = (req: Request, res: Response) => {
    const data = service1.getData();
    res.json({ case: 1, ...data });
};
