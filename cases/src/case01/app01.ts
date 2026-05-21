import express from "express";
import { handler1 } from "./handler1";

export const app01 = express();
app01.get("/api/case1", handler1);
