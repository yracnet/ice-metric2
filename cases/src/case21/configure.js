import cors from 'cors';
import swaggerUi from "swagger-ui-express";
import helmet from 'helmet';
import express from 'express';

export const serverBefore = (server) => {

    // From: src-old/app.ts Line 27
    server.disable('x-powered-by');
    // From: src-old/app.ts Lines 29-30
    server.set('trust proxy', 1);
    // From: src-old/app.ts Line 21
    // server.use(httpLogger);
    // From: src-old/app.ts Lines 25-26, 32
    const isProduction = process.env.NODE_ENV === 'production';
    const allowedDomains = process.env.ALLOWED_DOMAINS?.split(',') || [];
    console.log(">>>", allowedDomains);
    const allowedOrigins = isProduction ? allowedDomains : ['*'];
    // From: src-old/app.ts Lines 34-50
    server.use(cors({
        origin: (origin, cb) => {
            if (!origin) return cb(null, true); // curl/Postman
            if (allowedOrigins.includes('*')) {
                return cb(null, true); // only if credentials:false
            }
            if (
                allowedDomains.includes(origin) ||
                allowedDomains.includes(new URL(origin).hostname)
            ) {
                return cb(null, true);
            }

            return cb(new Error("Not allowed by CORS"));
        },
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: isProduction,
    }));
    // From: src-old/app.ts Lines 52-56
    server.use(helmet({
        crossOriginResourcePolicy: { policy: "same-origin" },
        contentSecurityPolicy: false, // Configure CSP as needed
    }));
    // From: src-old/app.ts Lines 58-59
    server.use(express.json());
    server.use(express.urlencoded({ extended: true }));
};

export const viteServerBefore = serverBefore;


export const serverAfter = (server) => {
    server.get('/', (req, res) => {
        req.log.info('Handling GET request for /');
        res.status(200).send('Welcome to the SBC Backend API!');
    });
    server.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
}

export const vireServerAfter = (server) => {
    server.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));
}
