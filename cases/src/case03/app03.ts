import express from "express";
import { mw3a } from "./mw3a";
import { mw3b } from "./mw3b";
import { handler3 } from "./handler3";

export const app03 = express();
app03.get("/api/case3", mw3a, mw3b, handler3);
