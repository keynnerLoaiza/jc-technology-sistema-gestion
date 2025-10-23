// backend/config/dataService.js - Servicio Universidad con fallback Mock
const mysql = require('mysql2/promise');
const mockDataService = require('./mockDataService');
const phpDataService = require('./phpDataService');

class UniversityDataService {
    constructor() {
        this.usePHPGateway = process.env.USE_PHP_GATEWAY === 'true';
        this.config = {
            host: process.env.DB_HOST || '10.154.12.186',
            port: process.env.DB_PORT || 3306,
            user: process.env.DB_USER || 'automat',
            password: process.env.DB_PASS || 'oki31xdc!#automat',
            database: process.env.DB_NAME || 'mydb',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            acquireTimeout: 60000,
            timeout: 60000,
            charset: 'utf8mb4'
        };
        
        this.pool = mysql.createPool(this.config);
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutos
    }
    
    async executeQuery(query, params = [], useCache = false) {
        const cacheKey = useCache ? `${query}-${JSON.stringify(params)}` : null;
        
        if (useCache && this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.cacheTimeout) {
                return { ...cached.data, source: 'cache' };
            }
            this.cache.delete(cacheKey);
        }
        
        try {
            const [rows] = await this.pool.execute(query, params);
            const response = { success: true, data: rows, source: 'university' };
            
            if (useCache) {
                this.cache.set(cacheKey, { data: response, timestamp: Date.now() });
            }
            
            return response;
        } catch (error) {
            console.warn('⚠️ Universidad no disponible, usando datos mock:', error.message);
            return await mockDataService.executeQuery(query, params, useCache);
        }
    }
    
    async getProjects(filters = {}) {
        if (this.usePHPGateway) {
            try {
                return await phpDataService.getProjects();
            } catch (error) {
                console.warn('PHP Gateway no disponible, usando conexión directa');
            }
        }
        
        try {
            let query = `
                SELECT p.*, c.companyName 
                FROM project p 
                LEFT JOIN company c ON p.company_idcompany = c.idcompany
            `;
            
            const conditions = [];
            const params = [];
            
            if (filters.status) {
                conditions.push('p.status = ?');
                params.push(filters.status);
            }
            
            if (conditions.length > 0) {
                query += ' WHERE ' + conditions.join(' AND ');
            }
            
            query += ' ORDER BY p.startDate DESC';
            return this.executeQuery(query, params, true);
        } catch (error) {
            console.warn('Fallback a mock projects');
            return await mockDataService.getProjects();
        }
    }
    
    async createProject(projectData) {
        const query = `
            INSERT INTO project (projectName, description, startDate, endDate, company_idcompany)
            VALUES (?, ?, ?, ?, ?)
        `;
        
        const params = [
            projectData.projectName || projectData.name,
            projectData.description,
            projectData.startDate || projectData.start_date,
            projectData.endDate || projectData.end_date,
            projectData.company_idcompany || projectData.client_id
        ];
        
        return this.executeQuery(query, params);
    }
    
    async getCompanies() {
        try {
            return this.executeQuery('SELECT * FROM company ORDER BY companyName', [], true);
        } catch (error) {
            console.warn('Fallback a mock companies');
            return await mockDataService.getCompanies();
        }
    }
    
    async getUsers() {
        if (this.usePHPGateway) {
            try {
                return await phpDataService.getUsers();
            } catch (error) {
                console.warn('PHP Gateway no disponible para users');
            }
        }
        
        try {
            return this.executeQuery('SELECT * FROM sysuser ORDER BY userName', [], true);
        } catch (error) {
            console.warn('Fallback a mock users');
            return await mockDataService.getUsers();
        }
    }
    
    async getTasks() {
        if (this.usePHPGateway) {
            try {
                return await phpDataService.getTasks();
            } catch (error) {
                console.warn('PHP Gateway no disponible para tasks');
            }
        }
        
        try {
            return this.executeQuery(`
                SELECT t.*, p.projectName 
                FROM task t 
                LEFT JOIN task_has_project thp ON t.idtask = thp.task_idtask
                LEFT JOIN project p ON thp.project_idproject = p.idproject
                ORDER BY t.idtask DESC
            `, [], true);
        } catch (error) {
            console.warn('Fallback a mock tasks');
            return await mockDataService.getTasks();
        }
    }
    
    async getServices() {
        if (this.usePHPGateway) {
            try {
                return await phpDataService.getServices();
            } catch (error) {
                console.warn('PHP Gateway no disponible para services');
            }
        }
        
        try {
            return this.executeQuery('SELECT * FROM advisory_request ORDER BY created_at DESC', [], true);
        } catch (error) {
            console.warn('Fallback a mock services');
            return await mockDataService.getServices();
        }
    }
    
    async createService(serviceData) {
        if (this.usePHPGateway) {
            try {
                return await phpDataService.createService(serviceData);
            } catch (error) {
                console.warn('PHP Gateway no disponible para create service');
            }
        }
        
        try {
            const result = await this.executeQuery(
                'INSERT INTO advisory_request (title, description, advisory_type, requested_date, requested_time, priority, sysuser_idsysuser, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
                [
                    serviceData.title,
                    serviceData.description,
                    serviceData.advisory_type,
                    serviceData.requested_date,
                    serviceData.requested_time,
                    serviceData.priority || 'media',
                    serviceData.sysuser_idsysuser || 1,
                    'pendiente'
                ]
            );
            return { success: true, data: { insertId: result.data.insertId }, source: 'university' };
        } catch (error) {
            console.warn('Fallback a mock service creation');
            return await mockDataService.createService(serviceData);
        }
    }
    
    async testConnection() {
        try {
            const connection = await this.pool.getConnection();
            console.log('✅ Conexión universidad exitosa');
            
            const [tables] = await connection.execute('SHOW TABLES');
            console.log('📋 Tablas disponibles:', tables.length);
            
            connection.release();
            return true;
        } catch (error) {
            console.warn('⚠️ Universidad no disponible, usando modo mock');
            return await mockDataService.testConnection();
        }
    }
    
    async createTask(taskData) {
        try {
            // Crear tarea
            const taskResult = await this.executeQuery(
                'INSERT INTO task (description) VALUES (?)',
                [taskData.description || taskData.title]
            );
            
            const taskId = taskResult.data.insertId;
            
            // Asociar con proyecto si se proporciona
            if (taskData.projectId) {
                await this.executeQuery(
                    'INSERT INTO task_has_project (task_idtask, project_idproject, taskStatus_idtaskStatus) VALUES (?, ?, ?)',
                    [taskId, taskData.projectId, 1] // 1 = pendiente por defecto
                );
            }
            
            return { success: true, taskId, data: { insertId: taskId } };
        } catch (error) {
            console.error('Error creating task:', error.message);
            throw error;
        }
    }
    
    async createCompany(companyData) {
        const query = `
            INSERT INTO company (companyName, email, phone)
            VALUES (?, ?, ?)
        `;
        
        const params = [
            companyData.companyName || companyData.name,
            companyData.email,
            companyData.phone
        ];
        
        return this.executeQuery(query, params);
    }
    
    clearCache() {
        this.cache.clear();
    }
}

module.exports = new UniversityDataService();