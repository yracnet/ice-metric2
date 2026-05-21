import { Request, Response } from "express";

export class Handler14 {
    handle = (req: Request, res: Response) => {
        res.json({ case: 14, handler: "class property" });
    };
}

