import Express from "express";
import { doConfig } from "./config20";
import { mw20 } from "./mw20";
import { createMw20 } from "./mwHof20";
import { mwInst } from "./MwClass20";
import { handler20 } from "./handler20";
import { ctrl20 } from "./ctrl20";
import { ctrlInst } from "./CtrlClass20";

export const app20 = Express();

// // config registers a route (fn registers handlers)
// doConfig(app20);

// // a) global plain middleware
// app20.use(mw20);

// // b) plain handler
// app20.get("/v0/items/:id", handler20);

// // c) HOF middleware + plain handler
// app20.get("/v1/:id", createMw20("v1"), handler20);

// // d) array [mw, handler]
// app20.get("/v2/:id", [mw20, handler20]);

// // e) mw + array [mw, handler]
// app20.get("/v3/:id", createMw20("v3"), [mw20, handler20]);

// // f) class instance arrow-property as middleware + object-ctrl handler
// app20.get("/v4/items", mwInst.check, ctrl20.get);

// g) array with class-instance mw + object-ctrl handler
//app20.post("/v5/items", [mwInst.check, ctrl20.create]);
app20.get("/v5/items", [mwInst.check]);

// // h) class-ctrl arrow-property as handler
// app20.post("/v6/items", ctrlInst.create);
// app20.get("/v6/items/:id", ctrlInst.get);

// // i) HOF mw + class-ctrl handler
// app20.get("/v7/items", createMw20("v2"), ctrlInst.get);

// // j) mw + array [HOF mw, class-ctrl handler]
// app20.post("/v8/create", mwInst.check, [createMw20("create"), ctrlInst.create]);
