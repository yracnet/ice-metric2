import Express from "express";
import { mw2 } from "./mw19";
import { handler2 } from "./handler19";
import { doConfig1 } from "./config19";
import * as c from "./config19a";
import { mw19b } from "./mw19b";
import { service19a } from "./Service19a";


export const app02 = Express();
doConfig1(app02);
app02.get("/api/case2", mw2, handler2);
app02.use(mw19b);

app02.get("/api/case2/c1", service19a.logMiddleware2);
app02.get("/api/case2/c2", mw2, service19a.logMiddleware2);
app02.get("/api/case2/c3", [mw2, service19a.logMiddleware2]);
app02.get("/api/case2/c4", mw2, [mw2, service19a.logMiddleware2]);
c.doConfig2(app02);
