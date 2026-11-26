const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const { CORS_ORIGINS, TRUST_PROXY, UPLOAD_DIR } = require('./config/env');
const requestLogger = require('./middleware/requestLogger');
const ensureDb = require('./middleware/ensureDb');
const { apiLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const healthRoutes = require('./routes/healthRoutes');
const userRoutes = require('./routes/userRoutes');
const employeeRoutes = require('./routes/employeeRoutes');

const app = express();

app.set('trust proxy', TRUST_PROXY);
app.disable('x-powered-by');

app.use(helmet());

// Only the configured frontend origin(s) may call the API from a browser.
// Requests from other origins get no CORS headers, so the browser blocks them.
app.use(
  cors({
    origin: CORS_ORIGINS,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['RateLimit', 'RateLimit-Policy', 'Retry-After'],
    maxAge: 600,
  })
);

app.use(requestLogger);
app.use(express.json({ limit: '10kb' }));

app.get('/', (_req, res) =>
  res.json({
    status: true,
    message: 'COMP3123 Assignment 2 API',
    endpoints: ['/health', '/api/v1/user/signup', '/api/v1/user/login', '/api/v1/emp/employees', '/api/v1/emp/employees/search'],
  })
);
app.use('/health', healthRoutes);

// Uploaded profile pictures. Helmet's default Cross-Origin-Resource-Policy
// (same-origin) would stop the React app on another origin from showing them,
// so it is relaxed for this path only. Files are served as static data
// (never executed), dotfiles are refused and directory listing is off.
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(path.resolve(UPLOAD_DIR), { index: false, dotfiles: 'deny', fallthrough: true, maxAge: '1h' })
);

app.use('/api', apiLimiter, ensureDb);
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/emp', employeeRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
