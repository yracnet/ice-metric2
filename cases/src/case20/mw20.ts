import { Request, Response, NextFunction } from "express";
import { logInfo } from "./log20";

// plain middleware — fn→fn: calls logInfo
export const mw20 = (req: Request, res: Response, next: NextFunction) => {
    logInfo(`${req.method} ${req.path}`);
    next();
};
