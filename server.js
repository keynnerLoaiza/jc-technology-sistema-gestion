// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const session = require('express-session');
const { securityHeaders, createRateLimiter, sanitizeInput } = require('./middleware/security');
const logger = require('./utils/logger');
const ErrorHandler = require('./middleware/errorHandler');

// Unified routes
const apiRoutes = require('./backend/routes/index');

const app = express();
const PORT = process.env.PORT || 3001;

// Crear uploads/ si no existe
const UPLOAD_DIR = path.join(__dirname, 'backend', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  try {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    console.log('📁 Directorio uploads creado');
  } catch (error) {
    console.error('❌ Error creando directorio uploads:', error.message);
    process.exit(1);
  }
}

// Security middlewares
app.use(securityHeaders);
app.use(createRateLimiter());
app.use(sanitizeInput);

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: parseInt(process.env.SESSION_TIMEOUT) || 3600000
  }
}));

// CORS configuration segura
const allowedOrigins = process.env.CORS_ORIGIN ? 
  process.env.CORS_ORIGIN.split(',') : 
  ['http://localhost:3000', 'http://localhost:5500', 'http://127.0.0.1:5500'];

const corsOptions = {
  origin: (origin, callback) => {
    // Permitir requests sin origin (como Postman, aplicaciones móviles, etc.)
    if (!origin) return callback(null, true);
    
    // Permitir localhost en cualquier puerto para desarrollo
    if (origin.includes('localhost') || origin.includes('127.0.0.1') || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(null, true); // Permitir temporalmente para debugging
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token']
};

app.use(cors(corsOptions));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static uploads
app.use('/uploads', express.static(UPLOAD_DIR));

// All API routes
app.use('/api', apiRoutes);

app.get('/', (req, res) => res.json({ message: 'mi-backend API funcionando' }));

// Endpoint de prueba
app.get('/test', async (req, res) => {
  try {
    const dataService = require('./backend/config/dataService');
    const connectionTest = await dataService.testConnection();
    
    res.json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      message: 'Servidor funcionando correctamente',
      database: connectionTest ? 'Conectado' : 'Modo Mock',
      endpoints: {
        projects: '/api/projects',
        tasks: '/api/tasks', 
        users: '/api/users',
        companies: '/api/companies'
      }
    });
  } catch (error) {
    res.json({ 
      status: 'OK', 
      timestamp: new Date().toISOString(),
      message: 'Servidor funcionando en modo mock',
      database: 'Mock Data',
      error: error.message
    });
  }
});

// Ruta no encontrada
app.use(ErrorHandler.notFound);

// Manejo global de errores
app.use(ErrorHandler.handle);

// Manejo de errores no capturados
process.on('uncaughtException', (error) => {
  logger.error('Excepción no capturada:', { error: error.message, stack: error.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Promesa rechazada no manejada:', { reason, promise });
});

const server = app.listen(PORT, () => {
  logger.info(`Servidor iniciado en puerto ${PORT}`, {
    port: PORT,
    env: process.env.NODE_ENV || 'development',
    pid: process.pid
  });
  console.log(`✅ J&C Technology Backend corriendo en http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM recibido, cerrando servidor...');
  server.close(() => {
    logger.info('Servidor cerrado correctamente');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT recibido, cerrando servidor...');
  server.close(() => {
    logger.info('Servidor cerrado correctamente');
    process.exit(0);
  });
});

module.exports = app;
