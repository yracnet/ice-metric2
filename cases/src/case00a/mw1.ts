import { Request, Response, NextFunction } from "express";

export const mw0x = (req: Request, res: Response, next: NextFunction) => {
    next();
};
