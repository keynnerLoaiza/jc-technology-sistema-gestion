// backend/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dataService = require('../config/dataService');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

// Logging de configuración JWT con información detallada
if (!process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET no configurado - usando fallback de desarrollo', {
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    security_risk: 'HIGH - Configurar JWT_SECRET en producción'
  });
} else {
  console.log('✅ JWT_SECRET configurado correctamente desde variables de entorno', {
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
}

// Función para obtener usuarios por defecto desde variables de entorno
function getDefaultUsers() {
  const adminUser = process.env.DEFAULT_ADMIN_USER;
  const adminPass = process.env.DEFAULT_ADMIN_PASS;
  const regularUser = process.env.DEFAULT_USER_USER;
  const regularPass = process.env.DEFAULT_USER_PASS;
  
  if (!adminUser || !adminPass || !regularUser || !regularPass) {
    throw new Error('Variables de entorno de usuarios por defecto no configuradas');
  }
  
  return {
    [adminUser]: { 
      id: 1, 
      username: adminUser, 
      password: adminPass,
      nombre: 'Administrador',
      email: 'admin@jctechnology.com',
      rol: 'admin'
    },
    [regularUser]: { 
      id: 2, 
      username: regularUser, 
      password: regularPass,
      nombre: 'Usuario',
      email: 'user@jctechnology.com',
      rol: 'user'
    }
  };
}

exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false,
        msg: 'Username y password son requeridos' 
      });
    }

    // Buscar usuario usando gateway PHP o conexión directa
    try {
      // Intentar autenticación con gateway PHP primero
      if (dataService.usePHPGateway) {
        try {
          const phpDataService = require('../config/phpDataService');
          const authResult = await phpDataService.authenticateUser(username, password);
          if (authResult.success) {
            return res.json({
              token: authResult.token,
              user: authResult.user
            });
          }
        } catch (phpError) {
          console.warn('PHP Gateway auth failed, trying direct connection');
        }
      }
      
      // Fallback a conexión directa
      const result = await dataService.executeQuery(
        'SELECT * FROM sysuser WHERE userName = ?', 
        [username]
      );
      
      if (result.data && result.data.length > 0) {
        const user = result.data[0];
        const isValidPassword = await bcrypt.compare(password, user.password);
        
        if (isValidPassword) {
          const token = jwt.sign({ userId: user.idsysuser, username: user.userName }, JWT_SECRET, { expiresIn: '2h' });
          return res.json({ 
            token, 
            user: { 
              id: user.idsysuser, 
              username: user.userName, 
              email: user.email,
              nombre: user.userName
            }
          });
        }
      }
    } catch (error) {
      console.error('Error autenticación universidad:', error.message);
    }

    // Fallback a usuarios por defecto solo si universidad falla
    let defaultUsers;
    try {
      defaultUsers = getDefaultUsers();
    } catch (error) {
      console.error('Error obteniendo usuarios por defecto:', error.message);
      return res.status(500).json({ 
        success: false,
        msg: 'Error de configuración del servidor' 
      });
    }
    
    const user = defaultUsers[username];
    if (!user) {
      return res.status(401).json({ 
        success: false,
        msg: 'Credenciales inválidas' 
      });
    }

    // Comparación segura de contraseñas
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('Debug - Usuario encontrado:', username);
      console.log('Debug - Password válido:', isValidPassword);
    }
    
    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false,
        msg: 'Credenciales inválidas' 
      });
    }

    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '2h' });
    res.json({ token, user: { id: user.id, username: user.username, nombre: user.nombre, email: user.email, rol: user.rol } });
  } catch (err) {
    next(err);
  }
};

exports.logout = async (req, res, next) => {
  try {
    res.json({ msg: 'Sesión cerrada' });
  } catch (err) {
    next(err);
  }
};

exports.authMiddleware = async (req, res, next) => {
  try {
    const auth = req.headers['authorization'];
    if (!auth) return res.status(401).json({ msg: 'No autorizado' });
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : auth;

    try {
      const payload = jwt.verify(token, JWT_SECRET);
      req.user = { id: payload.userId, username: payload.username };
      return next();
    } catch (e) {
      return res.status(401).json({ msg: 'Token inválido o expirado' });
    }
  } catch (err) {
    return res.status(401).json({ msg: 'No autorizado' });
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const username = req.user?.username;
    
    if (!userId) {
      return res.status(400).json({ msg: 'Usuario no encontrado' });
    }
    
    let defaultUsers;
    try {
      defaultUsers = getDefaultUsers();
    } catch (error) {
      return res.status(500).json({ msg: 'Error de configuración' });
    }
    
    const user = defaultUsers[username];
    if (!user) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }
    
    res.json({
      id: user.id,
      username: user.username,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      fecha_registro: '2024-01-01'
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    res.json({ msg: 'Funcionalidad no disponible en modo desarrollo' });
  } catch (err) {
    next(err);
  }
};

exports.verify = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const username = req.user?.username;
    
    if (!userId) {
      return res.status(400).json({ msg: 'Usuario no encontrado' });
    }
    
    let defaultUsers;
    try {
      defaultUsers = getDefaultUsers();
    } catch (error) {
      return res.status(500).json({ msg: 'Error de configuración' });
    }
    
    const user = defaultUsers[username];
    if (!user) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }
    
    res.json({
      id: user.id,
      username: user.username,
      nombre: user.nombre,
      email: user.email,
      rol: user.rol,
      avatar: user.nombre.charAt(0).toUpperCase()
    });
  } catch (err) {
    next(err);
  }
};
