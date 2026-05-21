import { Request, Response } from "express";

export const handler2 = (req: Request, res: Response) => {
    res.json({ case: 2 });
};
