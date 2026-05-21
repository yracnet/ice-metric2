import express from "express";
const errorHandler = (err, req, res, next) => {
    if (err instanceof Error) {
        res.writeHead(403, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
    } else {
        next(err);
    }
};

export const viteServerBefore = (server, viteServer) => {
    server.use(express.json());
    server.use(express.urlencoded({ extended: true }));
};

export const viteServerAfter = (server, viteServer) => {
    server.use(errorHandler);
};

export const serverBefore = (server) => {
    server.use(express.json());
    server.use(express.urlencoded({ extended: true }));
};

export const serverAfter = (server) => {
    server.use(errorHandler);
};