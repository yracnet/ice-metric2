import { Request, Response, NextFunction } from "express";
import { Service15 } from "./Service15";

const service15 = new Service15();

export const mw15 = (req: Request, res: Response, next: NextFunction) => {
    service15.logMiddleware(req.method, req.path);
    next();
};
