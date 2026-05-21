import cors from 'cors';
import swaggerUi from "swagger-ui-express";
import helmet from 'helmet';
import express from 'express';

export const serverBefore = (server) => {
    server.use(express.json());
    server.use(express.urlencoded({ extended: true }));
};

