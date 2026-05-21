
// Files Imports
import Express from "express";
import API_000 from "./GET.js";
import API_001 from "./POST.js";
import API_002 from "./PUT.js";
import API_003 from "./DELETE.js";
import * as c from "./configure";

export const handler = Express();
c.handlerBefore?.(handler);
handler.get("/v1/", API_000);
handler.post("/v1/", API_001);
handler.put("/v1/id", API_002);
handler.delete("/v1/:id", API_003);
c.handlerAfter?.(handler);
