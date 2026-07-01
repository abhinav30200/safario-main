import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import dns from 'dns';

// Fix Node.js DNS resolution issues on Windows for MongoDB SRV records
dns.setServers(['8.8.8.8', '8.8.4.4']);

// Route imports
import tripRoutes from './routes/tripRoutes.js';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import communityRoutes from './routes/communityRoutes.js';
import { seedAdmin } from './utils/seedAdmin.js';
import expenseRoutes from './routes/expenseRoutes.js';

// Load environment variables
dotenv.config();

const app = express();

// ============================================
// MIDDLEWARE
// ============================================

// CORS Configuration - Allow frontend to communicate
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body Parser Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// ============================================
// DATABASE CONNECTION
// ============================================

const connectDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ MongoDB Connected Successfully');
    // Seed admin account
    await seedAdmin();
  } catch (error) {
    console.error('❌ Database Connection Failed:', error.message);
    process.exit(1);
  }
};

connectDatabase();

// ============================================
// ROOT ROUTE
// ============================================

app.get('/', (req, res) => {
  res.json({
    message: '🎯 Safario Backend - Smart Student Trip Planner',
    version: '2.0.0',
    status: 'Running',
    endpoints: {
      auth: {
        signup: 'POST /api/auth/register',
        login: 'POST /api/auth/login'
      },
      trips: {
        createTrip: 'POST /api/trip/create (auth required)',
        getUserTrips: 'GET /api/trip/my (auth required)',
        getAllTrips: 'GET /api/trip/all',
        getTripById: 'GET /api/trip/:id',
        deleteTrip: 'DELETE /api/trip/:id (auth required)'
      },
      admin: {
        dashboard: 'GET /api/admin/dashboard (admin only)',
        users: 'GET /api/admin/users (admin only)',
        trips: 'GET /api/admin/trips (admin only)',
        analytics: 'GET /api/admin/analytics (admin only)',
        deleteUser: 'DELETE /api/admin/users/:id (admin only)',
        deleteTrip: 'DELETE /api/admin/trips/:id (admin only)'
      }
    }
  });
});

// ============================================
// API ROUTES
// ============================================

app.use('/api/auth', authRoutes);
app.use('/api/trip', tripRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/expenses', expenseRoutes);

// ============================================
// ERROR HANDLING MIDDLEWARE
// ============================================

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err);

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// ============================================
// SERVER STARTUP
// ============================================

const PORT = process.env.PORT || 5000;

if (!process.env.AWS_LAMBDA_FUNCTION_NAME) {
  app.listen(PORT, () => {
    console.log(`
  ╔═══════════════════════════════════════════════╗
  ║     🎯 SAFARIO BACKEND RUNNING                ║
  ║     Port: ${PORT}                              ║
  ║     Environment: ${process.env.NODE_ENV || 'development'}       ║
  ║     API Base: http://localhost:${PORT}         ║
  ╚═══════════════════════════════════════════════╝
    `);
  });
}

export default app;