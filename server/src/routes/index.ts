import { Router } from 'express';
import { getDatabaseStatus } from '../config/db';
import stickersRouter from './stickers';
import stickerPlacementsRouter from './stickerPlacements';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  const dbStatus = getDatabaseStatus();
  const isHealthy = dbStatus.isConnected;

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    service: 'quality-time-server',
    database: {
      status: dbStatus.status,
      connected: dbStatus.isConnected,
      readyState: dbStatus.readyState
    }
  });
});

// Custom Emoji Stickers & Placements
router.use('/stickers', stickersRouter);
router.use('/sticker-placements', stickerPlacementsRouter);

export default router;
