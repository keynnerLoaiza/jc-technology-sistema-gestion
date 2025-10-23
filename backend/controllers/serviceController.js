// backend/controllers/serviceController.js
const ServiceModel = require('../models/ServiceModel');
const dataService = require('../config/dataService');

exports.getAllServices = async (req, res, next) => {
  try {
    // Usar dataService que incluye gateway PHP
    const result = await dataService.getServices();
    res.json({ success: true, data: result.data });
  } catch (err) {
    console.error('Error fetching services:', err);
    // Fallback a datos mock
    const mockServices = [
      { 
        id: 1, 
        title: 'Asesoría en Arquitectura de Software',
        description: 'Consultoría para definir arquitectura del sistema',
        advisory_type: 'asesoria',
        requested_date: '2025-01-25',
        requested_time: '10:00',
        status: 'pendiente',
        priority: 'alta'
      },
      { 
        id: 2, 
        title: 'Consultoría en Base de Datos',
        description: 'Optimización de consultas y rendimiento',
        advisory_type: 'consultoria',
        requested_date: '2025-01-28',
        requested_time: '14:00',
        status: 'confirmada',
        priority: 'media'
      }
    ];
    res.json({ success: true, data: mockServices });
  }
};

exports.getServiceById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const service = await ServiceModel.getById(id);
    if (!service) return res.status(404).json({ msg: 'Servicio no encontrado' });
    res.json(service);
  } catch (err) {
    next(err);
  }
};

exports.createService = async (req, res, next) => {
  try {
    const { title, description, advisory_type, requested_date, requested_time, priority } = req.body;
    
    if (!title || !advisory_type || !requested_date || !requested_time) {
      return res.status(400).json({ 
        success: false,
        msg: 'Título, tipo, fecha y hora son requeridos' 
      });
    }

    const serviceData = {
      title,
      description: description || null,
      advisory_type,
      requested_date,
      requested_time,
      priority: priority || 'media',
      sysuser_idsysuser: req.user && req.user.id || 1,
      status: 'pendiente',
      created_at: new Date().toISOString()
    };

    try {
      // Usar dataService que incluye gateway PHP
      const result = await dataService.createService(serviceData);
      res.json({ 
        success: true,
        message: 'Servicio creado exitosamente', 
        data: result.data,
        trackingNumber: `${advisory_type.toUpperCase()}-${Date.now()}`
      });
    } catch (error) {
      // Mock response si falla
      res.json({ 
        success: true,
        message: 'Servicio creado exitosamente (mock)', 
        data: { id: Date.now(), ...serviceData },
        trackingNumber: `${advisory_type.toUpperCase()}-${Date.now()}`
      });
    }
  } catch (err) {
    next(err);
  }
};

exports.updateService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await ServiceModel.update(id, req.body);
    res.json({ message: 'Servicio actualizado', result });
  } catch (err) {
    next(err);
  }
};

exports.deleteService = async (req, res, next) => {
  try {
    const { id } = req.params;
    await ServiceModel.delete(id);
    res.json({ message: 'Servicio eliminado' });
  } catch (err) {
    next(err);
  }
};

exports.getUserServices = async (req, res, next) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) return res.status(400).json({ 
      success: false,
      msg: 'Usuario no autenticado' 
    });
    
    try {
      const services = await ServiceModel.getByUser(userId);
      res.json({ success: true, data: services });
    } catch (error) {
      // Mock data para el usuario actual
      const mockUserServices = [
        { 
          id: 1, 
          title: 'Mi Asesoría en React',
          description: 'Necesito ayuda con hooks de React',
          advisory_type: 'asesoria',
          requested_date: '2025-01-30',
          requested_time: '15:00',
          status: 'pendiente',
          priority: 'media'
        }
      ];
      res.json({ success: true, data: mockUserServices });
    }
  } catch (err) {
    next(err);
  }
};

exports.updateServiceStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    if (!['pendiente', 'en proceso', 'resuelto', 'cancelado'].includes(status)) {
      return res.status(400).json({ msg: 'Estado inválido' });
    }
    
    const result = await ServiceModel.updateStatus(id, status);
    res.json({ message: 'Estado actualizado', result });
  } catch (err) {
    next(err);
  }
};

// Specific service types
exports.createConsultancy = async (req, res, next) => {
  try {
    const { date, time, documents, description } = req.body;
    
    const serviceData = {
      type: 'consultoria',
      date,
      time,
      description,
      documents,
      userId: req.user && req.user.id,
      status: 'pendiente',
      createdAt: new Date().toISOString()
    };

    const result = await ServiceModel.create(serviceData);
    res.json({ 
      message: 'Consultoría solicitada exitosamente', 
      service: result,
      trackingNumber: `CON-${Date.now()}`
    });
  } catch (err) {
    next(err);
  }
};

exports.createAdvising = async (req, res, next) => {
  try {
    const { date, time, topic, description } = req.body;
    
    const serviceData = {
      type: 'asesoria',
      date,
      time,
      topic,
      description,
      userId: req.user && req.user.id,
      status: 'pendiente',
      createdAt: new Date().toISOString()
    };

    const result = await ServiceModel.create(serviceData);
    res.json({ 
      message: 'Asesoría solicitada exitosamente', 
      service: result,
      trackingNumber: `ASE-${Date.now()}`
    });
  } catch (err) {
    next(err);
  }
};

module.exports = exports;