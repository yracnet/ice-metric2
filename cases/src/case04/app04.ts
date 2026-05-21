import express from "express";
import { handler4 } from "./handler4";

export const app04 = express();
app04.get("/api/case4/:id", handler4);
