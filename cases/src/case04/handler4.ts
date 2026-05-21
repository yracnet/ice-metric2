import { Request, Response } from "express";

export const handler4 = (req: Request, res: Response) => {
    res.json({ case: 4, id: req.params.id });
};
