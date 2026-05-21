import express from "express";
import { mw0 } from "./mw0";
import { mw0x as mw1 } from "./mw1";

export const app00 = express();
app00.use(mw0);
app00.use(mw1);
