// backend/models/UserModel.js - Solo Universidad
const dataService = require('../config/dataService');

class UserModel {
  static async getAll(options = {}) {
    try {
      const { page = 1, limit = 10, search = '' } = options;
      let query = 'SELECT idsysuser as id, userName as username, email FROM sysuser';
      const params = [];
      
      if (search) {
        query += ' WHERE userName LIKE ? OR email LIKE ?';
        params.push(`%${search}%`, `%${search}%`);
      }
      
      query += ' ORDER BY userName LIMIT ? OFFSET ?';
      params.push(limit, (page - 1) * limit);
      
      return await dataService.executeQuery(query, params);
    } catch (error) {
      throw new Error(`Error fetching users: ${error.message}`);
    }
  }

  static async getById(id) {
    try {
      const result = await dataService.executeQuery(
        'SELECT idsysuser as id, userName as username, email FROM sysuser WHERE idsysuser = ?',
        [id]
      );
      return result.data && result.data.length > 0 ? result.data[0] : null;
    } catch (error) {
      throw new Error(`Error fetching user ${id}: ${error.message}`);
    }
  }

  static async create(userData) {
    try {
      if (!userData.username || !userData.password) {
        throw new Error('Username and password are required');
      }
      
      const result = await dataService.executeQuery(
        'INSERT INTO sysuser (userName, email, password, creationDate) VALUES (?, ?, ?, NOW())',
        [userData.username, userData.email, userData.password]
      );
      
      return { id: result.data.insertId, ...userData };
    } catch (error) {
      throw new Error(`Error creating user: ${error.message}`);
    }
  }

  static async update(id, userData) {
    try {
      const fields = [];
      const params = [];
      
      if (userData.username) {
        fields.push('userName = ?');
        params.push(userData.username);
      }
      if (userData.email) {
        fields.push('email = ?');
        params.push(userData.email);
      }
      if (userData.password) {
        fields.push('password = ?');
        params.push(userData.password);
      }
      
      if (fields.length === 0) {
        throw new Error('No fields to update');
      }
      
      params.push(id);
      const query = `UPDATE sysuser SET ${fields.join(', ')} WHERE idsysuser = ?`;
      
      return await dataService.executeQuery(query, params);
    } catch (error) {
      throw new Error(`Error updating user ${id}: ${error.message}`);
    }
  }

  static async delete(id) {
    try {
      return await dataService.executeQuery('DELETE FROM sysuser WHERE idsysuser = ?', [id]);
    } catch (error) {
      throw new Error(`Error deleting user ${id}: ${error.message}`);
    }
  }

  static async getByUsername(username) {
    try {
      const result = await dataService.executeQuery(
        'SELECT idsysuser as id, userName as username, email, password FROM sysuser WHERE userName = ?',
        [username]
      );
      return result.data && result.data.length > 0 ? result.data[0] : null;
    } catch (error) {
      throw new Error(`Error finding user by username: ${error.message}`);
    }
  }
}

module.exports = UserModel;