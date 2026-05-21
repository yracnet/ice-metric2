import express, { Express } from "express";

import { handler17 } from "./handler17";
import { createValidator17 } from "./create17";
import { paraM17A, paraM17B } from "./param17";

export const app17 = express();
app17.get("/case17", createValidator17({
    p1: paraM17A(),
    p2: paraM17B(),
}), handler17);
