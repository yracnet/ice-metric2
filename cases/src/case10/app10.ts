import express from "express";
import { createMiddleware10 } from "./createMiddleware10";
import { handler10 } from "./handler10";

export const app10 = express();
const mw10 = createMiddleware10();
app10.get("/api/case10", mw10, handler10);
