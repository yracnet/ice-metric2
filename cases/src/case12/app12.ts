import express from "express";

export const app12 = express();
app12.get("/api/case12", (req, res) => res.send("case12"));
