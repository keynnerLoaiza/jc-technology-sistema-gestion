// backend/config/phpDataService.js - Servicio que conecta con el archivo PHP
const axios = require('axios');

class PHPDataService {
    constructor() {
        // URL donde está corriendo el archivo PHP
        this.phpUrl = process.env.PHP_GATEWAY_URL || 'http://localhost/integrador/db_connection.php';
    }

    async makeRequest(action, data = {}) {
        try {
            const response = await axios({
                method: 'POST',
                url: `${this.phpUrl}?action=${action}`,
                data: data,
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });
            
            return response.data;
        } catch (error) {
            console.error(`Error en petición PHP (${action}):`, error.message);
            throw new Error(`Error conectando con base de datos: ${error.message}`);
        }
    }

    // Métodos específicos para cada operación
    async testConnection() {
        return await this.makeRequest('test');
    }

    async authenticateUser(username, password) {
        return await this.makeRequest('login', { username, password });
    }

    async getProjects() {
        return await this.makeRequest('get_projects');
    }

    async createProject(projectData) {
        return await this.makeRequest('create_project', projectData);
    }

    async getUsers() {
        return await this.makeRequest('get_users');
    }

    async getServices() {
        return await this.makeRequest('get_services');
    }

    async createService(serviceData) {
        return await this.makeRequest('create_service', serviceData);
    }

    async getTasks() {
        return await this.makeRequest('get_tasks');
    }

    // Método para verificar si el servicio PHP está disponible
    async isAvailable() {
        try {
            await this.testConnection();
            return true;
        } catch (error) {
            return false;
        }
    }
}

module.exports = new PHPDataService();