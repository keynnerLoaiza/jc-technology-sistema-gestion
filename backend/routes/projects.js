// backend/routes/projects.js
const express = require('express');
const router = express.Router();
const proyectController = require('../controllers/proyectController');
const { authMiddleware } = require('../controllers/authController');
const checkPermission = require('../../middleware/checkPermission');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Tipo de archivo no permitido'));
    }
  }
});

// Apply authentication to all routes
router.use(authMiddleware);

// Project CRUD operations
router.get('/', proyectController.list);
router.get('/:id', proyectController.get);
router.post('/', checkPermission('create_projects'), proyectController.create);
router.put('/:id', checkPermission('edit_projects'), proyectController.update);
router.delete('/:id', checkPermission('delete_projects'), proyectController.delete);

// Task management
router.post('/:id/tasks', checkPermission('manage_tasks'), proyectController.addTask);
router.put('/:id/tasks/:taskId', checkPermission('manage_tasks'), proyectController.updateTask);
router.delete('/:id/tasks/:taskId', checkPermission('manage_tasks'), proyectController.deleteTask);

// Document management
router.get('/:id/documents', proyectController.getDocuments);
router.post('/:id/documents', checkPermission('manage_documents'), upload.single('file'), proyectController.uploadDocument);
router.delete('/:id/documents/:docId', checkPermission('manage_documents'), proyectController.deleteDocument);

module.exports = router;