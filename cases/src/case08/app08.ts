import express from "express";
import { createHandler8 } from "./createHandler8";

export const app08 = express();
app08.get("/api/case8", createHandler8());
