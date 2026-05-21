import { Request, Response, NextFunction } from "express";

export const mw9 = (req: Request, res: Response, next: NextFunction) => {
    console.log("Case 9: Middleware");
    next();
};
