import { Request, Response } from "express";
import { Service20 } from "./Service20";

// standalone handler — fn→method: calls svc.get
const svc = new Service20();

export const handler20 = (req: Request, res: Response) => {
    const data = svc.get(req.params.id ?? "0");
    res.json({ case: 20, data });
};
