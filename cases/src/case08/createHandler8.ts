import { Request, Response } from "express";

export const createHandler8 = () => {
    return (req: Request, res: Response) => {
        res.json({ case: 8 });
    };
};
