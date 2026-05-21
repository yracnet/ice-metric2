import { Request, Response, NextFunction } from "express";
import { Service0 } from "./Service0";
import Default0 from "./Default0";

const service0 = new Service0();

export const mw0 = (req: Request, res: Response, next: NextFunction) => {
    service0.logMiddleware(req.method, req.path);
    Default0();
    next();
};
