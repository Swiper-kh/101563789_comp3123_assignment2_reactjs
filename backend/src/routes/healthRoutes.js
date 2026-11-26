const router = require('express').Router();
const { connectDB, dbStatus } = require('../config/db');
const { DB_NAME } = require('../config/env');

// GET /health -> 200 when the API and DB are up, 503 if the DB is unreachable
router.get('/', async (_req, res) => {
  try {
    await connectDB();
  } catch (_e) {
    // reported below via dbStatus()
  }
  const database = dbStatus();
  const healthy = database === 'connected';
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    service: 'comp3123-assignment2-api',
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database: { name: DB_NAME, state: database },
  });
});

module.exports = router;
