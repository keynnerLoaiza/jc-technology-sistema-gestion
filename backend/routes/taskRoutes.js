// backend/routes/taskRoutes-updated.js - Rutas actualizadas para tareas
const express = require('express');
const router = express.Router();
const TaskController = require('../controllers/taskController');
const authController = require('../controllers/authController');

// Middleware de autenticación para todas las rutas
router.use(authController.authMiddleware);

// Crear nueva tarea
router.post('/', TaskController.createTask);

// Obtener tareas de un proyecto
router.get('/project/:projectId', TaskController.getTasks);

// Actualizar estado de tarea
router.put('/:taskId/status', TaskController.updateTaskStatus);

// Subir archivo a tarea
router.post('/:taskId/upload', TaskController.uploadMiddleware, TaskController.uploadTaskFiles);

module.exports = router;