import { Request, Response, NextFunction } from "express";
import { Service19b } from "./Service19b";

const service0 = new Service19b();

export const mw19b = (req: Request, res: Response, next: NextFunction) => {
    service0.logMiddleware(req.method, req.path);
    next();
};
