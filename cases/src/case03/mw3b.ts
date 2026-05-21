import { Request, Response, NextFunction } from "express";

export const mw3b = (req: Request, res: Response, next: NextFunction) => {
    console.log("Case 3: Middleware B");
    next();
};
