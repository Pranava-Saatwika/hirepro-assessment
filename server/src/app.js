import express from 'express';
import cors from 'cors';
import { candidatesRouter } from './routes/candidates.js';
import { statsRouter } from './routes/stats.js';

export function createApp({ clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173' } = {}) {
  const app = express();
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'HirePro API' }));
  app.use('/api/candidates', candidatesRouter);
  app.use('/api/stats', statsRouter);

  app.use((req, res) => res.status(404).json({ message: `Route ${req.method} ${req.path} was not found.` }));
  app.use((error, _req, res, _next) => {
    if (error?.code === 11000) return res.status(409).json({ message: 'A candidate with this email already exists.' });
    if (error?.name === 'ValidationError') {
      const errors = Object.fromEntries(Object.entries(error.errors).map(([key, value]) => [key, value.message]));
      return res.status(400).json({ message: 'Please check the highlighted fields.', errors });
    }
    if (error?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Request body must be valid JSON.' });
    if (error?.type === 'entity.too.large') return res.status(413).json({ message: 'Request body is too large.' });
    console.error(error);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });
  return app;
}
