import { Request, Response, NextFunction } from "express";

export const mw0 = (req: Request, res: Response, next: NextFunction) => {
    next();
};
