import express from "express";
import { createHandler11 } from "./createHandler11";

export const app11 = express();
const handler11 = createHandler11();
app11.get("/api/case11", handler11);
