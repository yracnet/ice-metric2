import { Request, Response } from "express";

export const handler3 = (req: Request, res: Response) => {
    res.json({ case: 3 });
};
