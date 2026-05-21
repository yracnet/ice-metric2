import express from "express";
import { Handler14 } from "./Handler14";

export const app14 = express();
const handler14Instance = new Handler14();
app14.get("/api/case14", handler14Instance.handle);
