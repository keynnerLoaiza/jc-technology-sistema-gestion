// backend/models/ServiceModel.js - Solo Universidad
const dataService = require('../config/dataService');

class ServiceModel {
  static async getAll() {
    try {
      const result = await dataService.getServices();
      return result.data || [];
    } catch (error) {
      console.error('Error in ServiceModel.getAll:', error);
      return [];
    }
  }

  static async getById(id) {
    try {
      const result = await dataService.executeQuery(
        'SELECT * FROM services WHERE id = ?',
        [id]
      );
      
      return result.data && result.data.length > 0 ? result.data[0] : null;
    } catch (error) {
      throw new Error(`Error fetching service ${id}: ${error.message}`);
    }
  }

  static async create(serviceData) {
    try {
      const result = await dataService.createService(serviceData);
      return { id: result.data.insertId, ...serviceData };
    } catch (error) {
      console.error('Error in ServiceModel.create:', error);
      throw error;
    }
  }

  static async update(id, serviceData) {
    try {
      const fields = [];
      const params = [];
      
      if (serviceData.title) {
        fields.push('title = ?');
        params.push(serviceData.title);
      }
      if (serviceData.description) {
        fields.push('description = ?');
        params.push(serviceData.description);
      }
      if (serviceData.date) {
        fields.push('date = ?');
        params.push(serviceData.date);
      }
      if (serviceData.time) {
        fields.push('time = ?');
        params.push(serviceData.time);
      }
      if (serviceData.status) {
        fields.push('status = ?');
        params.push(serviceData.status);
      }
      
      if (fields.length === 0) {
        throw new Error('No fields to update');
      }
      
      params.push(id);
      const query = `UPDATE services SET ${fields.join(', ')} WHERE id = ?`;
      
      return await dataService.executeQuery(query, params);
    } catch (error) {
      throw new Error(`Error updating service ${id}: ${error.message}`);
    }
  }

  static async delete(id) {
    try {
      return await dataService.executeQuery('DELETE FROM services WHERE id = ?', [id]);
    } catch (error) {
      throw new Error(`Error deleting service ${id}: ${error.message}`);
    }
  }

  static async getByUser(userId) {
    try {
      const result = await dataService.executeQuery(
        'SELECT * FROM advisory_request WHERE sysuser_idsysuser = ? ORDER BY created_at DESC',
        [userId]
      );
      
      return result.data || [];
    } catch (error) {
      // Fallback: filtrar servicios mock por usuario
      const allServices = await this.getAll();
      return allServices.filter(service => service.sysuser_idsysuser == userId);
    }
  }

  static async updateStatus(id, status) {
    try {
      return await dataService.executeQuery(
        'UPDATE services SET status = ? WHERE id = ?',
        [status, id]
      );
    } catch (error) {
      throw new Error(`Error updating service status: ${error.message}`);
    }
  }
}

module.exports = ServiceModel;