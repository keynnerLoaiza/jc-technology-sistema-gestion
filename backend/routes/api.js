// backend/routes/api.js
const express = require('express');
const router = express.Router();
const projectController = require('../controllers/proyectController'); // matches file name
const { authMiddleware } = require('../controllers/authController');
const checkPermission = require('../../middleware/checkPermission'); // <- middleware
const multer = require('multer');
const path = require('path');

// storage destination
const upload = multer({
  dest: path.join(__dirname, '../uploads'),
  limits: { fileSize: 5 * 1024 * 1024 }
});

// Proyectos - protegemos las acciones críticas con permisos
router.post('/projects', authMiddleware, checkPermission('projects.create'), projectController.create);
router.get('/projects', authMiddleware, projectController.list);
router.get('/projects/:id', authMiddleware, projectController.get);
router.put('/projects/:id', authMiddleware, checkPermission('projects.update'), projectController.update);
router.delete('/projects/:id', authMiddleware, checkPermission('projects.delete'), projectController.delete);

// Tareas
router.post('/projects/:id/tasks', authMiddleware, checkPermission('tasks.manage'), projectController.addTask);
router.put('/projects/:id/tasks/:taskId', authMiddleware, checkPermission('tasks.manage'), projectController.updateTask);
router.delete('/projects/:id/tasks/:taskId', authMiddleware, checkPermission('tasks.manage'), projectController.deleteTask);

// Documentos
router.post('/projects/:id/documents', authMiddleware, checkPermission('documents.upload'), upload.single('file'), projectController.uploadDocument);
router.get('/projects/:id/documents', authMiddleware, projectController.getDocuments);
router.delete('/projects/:id/documents/:docId', authMiddleware, checkPermission('documents.delete'), projectController.deleteDocument);

module.exports = router;
