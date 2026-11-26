require('dotenv').config({ quiet: true });

const required = ['MONGODB_URI', 'JWT_SECRET', 'CORS_ORIGIN'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  // Fail fast instead of running with insecure defaults
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

const int = (value, fallback) => {
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
};

const corsOrigins = process.env.CORS_ORIGIN.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (corsOrigins.includes('*')) {
  throw new Error('CORS_ORIGIN must list the frontend origin(s); a wildcard is not allowed');
}

module.exports = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: int(process.env.PORT, 5000),
  MONGODB_URI: process.env.MONGODB_URI,
  DB_NAME: 'comp3123_assignment2',
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h',
  BCRYPT_SALT_ROUNDS: int(process.env.BCRYPT_SALT_ROUNDS, 10),
  CORS_ORIGINS: corsOrigins,
  // Number of reverse proxies in front of the API (0 when the browser talks to it directly)
  TRUST_PROXY: int(process.env.TRUST_PROXY, 0),
  AUTH_RATE_LIMIT_MAX: int(process.env.AUTH_RATE_LIMIT_MAX, 10),
  AUTH_RATE_LIMIT_WINDOW_MIN: int(process.env.AUTH_RATE_LIMIT_WINDOW_MIN, 15),
  API_RATE_LIMIT_MAX: int(process.env.API_RATE_LIMIT_MAX, 500),
  API_RATE_LIMIT_WINDOW_MIN: int(process.env.API_RATE_LIMIT_WINDOW_MIN, 15),
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
  MAX_UPLOAD_MB: int(process.env.MAX_UPLOAD_MB, 2),
  LOG_DIR: process.env.LOG_DIR || 'logs',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
};
