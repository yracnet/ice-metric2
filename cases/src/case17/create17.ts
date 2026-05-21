import { Request, Response, NextFunction } from "express";

export const createValidator17 = (params: any) => {
    return (req: Request, res: Response, next: NextFunction) => {
        console.log("Case 2: Middleware");
        next();
    };
}

