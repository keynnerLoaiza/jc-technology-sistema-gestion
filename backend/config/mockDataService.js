// backend/config/mockDataService.js - Datos mock para desarrollo local
class MockDataService {
    constructor() {
        this.mockProjects = [
            {
                id: 1,
                idproject: 1,
                projectName: "Sistema de Gestión Empresarial",
                description: "Desarrollo de sistema completo de gestión para empresa",
                startDate: "2025-01-01",
                endDate: "2025-06-30",
                status: "active",
                priority: "alta",
                progress: 65,
                companyName: "TechCorp S.A.S",
                created_at: "2025-01-01T00:00:00Z"
            },
            {
                id: 2,
                idproject: 2,
                projectName: "App Móvil de Ventas",
                description: "Aplicación móvil para gestión de ventas en campo",
                startDate: "2025-01-15",
                endDate: "2025-04-15",
                status: "planning",
                priority: "media",
                progress: 25,
                companyName: "VentasFácil Ltda",
                created_at: "2025-01-15T00:00:00Z"
            },
            {
                id: 3,
                idproject: 3,
                projectName: "Dashboard Analytics",
                description: "Dashboard de análisis de datos y métricas",
                startDate: "2024-12-01",
                endDate: "2025-02-28",
                status: "completed",
                priority: "baja",
                progress: 100,
                companyName: "DataInsight Co.",
                created_at: "2024-12-01T00:00:00Z"
            }
        ];

        this.mockTasks = [
            {
                id: 1,
                idtask: 1,
                title: "Diseño de Base de Datos",
                description: "Crear esquema de base de datos",
                status: "completada",
                projectId: 1,
                projectName: "Sistema de Gestión Empresarial",
                created_at: "2025-01-02T00:00:00Z"
            },
            {
                id: 2,
                idtask: 2,
                title: "Desarrollo API REST",
                description: "Implementar endpoints de la API",
                status: "en_progreso",
                projectId: 1,
                projectName: "Sistema de Gestión Empresarial",
                created_at: "2025-01-05T00:00:00Z"
            },
            {
                id: 3,
                idtask: 3,
                title: "Interfaz de Usuario",
                description: "Diseñar y desarrollar frontend",
                status: "pendiente",
                projectId: 1,
                projectName: "Sistema de Gestión Empresarial",
                created_at: "2025-01-10T00:00:00Z"
            },
            {
                id: 4,
                idtask: 4,
                title: "Prototipo Móvil",
                description: "Crear prototipo de la aplicación móvil",
                status: "pendiente",
                projectId: 2,
                projectName: "App Móvil de Ventas",
                created_at: "2025-01-16T00:00:00Z"
            }
        ];

        this.mockUsers = [
            {
                id: 1,
                idsysuser: 1,
                userName: "admin",
                userLastname: "Administrator",
                email: "admin@jctechnology.com",
                role: "admin",
                status: "active"
            },
            {
                id: 2,
                idsysuser: 2,
                userName: "juan.perez",
                userLastname: "Pérez",
                email: "juan.perez@jctechnology.com",
                role: "user",
                status: "active"
            },
            {
                id: 3,
                idsysuser: 3,
                userName: "maria.garcia",
                userLastname: "García",
                email: "maria.garcia@jctechnology.com",
                role: "user",
                status: "active"
            }
        ];

        this.mockCompanies = [
            {
                id: 1,
                idcompany: 1,
                companyName: "TechCorp S.A.S",
                email: "contacto@techcorp.com",
                phone: "+57 300 123 4567"
            },
            {
                id: 2,
                idcompany: 2,
                companyName: "VentasFácil Ltda",
                email: "info@ventasfacil.com",
                phone: "+57 301 234 5678"
            },
            {
                id: 3,
                idcompany: 3,
                companyName: "DataInsight Co.",
                email: "hello@datainsight.co",
                phone: "+57 302 345 6789"
            }
        ];

        this.mockServices = [
            {
                id: 1,
                title: "Asesoría en Arquitectura de Software",
                description: "Consultoría para definir arquitectura del sistema",
                advisory_type: "asesoria",
                requested_date: "2025-01-25",
                requested_time: "10:00",
                status: "pendiente",
                priority: "alta",
                sysuser_idsysuser: 2,
                created_at: "2025-01-20T00:00:00Z"
            },
            {
                id: 2,
                title: "Consultoría en Base de Datos",
                description: "Optimización de consultas y rendimiento",
                advisory_type: "consultoria",
                requested_date: "2025-01-28",
                requested_time: "14:00",
                status: "confirmada",
                priority: "media",
                sysuser_idsysuser: 3,
                created_at: "2025-01-22T00:00:00Z"
            },
            {
                id: 3,
                title: "Asesoría en Frontend",
                description: "Ayuda con componentes React y estado global",
                advisory_type: "asesoria",
                requested_date: "2025-02-01",
                requested_time: "11:00",
                status: "en_progreso",
                priority: "media",
                sysuser_idsysuser: 1,
                created_at: "2025-01-23T00:00:00Z"
            }
        ];
    }

