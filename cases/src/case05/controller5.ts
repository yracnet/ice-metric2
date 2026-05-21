import { Request, Response } from "express";

export const controller5 = {
    method: (req: Request, res: Response) => {
        res.json({ case: 5 });
    }
};
