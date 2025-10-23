const express = require('express');
const router = express.Router();

// Obtener todas las tareas
router.get('/', async (req, res) => {
  try {
    // Implementación básica - se puede expandir
    res.json({ message: 'Tareas endpoint funcionando', data: [] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;