import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';

import { isDbConnected, connectDatabase } from './config/database.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import progressRoutes from './routes/progressRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import flashcardRoutes from './routes/flashcardRoutes.js';
import learningRoutes from './routes/learningRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import codingRoutes from './routes/codingRoutes.js';
import masterAdminRoutes from './routes/masterAdminRoutes.js';

export function createApp() {
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';
  const isDeployed = isProduction || Boolean(process.env.RENDER) || Boolean(process.env.VERCEL);

  // Trust reverse proxy (Render, Vercel, Cloudflare, Nginx) immediately
  app.set('trust proxy', 1);

  // 1. Security Headers via Helmet
  app.use(
    helmet({
      contentSecurityPolicy: false, // Managed by Vite/SPA
      crossOriginEmbedderPolicy: false,
    })
  );

  // 2. Logging
  if (!isProduction) {
    app.use(morgan('dev'));
  }

  // 3. CORS Configuration
  const rawOrigins =
    process.env.ALLOWED_ORIGINS ||
    process.env.CLIENT_URL ||
    process.env.FRONTEND_URL ||
    'https://inter-view-hub.vercel.app,http://localhost:5173,http://localhost:5174';
  const allowedOrigins = rawOrigins.split(',').map((o) => o.trim().replace(/\/+$/, ''));

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. same-origin SPA, mobile apps, curl, server-to-server)
        const cleanOrigin = origin ? origin.replace(/\/+$/, '') : null;
        if (
          !cleanOrigin ||
          allowedOrigins.includes(cleanOrigin) ||
          cleanOrigin.endsWith('.vercel.app') ||
          cleanOrigin.endsWith('.onrender.com') ||
          (process.env.VERCEL_URL && cleanOrigin.includes(process.env.VERCEL_URL))
        ) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  // 4. Rate Limiting
  const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 600, // limit each IP to 600 requests per window
    standardHeaders: true,
    legacyHeaders: false,
    validate: { xForwardedForHeader: false },
    message: { success: false, error: 'Too many requests. Please slow down.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50, // limit login attempts
    standardHeaders: true,
    legacyHeaders: false,
    validate: { xForwardedForHeader: false },
    message: { success: false, error: 'Too many authentication attempts. Please try again later.' },
  });

  app.use('/api', generalLimiter);
  app.use('/api/auth', authLimiter);

  const interviewLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 180,
    standardHeaders: true,
    legacyHeaders: false,
    validate: { xForwardedForHeader: false },
    message: { success: false, error: 'Interview API rate limit reached. Please try again shortly.' },
  });
  app.use('/api/interviews', interviewLimiter);

  // 5. Body and Cookie Parsers
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());

  // 6. Session Configuration
  const sessionSecret = process.env.SESSION_SECRET || 'dev_fallback_secret_must_replace_in_production_32chars';
  const cookieName = process.env.SESSION_COOKIE_NAME || 'interview_hub_sid';

  let sessionStore;
  const mongoUri = process.env.MONGODB_URI;

  if (mongoUri && !mongoUri.includes('<username>') && !mongoUri.includes('your-mongodb-uri')) {
    sessionStore = MongoStore.create({
      mongoUrl: mongoUri,
      collectionName: 'sessions',
      ttl: 14 * 24 * 60 * 60, // 14 days
      autoRemove: 'native',
    });
  } else {
    // In-memory store fallback for dev before MongoDB Atlas URI is populated
    console.warn('⚠️ [Session] Using MemoryStore fallback. Configure MONGODB_URI for persistent sessions.');
  }

  app.use(
    session({
      name: cookieName,
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: sessionStore,
      cookie: {
        httpOnly: true,
        secure: isDeployed,
        sameSite: isDeployed ? 'none' : 'lax',
        maxAge: 14 * 24 * 60 * 60 * 1000, // 14 days
        path: '/',
      },
    })
  );

  // 7. Root & Health Check Routes
  app.get('/', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'interview-guide-backend',
      message: 'Interview Hub API is live and operational',
      docs: '/api/health',
      frontend: 'https://inter-view-hub.vercel.app',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'interview-guide-backend',
      message: 'Interview Hub API v1',
      endpoints: {
        health: '/api/health',
        auth: '/api/auth',
        users: '/api/users',
        progress: '/api/progress',
        quizzes: '/api/quizzes',
        flashcards: '/api/flashcards',
        learning: '/api/learning',
        interviews: '/api/interviews',
        coding: '/api/coding',
        masterAdmin: '/api/master-admin',
      },
    });
  });

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'interview-guide-backend',
      timestamp: new Date().toISOString(),
      databaseConnected: isDbConnected(),
      environment: process.env.NODE_ENV || 'development',
    });
  });

  // 8. API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/quizzes', quizRoutes);
  app.use('/api/flashcards', flashcardRoutes);
  app.use('/api/learning', learningRoutes);
  app.use('/api/interviews', interviewRoutes);
  app.use('/api/coding', codingRoutes);
  app.use('/api/master-admin', masterAdminRoutes);

  // 9. 404 Handlers
  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      error: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: `Route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  // 10. Centralized Error Handler
  app.use(errorHandler);

  return app;
}
