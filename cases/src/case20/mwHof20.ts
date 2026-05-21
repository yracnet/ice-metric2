import { Request, Response, NextFunction } from "express";
import { logInfo } from "./log20";

// HOF middleware factory — returns a middleware fn; inner fn→fn: calls logInfo
export const createMw20 = (tag: string) => {
    return (req: Request, res: Response, next: NextFunction) => {
        logInfo(`[${tag}] ${req.method} ${req.path}`);
        next();
    };
};
