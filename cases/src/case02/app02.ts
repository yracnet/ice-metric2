import express from "express";
import { mw2 } from "./mw2";
import { handler2 } from "./handler2";

export const app02 = express();
app02.get("/api/case2", mw2, handler2);
