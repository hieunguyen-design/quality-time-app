import express from 'express';
import cors from 'cors';
import routes from './routes';

const app = express();

const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
app.use(cors({
  origin: clientUrl,
  credentials: true
}));

app.use(express.json());

// API Routes
app.use('/api', routes);

export default app;
