import { Request, Response, NextFunction } from "express";

export const mw3a = (req: Request, res: Response, next: NextFunction) => {
    console.log("Case 3: Middleware A");
    next();
};