    async executeQuery(query, params = []) {
        // Simular delay de red
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const queryLower = query.toLowerCase();
        
        // Simular diferentes tipos de consultas
        if (queryLower.includes('select') && queryLower.includes('project')) {
            return { success: true, data: this.mockProjects, source: 'mock' };
        }
        
        if (queryLower.includes('select') && queryLower.includes('task')) {
            return { success: true, data: this.mockTasks, source: 'mock' };
        }
        
        if (queryLower.includes('select') && queryLower.includes('sysuser')) {
            return { success: true, data: this.mockUsers, source: 'mock' };
        }
        
        if (queryLower.includes('select') && queryLower.includes('company')) {
            return { success: true, data: this.mockCompanies, source: 'mock' };
        }
        
        if (queryLower.includes('select') && (queryLower.includes('service') || queryLower.includes('advisory'))) {
            return { success: true, data: this.mockServices, source: 'mock' };
        }
        
        if (queryLower.includes('insert')) {
            return { success: true, data: { insertId: Date.now() }, source: 'mock' };
        }
        
        if (queryLower.includes('update') || queryLower.includes('delete')) {
            return { success: true, data: { affectedRows: 1 }, source: 'mock' };
        }
        
        return { success: true, data: [], source: 'mock' };
    }

    async getProjects() {
        await new Promise(resolve => setTimeout(resolve, 200));
        return { success: true, data: this.mockProjects, source: 'mock' };
    }

    async createProject(projectData) {
        await new Promise(resolve => setTimeout(resolve, 300));
        const newProject = {
            id: Date.now(),
            idproject: Date.now(),
            ...projectData,
            created_at: new Date().toISOString()
        };
        this.mockProjects.push(newProject);
        return { success: true, data: { insertId: newProject.id }, source: 'mock' };
    }

    async getCompanies() {
        await new Promise(resolve => setTimeout(resolve, 150));
        return { success: true, data: this.mockCompanies, source: 'mock' };
    }

    async getUsers() {
        await new Promise(resolve => setTimeout(resolve, 150));
        return { success: true, data: this.mockUsers, source: 'mock' };
    }

    async getTasks() {
        await new Promise(resolve => setTimeout(resolve, 200));
        return { success: true, data: this.mockTasks, source: 'mock' };
    }
    
    async getServices() {
        await new Promise(resolve => setTimeout(resolve, 150));
        return { success: true, data: this.mockServices, source: 'mock' };
    }
    
    async createService(serviceData) {
        await new Promise(resolve => setTimeout(resolve, 250));
        const newService = {
            id: Date.now(),
            ...serviceData,
            created_at: new Date().toISOString()
        };
        this.mockServices.push(newService);
        return { success: true, data: { insertId: newService.id }, source: 'mock' };
    }

    async createTask(taskData) {
        await new Promise(resolve => setTimeout(resolve, 250));
        const newTask = {
            id: Date.now(),
            idtask: Date.now(),
            ...taskData,
            status: 'pendiente',
            created_at: new Date().toISOString()
        };
        this.mockTasks.push(newTask);
        return { success: true, taskId: newTask.id, data: { insertId: newTask.id }, source: 'mock' };
    }

    async testConnection() {
        console.log('✅ Mock data service connected');
        return true;
    }

    clearCache() {
        console.log('🧹 Mock cache cleared');
    }
}

module.exports = new MockDataService();