import express from "express";
import { handler1 } from "./handler1";
import handler2, { handler2a, middleware2a } from "./handler2";
import handler3, { handler3a, middleware3a, validate3a, logger3c } from "./handler3";
import handler4 from "./handler4";
import handler5 from "./handler5";

export const app01 = express();
app01.get("/api", handler1);
app01.get("/api/v1/nn", handler2);
app01.get("/api/v1/ok", middleware2a, handler2a);
app01.get("/api/v2/nn", validate3a, handler3, logger3c);
app01.get("/api/v2/ok", validate3a, middleware3a, handler3a, logger3c);
app01.get("/api/v3/nn", handler4);
app01.get("/api/v3/ok", (req, res) => { res.json({}); });
app01.get("/api/v4/nn", handler5);
app01.get("/api/v4/ok", (req, res, next) => { next(); }, (req, res) => { res.json({}); });
