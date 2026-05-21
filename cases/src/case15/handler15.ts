import { Request, Response } from "express";
import { Service15Handler } from "./Service15Handler";

const service15 = new Service15Handler();

export const handler15 = (req: Request, res: Response) => {
    const data = service15.getData();
    res.json({ case: 15, ...data });
};
