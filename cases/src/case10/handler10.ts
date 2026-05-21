import { Request, Response } from "express";

export const handler10 = (req: Request, res: Response) => {
    res.json({ case: 10 });
};
