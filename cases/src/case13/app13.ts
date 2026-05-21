import express from "express";

export const app13 = express();
app13.get("/api/case13", (req, res, next) => next(), (req, res) => res.send("case13"));
