import express from "express";
import * as configure from "./configure";
import { handler } from "./handler";
var main = () => {
    const server = express();
    configure.serverBefore?.(server);
    server.use("/api", handler);
    configure.serverAfter?.(server);
};
main();
