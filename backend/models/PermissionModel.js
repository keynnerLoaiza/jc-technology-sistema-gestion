// backend/models/PermissionModel.js - Solo Universidad + Archivo Local
const dataService = require('../config/dataService');
const fs = require('fs');
const path = require('path');

class PermissionModel {
  static async getUserPermissions(userId) {
    try {
      // Intentar obtener de universidad primero
      const result = await dataService.executeQuery(
        'SELECT * FROM user_permissions WHERE user_id = ?',
        [userId]
      );
      
      if (result.data && result.data.length > 0) {
        return result.data;
      }
    } catch (error) {
      console.warn('Permissions table not available, using local file');
    }
    
    // Fallback a archivo local
    return this.getLocalUserPermissions(userId);
  }

  static async setUserPermission(userId, feature, enabled) {
    try {
      // Intentar guardar en universidad
      await dataService.executeQuery(
        'INSERT INTO user_permissions (user_id, feature, enabled) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE enabled = ?',
        [userId, feature, enabled, enabled]
      );
      
      return { success: true };
    } catch (error) {
      console.warn('Permissions table not available, using local file');
      
      // Fallback a archivo local
      return this.setLocalUserPermission(userId, feature, enabled);
    }
  }

  static async getRoles() {
    try {
      const result = await dataService.executeQuery('SELECT * FROM userRole ORDER BY description');
      return result.data || [];
    } catch (error) {
      // Fallback a roles por defecto
      return [
        { iduserRole: 1, description: 'admin' },
        { iduserRole: 2, description: 'user' },
        { iduserRole: 3, description: 'viewer' }
      ];
    }
  }

  static async getUserRole(userId) {
    try {
      const result = await dataService.executeQuery(
        'SELECT ur.description FROM sysuser s JOIN userRole ur ON s.userRole_iduserRole = ur.iduserRole WHERE s.idsysuser = ?',
        [userId]
      );
      
      return result.data && result.data.length > 0 ? result.data[0].description : 'user';
    } catch (error) {
      return 'user'; // Rol por defecto
    }
  }

  // Métodos para manejo local de permisos
  static getLocalPermissions() {
    const filePath = path.join(__dirname, '../../data/permissions.json');
    
    if (fs.existsSync(filePath)) {
      try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
      } catch (e) {
        console.warn('Could not parse permissions.json:', e.message);
        return {};
      }
    }
    return {};
  }

  static getLocalUserPermissions(userId) {
    const permissions = this.getLocalPermissions();
    return permissions[userId] || {};
  }

  static setLocalUserPermission(userId, feature, enabled) {
    try {
      const permissions = this.getLocalPermissions();
      
      if (!permissions[userId]) {
        permissions[userId] = {};
      }
      
      permissions[userId][feature] = enabled;
      
      this.saveLocalPermissions(permissions);
      return { success: true };
    } catch (error) {
      throw new Error(`Error setting local permission: ${error.message}`);
    }
  }

  static saveLocalPermissions(permissions) {
    const filePath = path.join(__dirname, '../../data/permissions.json');
    
    try {
      // Crear directorio si no existe
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      fs.writeFileSync(filePath, JSON.stringify(permissions, null, 2), 'utf8');
    } catch (e) {
      console.error('Error saving permissions:', e.message);
    }
  }
}

module.exports = PermissionModel;