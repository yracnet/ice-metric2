import express, { Application } from 'express';
import routes from './api';

const app: Application = express();

// API Routes
app.use('/api/v1', routes);

export default app;
