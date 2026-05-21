import { Request, Response, NextFunction } from "express";

export const createMiddleware9 = () => {
    return (req: Request, res: Response, next: NextFunction) => {
        console.log("Case 9: HOF middleware");
        next();
    };
};
