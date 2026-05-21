
// Files Imports
import Express from "express";
import API_000 from "./GET.js";
import * as c from "./configure.js";

export const handler = Express();
c.handlerBefore?.(handler);
handler.get("/v1/", API_000);
c.handlerAfter?.(handler);
