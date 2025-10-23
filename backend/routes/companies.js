// backend/routes/companies.js - Rutas de empresas separadas
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const CompanyModel = require('../models/CompanyModel');

// GET /api/companies - Listar empresas
router.get('/', authController.authMiddleware, async (req, res) => {
  try {
    const companies = await CompanyModel.getAll();
    const formattedCompanies = companies.map(c => ({
      id: c.idcompany || c.id,
      nombre: c.companyName || c.name,
      email: c.email,
      telefono: c.phone,
      tipo: c.companyType_idcompanyType || c.type
    }));
    
    res.json({
      success: true,
      data: formattedCompanies
    });
  } catch (error) {
    console.error('Error fetching companies:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Error obteniendo empresas' 
    });
  }
});

// POST /api/companies - Crear empresa
router.post('/', authController.authMiddleware, async (req, res) => {
  try {
    const { nombre, email, telefono, tipo } = req.body;
    
    if (!nombre) {
      return res.status(400).json({
        success: false,
        error: 'Nombre de empresa es requerido'
      });
    }
    
    const companyData = {
      name: nombre,
      email: email || null,
      phone: telefono || null,
      type: tipo || 1
    };
    
    const result = await CompanyModel.create(companyData);
    
    res.status(201).json({
      success: true,
      data: result,
      message: 'Empresa creada exitosamente'
    });
  } catch (error) {
    console.error('Error creating company:', error);
    res.status(500).json({
      success: false,
      error: 'Error creando empresa'
    });
  }
});

module.exports = router;