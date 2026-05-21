import express from "express";
import { router16 } from "./router16";

export const app16 = express();
app16.get("/api/case16", router16);
