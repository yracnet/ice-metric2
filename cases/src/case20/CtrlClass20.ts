import { Request, Response } from "express";
import { Service20 } from "./Service20";
import { logInfo } from "./log20";

// method→method (same class): create calls this.handleCreate
// method→fn: create calls logInfo
// method→method (cross-class): handleCreate calls svc.create; get calls svc.get

const svc = new Service20();

export class CtrlClass20 {
    create = (req: Request, res: Response) => {
        logInfo("ctrl create");
        const result = this.handleCreate(req.body);
        res.json(result);
    };

    private handleCreate(body: any) {
        return svc.create("2", body?.email, body?.name);
    }

    get = (req: Request, res: Response) => {
        const result = svc.get(req.params.id ?? "0");
        res.json(result);
    };
}

export const ctrlInst = new CtrlClass20();
