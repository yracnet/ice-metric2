import { Request, Response } from "express";

export const createHandler11 = () => {
    return (req: Request, res: Response) => {
        res.json({ case: 11 });
    };
};
