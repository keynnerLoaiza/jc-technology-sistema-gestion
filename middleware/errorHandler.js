// middleware/errorHandler.js - Manejador global de errores
const logger = require('../utils/logger');

class ErrorHandler {
  static handle(err, req, res, next) {
    // Log del error
    logger.error('Error en aplicación:', {
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id
    });

    // Determinar tipo de error y respuesta
    let statusCode = 500;
    let message = 'Error interno del servidor';
    let code = 'INTERNAL_ERROR';

    if (err.name === 'ValidationError') {
      statusCode = 400;
      message = 'Datos de entrada inválidos';
      code = 'VALIDATION_ERROR';
    } else if (err.name === 'UnauthorizedError' || err.message.includes('unauthorized')) {
      statusCode = 401;
      message = 'No autorizado';
      code = 'UNAUTHORIZED';
    } else if (err.name === 'ForbiddenError' || err.message.includes('forbidden')) {
      statusCode = 403;
      message = 'Acceso denegado';
      code = 'FORBIDDEN';
    } else if (err.name === 'NotFoundError' || err.message.includes('not found')) {
      statusCode = 404;
      message = 'Recurso no encontrado';
      code = 'NOT_FOUND';
    } else if (err.name === 'ConflictError' || err.message.includes('conflict')) {
      statusCode = 409;
      message = 'Conflicto con el estado actual';
      code = 'CONFLICT';
    } else if (err.name === 'MulterError') {
      statusCode = 400;
      message = 'Error en carga de archivo';
      code = 'FILE_UPLOAD_ERROR';
    }

    // En desarrollo, incluir stack trace
    const response = {
      success: false,
      error: {
        message,
        code,
        timestamp: new Date().toISOString()
      }
    };

    if (process.env.NODE_ENV === 'development') {
      response.error.stack = err.stack;
      response.error.details = err.message;
    }

    res.status(statusCode).json(response);
  }

  static notFound(req, res, next) {
    const error = new Error(`Ruta no encontrada: ${req.originalUrl}`);
    error.name = 'NotFoundError';
    next(error);
  }

  static asyncWrapper(fn) {
    return (req, res, next) => {
      Promise.resolve(fn(req, res, next)).catch(next);
    };
  }
}

module.exports = ErrorHandler;