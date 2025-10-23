// backend/models/CompanyModel.js - Solo Universidad
const dataService = require('../config/dataService');

class CompanyModel {
  static async getAll() {
    try {
      return await dataService.getCompanies();
    } catch (error) {
      throw new Error(`Error fetching companies: ${error.message}`);
    }
  }

  static async getById(id) {
    try {
      const result = await dataService.executeQuery(
        'SELECT * FROM company WHERE idcompany = ?',
        [id]
      );
      return result.data && result.data.length > 0 ? result.data[0] : null;
    } catch (error) {
      throw new Error(`Error fetching company ${id}: ${error.message}`);
    }
  }

  static async create(companyData) {
    try {
      const result = await dataService.executeQuery(
        'INSERT INTO company (companyName, email, phone) VALUES (?, ?, ?)',
        [companyData.companyName || companyData.name, companyData.email, companyData.phone]
      );
      
      return { id: result.data.insertId, ...companyData };
    } catch (error) {
      throw new Error(`Error creating company: ${error.message}`);
    }
  }

  static async update(id, companyData) {
    try {
      const fields = [];
      const params = [];
      
      if (companyData.companyName || companyData.name) {
        fields.push('companyName = ?');
        params.push(companyData.companyName || companyData.name);
      }
      if (companyData.email) {
        fields.push('email = ?');
        params.push(companyData.email);
      }
      if (companyData.phone) {
        fields.push('phone = ?');
        params.push(companyData.phone);
      }
      
      if (fields.length === 0) {
        throw new Error('No fields to update');
      }
      
      params.push(id);
      const query = `UPDATE company SET ${fields.join(', ')} WHERE idcompany = ?`;
      
      return await dataService.executeQuery(query, params);
    } catch (error) {
      throw new Error(`Error updating company ${id}: ${error.message}`);
    }
  }

  static async delete(id) {
    try {
      return await dataService.executeQuery('DELETE FROM company WHERE idcompany = ?', [id]);
    } catch (error) {
      throw new Error(`Error deleting company ${id}: ${error.message}`);
    }
  }
}

module.exports = CompanyModel;