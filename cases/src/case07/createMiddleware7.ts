import { Request, Response, NextFunction } from "express";

export const createMiddleware7 = () => {
    return (req: Request, res: Response, next: NextFunction) => {
        console.log("Case 7: HOF middleware");
        next();
    };
};
