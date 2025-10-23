// backend/controllers/permissionsController.js
const PermissionModel = require('../models/PermissionModel');

// Load permissions (fallback to local file)
let permissions = PermissionModel.getLocalPermissions();

// Save changes to file (fallback)
function savePermissions() {
  PermissionModel.saveLocalPermissions(permissions);
}

/**
 * GET /api/permissions/:userId
 * Devuelve los permisos del usuario (objeto feature => boolean)
 */
async function getUserPermissions(req, res) {
  const userId = req.params.userId;
  if (!userId) return res.status(400).json({ error: 'userId es requerido' });

  try {
    // Try API first
    const apiPermissions = await PermissionModel.getUserPermissions(userId);
    return res.json(apiPermissions);
  } catch (apiError) {
    console.warn('API permissions failed, using local:', apiError.message);
    // Fallback to local permissions
    return res.json(permissions[userId] || {});
  }
}

/**
 * POST /api/permissions/:userId
 * Body: { feature: string, enabled: boolean }
 * Setea el permiso y lo guarda.
 */
async function setUserPermission(req, res) {
  const userId = req.params.userId;
  if (!userId) return res.status(400).json({ error: 'userId es requerido' });

  const { feature, enabled } = req.body;

  if (!feature) return res.status(400).json({ error: 'feature es requerido' });

  try {
    // Try API first
    const result = await PermissionModel.setUserPermission(userId, feature, enabled);
    return res.json({ message: `Permiso ${feature} actualizado para usuario ${userId}`, enabled, result });
  } catch (apiError) {
    console.warn('API permission update failed, using local:', apiError.message);
    
    // Fallback to local permissions
    if (!permissions[userId]) {
      permissions[userId] = {};
    }
    permissions[userId][feature] = enabled ? true : false;
    savePermissions();
    
    res.json({ message: `Permiso ${feature} actualizado para usuario ${userId} (local)`, enabled });
  }
}

module.exports = { getUserPermissions, setUserPermission, permissions };
