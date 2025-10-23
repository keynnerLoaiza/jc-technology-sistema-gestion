const express = require('express');
const router = express.Router();
const AdvisoryController = require('../controllers/advisoryController');
const authMiddleware = require('../middleware/authMiddleware');

// Middleware de autenticación para todas las rutas
router.use(authMiddleware);

// Crear nueva solicitud de asesoría/auditoría
router.post('/', AdvisoryController.createAdvisory);

// Verificar disponibilidad de fecha
router.get('/availability', AdvisoryController.checkAvailability);

// Obtener asesorías del usuario
router.get('/user/:userId', AdvisoryController.getUserAdvisories);
router.get('/user', AdvisoryController.getUserAdvisories);

// Actualizar estado de asesoría
router.put('/:advisoryId/status', AdvisoryController.updateStatus);

// Obtener calendario
router.get('/calendar', AdvisoryController.getCalendar);

module.exports = router;