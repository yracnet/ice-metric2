import { Request, Response, NextFunction } from "express";

export const mw2 = (req: Request, res: Response, next: NextFunction) => {
    console.log("Case 2: Middleware");
    next();
};
