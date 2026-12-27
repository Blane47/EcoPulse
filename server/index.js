const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
require('dotenv').config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const binRoutes = require('./routes/bins');
const collectorRoutes = require('./routes/collectors');
const activityRoutes = require('./routes/activity');
const reportRoutes = require('./routes/reports');
const scheduleRoutes = require('./routes/schedule');
const chatRoutes = require('./routes/chat');
const communityRoutes = require('./routes/community');
const announcementRoutes = require('./routes/announcements');
const applicationRoutes = require('./routes/applications');
const notificationRoutes = require('./routes/notifications');
const userRoutes = require('./routes/users');
const searchRoutes = require('./routes/search');
const leaveRoutes = require('./routes/leave');
const operatorRoutes = require('./routes/operators');
const pickupRoutes = require('./routes/pickups');
const { startLeaveScheduler } = require('./utils/leaveStatus');

const app = express();

// App Runner (and CloudFront) sit in front of the API, so trust one proxy hop for req.ip
app.set('trust proxy', 1);

// Security headers. The API serves JSON only; CORP is relaxed because the dashboard
// and apps call it from other origins.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS_ORIGINS (comma-separated, e.g. the dashboard's CloudFront URL) limits which
// websites may call the API. Unset = allow any, for local development. The phone apps
// are not browsers, so CORS never applies to them.
const corsOrigins = (process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors(corsOrigins.length ? { origin: corsOrigins } : undefined));
app.use(express.json({ limit: '10mb' }));

// Slow down password guessing: 10 failed sign-ins per account per IP per 15 minutes.
// Successful sign-ins don't count, so normal use is never blocked.
const signInLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.SIGNIN_FAILURE_LIMIT) || 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${String(req.body?.email || '').trim().toLowerCase()}`,
  message: { message: 'Too many failed sign-in attempts. Wait 15 minutes and try again.' },
});
app.use(['/api/auth/login', '/api/auth/collector-login', '/api/operators/login'], signInLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/bins', binRoutes);
app.use('/api/collectors', collectorRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/schedule', scheduleRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/leave', leaveRoutes);
app.use('/api/operators', operatorRoutes);
app.use('/api/pickups', pickupRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const start = async () => {
  // Every sign-in would fail without it, so stop here with a clear message instead
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is not set. Copy server/.env.example to server/.env and fill it in.');
    process.exit(1);
  }
  await connectDB();
  startLeaveScheduler();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoPulse server running on http://0.0.0.0:${PORT}`);
  });
};

start();
