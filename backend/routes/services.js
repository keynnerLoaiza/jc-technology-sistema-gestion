// backend/routes/services.js
const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { authMiddleware } = require('../controllers/authController');
const checkPermission = require('../../middleware/checkPermission');

// Public routes (with auth)
router.use(authMiddleware);

// Get all services (admin only)
router.get('/', checkPermission('view_all_services'), serviceController.getAllServices);

// Get user's own services
router.get('/my-services', serviceController.getUserServices);

// Get specific service
router.get('/:id', serviceController.getServiceById);

// Create general service
router.post('/', serviceController.createService);

// Create specific service types
router.post('/consultancy', serviceController.createConsultancy);
router.post('/advising', serviceController.createAdvising);

// Update service (admin or owner)
router.put('/:id', serviceController.updateService);

// Update service status (admin only)
router.patch('/:id/status', checkPermission('manage_services'), serviceController.updateServiceStatus);

// Delete service (admin only)
router.delete('/:id', checkPermission('manage_services'), serviceController.deleteService);

module.exports = router;