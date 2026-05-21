import { Request, Response, NextFunction } from "express";

export const createMiddleware10 = () => {
    return (req: Request, res: Response, next: NextFunction) => {
        console.log("Case 10: Middleware from HOF");
        next();
    };
};
