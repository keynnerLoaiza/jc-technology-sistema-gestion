const express = require('express');
const router = express.Router();

// Datos de prueba
const mockProjects = [
  { id: 1, nombre: 'Sistema de Gestión', descripcion: 'Sistema completo de gestión empresarial', estado: 'En Progreso' },
  { id: 2, nombre: 'App Móvil', descripcion: 'Aplicación móvil para clientes', estado: 'Completado' },
  { id: 3, nombre: 'Dashboard Analytics', descripcion: 'Dashboard de análisis de datos', estado: 'Pendiente' }
];

const mockTasks = [
  { id: 1, titulo: 'Diseñar interfaz', estado: 'pendiente', proyecto_id: 1 },
  { id: 2, titulo: 'Desarrollar API', estado: 'en_progreso', proyecto_id: 1 },
  { id: 3, titulo: 'Testing completo', estado: 'completada', proyecto_id: 2 },
  { id: 4, titulo: 'Documentación', estado: 'pendiente', proyecto_id: 3 }
];

const mockServices = [
  { id: 1, tipo: 'Asesoría', estado: 'pendiente', fecha_solicitud: '2024-01-15' },
  { id: 2, tipo: 'Consultoría', estado: 'en_proceso', fecha_solicitud: '2024-01-10' },
  { id: 3, tipo: 'Asesoría', estado: 'completado', fecha_solicitud: '2024-01-05' }
];

const mockUsers = [
  { id: 1, nombre: 'Administrador', email: 'admin@jctechnology.com', rol: 'admin', activo: true },
  { id: 2, nombre: 'Usuario', email: 'user@jctechnology.com', rol: 'user', activo: true },
  { id: 3, nombre: 'Juan Pérez', email: 'juan@jctechnology.com', rol: 'user', activo: false }
];

// Rutas
router.get('/projects', (req, res) => {
  res.json(mockProjects);
});

router.get('/tasks', (req, res) => {
  res.json(mockTasks);
});

router.get('/services', (req, res) => {
  res.json(mockServices);
});

router.get('/users', (req, res) => {
  res.json(mockUsers);
});

module.exports = router;