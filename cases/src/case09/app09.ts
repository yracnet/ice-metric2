import express from "express";
import { mw9 } from "./mw9";
import { createMiddleware9 } from "./createMiddleware9";
import { handler9 } from "./handler9";

export const app09 = express();
app09.get("/api/case9", mw9, createMiddleware9(), handler9);
