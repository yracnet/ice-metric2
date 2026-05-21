import express from "express";
//@ts-ignore
import cors from "cors"
import { handler1 } from "./handler1";

export const app01 = express();
app01.use("/api/json", express.json());
app01.use("/api/cors", cors());
app01.get("/api/case1", handler1);
