import express from "express";
import { createMiddleware7 } from "./createMiddleware7";
import { handler7 } from "./handler7";

export const app07 = express();
app07.get("/api/case7", createMiddleware7(), handler7);
