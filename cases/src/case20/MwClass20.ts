import { Request, Response, NextFunction } from "express";
import { logError } from "./log20";

// middleware from class instance — method→fn: check calls logError
export class MwClass20 {
    check = (req: Request, res: Response, next: NextFunction) => {
        if (!req.headers["x-token"]) {
            logError("missing token");
            res.status(401).json({ error: "no token" });
            return;
        }
        next();
    };
}

export const mwInst = new MwClass20();
