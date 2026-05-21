
import { mw0 } from "./mw0";
import { mw0x as mw1 } from "./mw1";
import { Request, Response, NextFunction } from "express";

export function demo1(req: Request, res: Response, next: NextFunction) {
    mw0(req, res, next);
    mw1(req, res, next);
}

export const demo2 = (req: Request, res: Response, next: NextFunction) => {
    mw0(req, res, next);
    mw1(req, res, next);
}