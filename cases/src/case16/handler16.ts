import { Request, Response } from "express";
import { Service16 } from "./Service16";

const service16 = new Service16();

export const handler16b = (req: Request, res: Response) => {
    res.json({ case: "16b" });
};

export const handler16a = (req: Request, res: Response) => {
    const data = service16.getData();
    res.json({ case: "16a", ...data });
};
