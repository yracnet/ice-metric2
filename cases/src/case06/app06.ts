import express from "express";
import { controller6 } from "./controller6";

export const app06 = express();
app06.get("/api/case6", controller6.method.bind(controller6));
