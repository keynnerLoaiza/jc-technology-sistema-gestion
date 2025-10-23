// backend/routes/index.js - Unified route management
const express = require('express');
const router = express.Router();
const { csrfProtection } = require('../../middleware/security');
const InputValidator = require('../../middleware/validator');

// Import controllers
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');
const proyectController = require('../controllers/proyectController');
const serviceController = require('../controllers/serviceController');
const permissionsController = require('../controllers/permissionsController');

// Auth routes with validation
router.post('/auth/login', 
  InputValidator.validateLogin,
  InputValidator.sanitizeInput,
  authController.login
);
router.post('/auth/logout', authController.logout);
router.get('/auth/verify', authController.authMiddleware, authController.verify);
router.post('/auth/change-password', 
  authController.authMiddleware,
  csrfProtection,
  authController.changePassword
);

// User routes
router.get('/users', authController.authMiddleware, userController.getAllUsers);
router.get('/users/profile', authController.authMiddleware, authController.getProfile);
router.post('/users', userController.register);
router.put('/users/:id', authController.authMiddleware, userController.updateUser);
router.delete('/users/:id', authController.authMiddleware, userController.deleteUser);

// Project routes with validation and CSRF
router.get('/projects', authController.authMiddleware, proyectController.list);
router.post('/projects', 
  authController.authMiddleware,
  csrfProtection,
  InputValidator.validateProject,
  InputValidator.sanitizeInput,
  proyectController.create
);
router.get('/projects/:id', authController.authMiddleware, proyectController.get);
router.put('/projects/:id', 
  authController.authMiddleware,
  csrfProtection,
  InputValidator.validateProject,
  InputValidator.sanitizeInput,
  proyectController.update
);
router.delete('/projects/:id', 
  authController.authMiddleware,
  csrfProtection,
  proyectController.delete
);

// Project tasks
router.post('/projects/:id/tasks', authController.authMiddleware, proyectController.addTask);
router.put('/projects/:id/tasks/:taskId', authController.authMiddleware, proyectController.updateTask);
router.delete('/projects/:id/tasks/:taskId', authController.authMiddleware, proyectController.deleteTask);

// Project documents
router.post('/projects/:id/documents', authController.authMiddleware, proyectController.uploadDocument);
router.get('/projects/:id/documents', authController.authMiddleware, proyectController.getDocuments);
router.delete('/projects/:id/documents/:docId', authController.authMiddleware, proyectController.deleteDocument);

// Service routes
router.get('/services', authController.authMiddleware, serviceController.getAllServices);
router.post('/services', authController.authMiddleware, serviceController.createService);
router.get('/services/:id', authController.authMiddleware, serviceController.getServiceById);
router.put('/services/:id', authController.authMiddleware, serviceController.updateService);
router.delete('/services/:id', authController.authMiddleware, serviceController.deleteService);
router.get('/services/user/me', authController.authMiddleware, serviceController.getUserServices);
router.patch('/services/:id/status', authController.authMiddleware, serviceController.updateServiceStatus);

// Specific service types
router.post('/services/consultancy', authController.authMiddleware, serviceController.createConsultancy);
router.post('/services/advising', authController.authMiddleware, serviceController.createAdvising);

// Permission routes
router.get('/permissions/:userId', permissionsController.getUserPermissions);
router.post('/permissions/:userId', authController.authMiddleware, permissionsController.setUserPermission);

// Task routes
const taskRoutes = require('./taskRoutes');
const companiesRoutes = require('./companies');
router.use('/tasks', taskRoutes);

// Companies routes
router.use('/companies', companiesRoutes);

// Advisory routes
const advisoryRoutes = require('./advisoryRoutes');
router.use('/advisories', advisoryRoutes);

// Dashboard routes with mock data
const dashboardRoutes = require('./dashboard');
router.use('/', authController.authMiddleware, dashboardRoutes);

// Tasks endpoint
router.get('/tasks', authController.authMiddleware, (req, res) => {
  const mockTasks = [
    { id: 1, titulo: 'Diseñar interfaz', estado: 'pendiente', proyecto_id: 1 },
    { id: 2, titulo: 'Desarrollar API', estado: 'en_progreso', proyecto_id: 1 },
    { id: 3, titulo: 'Testing completo', estado: 'completada', proyecto_id: 2 },
    { id: 4, titulo: 'Documentación', estado: 'pendiente', proyecto_id: 3 }
  ];
  res.json(mockTasks);
});

// Clientes endpoint (alias para companies)
router.get('/clientes', authController.authMiddleware, (req, res) => {
  // Redirigir a /api/companies
  req.url = '/companies';
  companiesRoutes(req, res);
});

module.exports = router;