import express from "express";
import { mw15 } from "./mw15";
import { handler15 } from "./handler15";

export const app15 = express();
app15.use("/api/case15", mw15, (req, res, next) => { next() }, handler15);
