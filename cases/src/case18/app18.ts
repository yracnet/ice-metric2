import express from "express";
import { service18a } from "./service18";
import { handler18B } from "./handler18";
import type { NextFunction, Request, Response } from "express";

export const app18 = express();

const validateToken = (req: Request, res: Response, next: NextFunction) => {
    next();
};

app18.get("/api/case18B", validateToken, handler18B);
app18.get("/api/case18A", validateToken, service18a.methodA1);
