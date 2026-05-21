import { Request, Response } from "express";
import { Service20 } from "./Service20";

// fn→method: each arrow fn in the object calls svc methods
const svc = new Service20();

export const ctrl20 = {
    create: (req: Request, res: Response) => {
        const result = svc.create("1", req.body?.email, req.body?.name);
        res.json(result);
    },
    get: (req: Request, res: Response) => {
        const result = svc.get(req.params.id ?? "0");
        res.json(result);
    },
};
