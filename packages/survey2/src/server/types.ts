import type { NextFunction, Request, Response } from "express";

export type ApiFunction = (req: Request, res: Response, next: NextFunction) => void;