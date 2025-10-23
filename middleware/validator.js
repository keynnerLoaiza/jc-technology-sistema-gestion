// middleware/validator.js - Validador de entrada robusto
const validator = require('validator');

class InputValidator {
  static validateLogin(req, res, next) {
    const { username, password } = req.body;
    const errors = [];

    // Validar username
    if (!username || typeof username !== 'string') {
      errors.push('Username es requerido');
    } else if (username.length < 3 || username.length > 50) {
      errors.push('Username debe tener entre 3 y 50 caracteres');
    } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      errors.push('Username solo puede contener letras, números y guiones bajos');
    }

    // Validar password
    if (!password || typeof password !== 'string') {
      errors.push('Password es requerido');
    } else if (password.length < 3) {
      errors.push('Password debe tener al menos 3 caracteres');
    }

    if (errors.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Datos de entrada inválidos',
        errors 
      });
    }

    next();
  }

  static validateProject(req, res, next) {
    const { nombre, descripcion } = req.body;
    const errors = [];

    if (!nombre || typeof nombre !== 'string') {
      errors.push('Nombre del proyecto es requerido');
    } else if (nombre.length < 3 || nombre.length > 100) {
      errors.push('Nombre debe tener entre 3 y 100 caracteres');
    }

    if (descripcion && typeof descripcion === 'string' && descripcion.length > 500) {
      errors.push('Descripción no puede exceder 500 caracteres');
    }

    if (errors.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Datos del proyecto inválidos',
        errors 
      });
    }

    next();
  }

  static validateEmail(req, res, next) {
    const { email } = req.body;

    if (email && !validator.isEmail(email)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email inválido' 
      });
    }

    next();
  }

  static sanitizeInput(req, res, next) {
    const sanitizeValue = (value) => {
      if (typeof value === 'string') {
        return validator.escape(value.trim());
      }
      return value;
    };

    const sanitizeObject = (obj) => {
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          if (typeof obj[key] === 'object' && obj[key] !== null) {
            sanitizeObject(obj[key]);
          } else {
            obj[key] = sanitizeValue(obj[key]);
          }
        }
      }
    };

    if (req.body) sanitizeObject(req.body);
    if (req.query) sanitizeObject(req.query);
    if (req.params) sanitizeObject(req.params);

    next();
  }

  static validateFileUpload(req, res, next) {
    if (!req.file) {
      return next();
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Tipo de archivo no permitido' 
      });
    }

    if (req.file.size > maxSize) {
      return res.status(400).json({ 
        success: false, 
        message: 'Archivo demasiado grande (máximo 5MB)' 
      });
    }

    next();
  }
}

module.exports = InputValidator;