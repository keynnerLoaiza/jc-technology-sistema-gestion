// middleware/checkPermission.js
const fs = require('fs');
const path = require('path');

// Cache para permisos
let permissionsCache = null;
let lastModified = null;

function loadPermissions() {
  try {
    const permissionsPath = path.join(__dirname, '..', 'data', 'permissions.json');
    const stats = fs.statSync(permissionsPath);
    
    // Solo recargar si el archivo ha cambiado
    if (!permissionsCache || stats.mtime > lastModified) {
      const data = fs.readFileSync(permissionsPath, 'utf8');
      permissionsCache = JSON.parse(data);
      lastModified = stats.mtime;
    }
    
    return permissionsCache;
  } catch (error) {
    console.error('Error cargando permisos:', error.message);
    return {};
  }
}

function checkPermission(feature) {
  return (req, res, next) => {
    try {
      // Validar feature
      if (!feature || typeof feature !== 'string') {
        return res.status(400).json({ error: 'Feature de permiso inválido' });
      }

      // Obtener userId de diferentes fuentes
      const userId = req.user?.id || req.params?.userId || req.body?.userId;
      
      if (!userId) {
        return res.status(401).json({ 
          error: 'Usuario no autenticado',
          code: 'AUTH_REQUIRED'
        });
      }

      // Cargar permisos
      const permissions = loadPermissions();
      const userPerms = permissions[userId] || {};
      const allowed = userPerms[feature];

      if (!allowed) {
        return res.status(403).json({ 
          error: `Acceso denegado: ${feature} no permitido`,
          code: 'PERMISSION_DENIED',
          feature,
          userId
        });
      }

      // Agregar permisos al request para uso posterior
      req.userPermissions = userPerms;
      req.currentFeature = feature;
      
      next();
    } catch (error) {
      console.error('Error en checkPermission:', error);
      return res.status(500).json({ 
        error: 'Error interno verificando permisos',
        code: 'PERMISSION_ERROR'
      });
    }
  };
}

// Función para verificar múltiples permisos
function checkMultiplePermissions(features) {
  return (req, res, next) => {
    if (!Array.isArray(features) || features.length === 0) {
      return res.status(400).json({ error: 'Features de permisos inválidos' });
    }

    const userId = req.user?.id || req.params?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Usuario no autenticado' });
    }

    const permissions = loadPermissions();
    const userPerms = permissions[userId] || {};
    
    const deniedFeatures = features.filter(feature => !userPerms[feature]);
    
    if (deniedFeatures.length > 0) {
      return res.status(403).json({ 
        error: 'Permisos insuficientes',
        deniedFeatures,
        code: 'MULTIPLE_PERMISSIONS_DENIED'
      });
    }

    req.userPermissions = userPerms;
    next();
  };
}

module.exports = { checkPermission, checkMultiplePermissions };
