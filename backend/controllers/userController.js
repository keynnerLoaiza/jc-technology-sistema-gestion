// backend/controllers/userController.js
const UserModel = require('../models/UserModel');
const bcrypt = require('bcryptjs');
const dataService = require('../config/dataService');

exports.register = async (req, res, next) => {
  try {
    const { username, email, password, rolId = null, statusId = null, companyId = null } = req.body;
    
    // Validaciones mejoradas
    if (!username || !password) {
      return res.status(400).json({ 
        success: false,
        msg: 'Username y password son requeridos' 
      });
    }

    if (username.length < 3 || username.length > 50) {
      return res.status(400).json({ 
        success: false,
        msg: 'Username debe tener entre 3 y 50 caracteres' 
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        success: false,
        msg: 'Password debe tener al menos 6 caracteres' 
      });
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ 
        success: false,
        msg: 'Email inválido' 
      });
    }

    // Verificar si usuario existe en universidad
    try {
      const result = await dataService.executeQuery(
        'SELECT idsysuser FROM sysuser WHERE userName = ?', 
        [username]
      );
      
      if (result.data && result.data.length > 0) {
        return res.status(409).json({ 
          success: false,
          msg: 'Usuario ya existe' 
        });
      }
    } catch (error) {
      console.warn('Error verificando usuario existente:', error.message);
    }

    const hashed = await bcrypt.hash(password, 12);
    const userData = {
      username: username.trim(),
      email: email ? email.trim().toLowerCase() : null,
      password: hashed,
      rolId,
      statusId,
      companyId,
      creationDate: new Date().toISOString()
    };

    const result = await dataService.executeQuery(
      'INSERT INTO sysuser (userName, email, password, creationDate) VALUES (?, ?, ?, NOW())',
      [userData.username, userData.email, userData.password]
    );
    res.status(201).json({ 
      success: true,
      message: "Usuario creado exitosamente", 
      userId: result.id || result.userId 
    });
  } catch (err) {
    console.error('Error en register:', err);
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const userId = req.user && req.user.id;
    if (!userId) {
      return res.status(400).json({ 
        success: false,
        msg: 'Usuario no autenticado' 
      });
    }

    // Try to get from API first
    try {
      const user = await UserModel.getById(userId);
      if (user) {
        res.json({
          success: true,
          data: user
        });
        return;
      }
    } catch (apiError) {
      console.error('Error fetching user profile from API:', {
        userId,
        message: apiError.message,
        timestamp: new Date().toISOString()
      });
    }

    // Fallback to default user info
    res.json({ 
      success: true,
      data: {
        id: userId, 
        username: req.user.username || 'user', 
        email: 'user@example.com'
      },
      fallback: true
    });
  } catch (err) {
    console.error('Error in getProfile:', {
      userId: req.user?.id,
      message: err.message,
      stack: err.stack,
      timestamp: new Date().toISOString()
    });
    next(err);
  }
};

exports.getAllUsers = async (req, res, next) => {
  try {
    // Parámetros de paginación
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';

    // Validar parámetros
    if (page < 1 || limit < 1 || limit > 100) {
      return res.status(400).json({ 
        success: false,
        msg: 'Parámetros de paginación inválidos' 
      });
    }

    try {
      // Usar dataService que incluye gateway PHP
      const result = await dataService.getUsers();
      res.json({ 
        success: true,
        data: result.data,
        pagination: { page, limit }
      });
    } catch (apiError) {
      console.warn('Error API usuarios:', apiError.message);
      
      // Fallback a datos locales
      const mockUsers = [
        { id: 1, nombre: 'Administrador', email: 'admin@jctechnology.com', rol: 'admin', activo: true },
        { id: 2, nombre: 'Usuario', email: 'user@jctechnology.com', rol: 'user', activo: true },
        { id: 3, nombre: 'Juan Pérez', email: 'juan@jctechnology.com', rol: 'user', activo: false }
      ];
      
      // Filtrar por búsqueda si se proporciona
      const filteredUsers = search ? 
        mockUsers.filter(user => 
          user.nombre.toLowerCase().includes(search.toLowerCase()) ||
          user.email.toLowerCase().includes(search.toLowerCase())
        ) : mockUsers;
      
      res.json({ 
        success: true,
        data: filteredUsers,
        pagination: { page, limit },
        fallback: true
      });
    }
  } catch (err) {
    console.error('Error en getAllUsers:', err);
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userData = req.body;
    
    if (userData.password) {
      userData.password = await bcrypt.hash(userData.password, 10);
    }
    
    const result = await UserModel.update(id, userData);
    res.json({ message: 'Usuario actualizado', result });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    await UserModel.delete(id);
    res.json({ message: 'Usuario eliminado' });
  } catch (err) {
    next(err);
  }
};


