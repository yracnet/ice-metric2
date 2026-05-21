import express, { Request, Response } from "express";
import { mw0 } from "../case00/mw0";
import { handler1 } from "../case01/handler1";
import { handler2 } from "../case02/handler2";
import { mw2 } from "../case02/mw2";
import { mw3a } from "../case03/mw3a";
import { mw3b } from "../case03/mw3b";
import { handler3 } from "../case03/handler3";
import { handler4 } from "../case04/handler4";
import { controller5 } from "../case05/controller5";
import { controller6 } from "../case06/controller6";
import { createMiddleware7 } from "../case07/createMiddleware7";
import { handler7 } from "../case07/handler7";
import { createHandler8 } from "../case08/createHandler8";
import { mw9 } from "../case09/mw9";
import { createMiddleware9 } from "../case09/createMiddleware9";
import { handler9 } from "../case09/handler9";
import { createMiddleware10 } from "../case10/createMiddleware10";
import { handler10 } from "../case10/handler10";
import { createHandler11 } from "../case11/createHandler11";
import { Handler14 } from "../case14/Handler14";
import { mw15 } from "../case15/mw15";
import { handler15 } from "../case15/handler15";
import { router16 } from "../case16/router16";
import { createValidator17 } from "../case17/create17";
import { paraM17A, paraM17B } from "../case17/param17";
import { handler17 } from "../case17/handler17";

export const app = express();

app.use(mw0);
app.get("/api/case1", handler1);
app.get("/api/case2", handler2, mw2, handler2);
app.get("/api/case3", mw3a, mw3b, handler3);
app.get("/api/case4/:id", handler4);
app.get("/api/case5", controller5.method);
app.get("/api/case6", controller6.method.bind(controller6));
app.get("/api/case7", createMiddleware7(), handler7);
app.get("/api/case8", createHandler8());
app.get("/api/case9", mw9, createMiddleware9(), handler9); const mw10 = createMiddleware10();
app.get("/api/case10", mw10, handler10); const handler11 = createHandler11();
app.get("/api/case11", handler11);
app.get("/api/case12", (req, res) => res.send("case12"));
app.get("/api/case13", (req: Request, res: Response, next) => next(), (req: Request, res: Response) => res.send("case13")); const handler14Instance = new Handler14();
app.get("/api/case14", handler14Instance.handle);
app.use("/api/case15", mw15, (req: Request, res: Response, next) => { next() }, handler15);
app.get("/api/case16", router16);
app.get("/case17", createValidator17({
    p1: paraM17A(),
    p2: paraM17B(),
}), handler17);
