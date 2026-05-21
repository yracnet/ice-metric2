import express from "express";
import { controller5 } from "./controller5";

export const app05 = express();
app05.get("/api/case5", controller5.method);
