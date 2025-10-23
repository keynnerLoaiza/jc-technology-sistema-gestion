// DIContainer.js - Contenedor de inyección de dependencias
class DIContainer {
    constructor() {
        this.services = new Map();
        this.singletons = new Map();
        this.factories = new Map();
    }

    // Registrar servicio
    register(name, factory, options = {}) {
        this.services.set(name, {
            factory,
            singleton: options.singleton || false,
            dependencies: options.dependencies || [],
            lazy: options.lazy || false
        });
        return this;
    }

    // Registrar singleton
    singleton(name, factory, dependencies = []) {
        return this.register(name, factory, { singleton: true, dependencies });
    }

    // Registrar factory
    factory(name, factory, dependencies = []) {
        return this.register(name, factory, { dependencies });
    }

    // Resolver dependencia
    resolve(name) {
        const service = this.services.get(name);
        if (!service) {
            throw new Error(`Service '${name}' not found`);
        }

        // Si es singleton y ya existe, devolverlo
        if (service.singleton && this.singletons.has(name)) {
            return this.singletons.get(name);
        }

        // Resolver dependencias
        const dependencies = service.dependencies.map(dep => this.resolve(dep));
        
        // Crear instancia
        const instance = service.factory(...dependencies);

        // Guardar singleton
        if (service.singleton) {
            this.singletons.set(name, instance);
        }

        return instance;
    }

    // Verificar si existe servicio
    has(name) {
        return this.services.has(name);
    }

    // Limpiar container
    clear() {
        this.services.clear();
        this.singletons.clear();
        this.factories.clear();
    }

    // Obtener información de servicios
    getServiceInfo() {
        const info = {};
        this.services.forEach((service, name) => {
            info[name] = {
                singleton: service.singleton,
                dependencies: service.dependencies,
                instantiated: this.singletons.has(name)
            };
        });
        return info;
    }
}

// BaseRepository.js - Repositorio base
class BaseRepository {
    constructor(apiService, cacheManager) {
        this.api = apiService;
        this.cache = cacheManager;
        this.entityName = this.constructor.name.replace('Repository', '').toLowerCase();
    }

    async findAll(options = {}) {
        const cacheKey = `${this.entityName}_all_${JSON.stringify(options)}`;
        
        let data = this.cache.get(cacheKey);
        if (!data) {
            data = await this.api.get(`/${this.entityName}`, options);
            this.cache.set(cacheKey, data, 5 * 60 * 1000); // 5 minutos
        }
        
        return data;
    }

    async findById(id) {
        const cacheKey = `${this.entityName}_${id}`;
        
        let data = this.cache.get(cacheKey);
        if (!data) {
            data = await this.api.get(`/${this.entityName}/${id}`);
            this.cache.set(cacheKey, data, 10 * 60 * 1000); // 10 minutos
        }
        
        return data;
    }

    async create(entity) {
        const result = await this.api.post(`/${this.entityName}`, entity);
        this.invalidateCache();
        return result;
    }

    async update(id, entity) {
        const result = await this.api.put(`/${this.entityName}/${id}`, entity);
        this.invalidateCache();
        this.cache.delete(`${this.entityName}_${id}`);
        return result;
    }

    async delete(id) {
        const result = await this.api.delete(`/${this.entityName}/${id}`);
        this.invalidateCache();
        return result;
    }

    invalidateCache() {
        this.cache.invalidatePattern(`${this.entityName}_`);
    }
}

// ProjectRepository.js - Repositorio de proyectos
class ProjectRepository extends BaseRepository {
    async getProjectsWithTasks() {
        const cacheKey = 'projects_with_tasks';
        
        let data = this.cache.get(cacheKey);
        if (!data) {
            data = await this.api.get('/projects?include=tasks');
            this.cache.set(cacheKey, data, 2 * 60 * 1000);
        }
        
        return data;
    }

    async getProjectsByStatus(status) {
        return this.findAll({ filter: { status } });
    }

    async getProjectMetrics(projectId) {
        const cacheKey = `project_metrics_${projectId}`;
        
        let metrics = this.cache.get(cacheKey);
        if (!metrics) {
            const project = await this.findById(projectId);
            const tasks = await this.api.get(`/projects/${projectId}/tasks`);
            
            metrics = {
                totalTasks: tasks.length,
                completedTasks: tasks.filter(t => t.status === 'completed').length,
                progress: tasks.length > 0 ? 
                    (tasks.filter(t => t.status === 'completed').length / tasks.length) * 100 : 0,
                daysRemaining: this.calculateDaysRemaining(project.endDate)
            };
            
            this.cache.set(cacheKey, metrics, 30 * 60 * 1000); // 30 minutos
        }
        
        return metrics;
    }

    calculateDaysRemaining(endDate) {
        const end = new Date(endDate);
        const now = new Date();
        const diffTime = end - now;
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
}

// ErrorHandler.js - Manejador de errores centralizado
class ErrorHandler {
    constructor(logger, notificationService) {
        this.logger = logger;
        this.notificationService = notificationService;
        this.errorCounts = new Map();
        this.setupGlobalHandlers();
    }

    setupGlobalHandlers() {
        // Errores no capturados
        window.addEventListener('error', (event) => {
            this.handle(event.error, { 
                type: 'unhandled_error',
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno
            });
        });

        // Promesas rechazadas
        window.addEventListener('unhandledrejection', (event) => {
            this.handle(event.reason, { type: 'unhandled_promise' });
        });
    }

    handle(error, context = {}) {
        const errorInfo = {
            message: error.message || 'Unknown error',
            stack: error.stack,
            timestamp: new Date().toISOString(),
            context,
            type: this.getErrorType(error),
            count: this.incrementErrorCount(error.message)
        };

        this.logger.error(errorInfo);

        // No mostrar errores repetitivos
        if (errorInfo.count > 3) {
            return errorInfo;
        }

        switch (errorInfo.type) {
            case 'VALIDATION_ERROR':
                this.notificationService.showError(error.message);
                break;
            case 'NETWORK_ERROR':
                this.notificationService.showError('Problema de conexión. Intente nuevamente.');
                break;
            case 'AUTHORIZATION_ERROR':
                this.notificationService.showError('Acceso denegado.');
                setTimeout(() => window.location.href = '/login', 2000);
                break;
            case 'RATE_LIMIT_ERROR':
                this.notificationService.showWarning('Demasiadas solicitudes. Espere un momento.');
                break;
            default:
                this.notificationService.showError('Ocurrió un error inesperado.');
        }

        return errorInfo;
    }

    getErrorType(error) {
        if (error.name === 'ValidationError') return 'VALIDATION_ERROR';
        if (error.message?.includes('fetch') || error.message?.includes('network')) return 'NETWORK_ERROR';
        if (error.status === 401 || error.status === 403) return 'AUTHORIZATION_ERROR';
        if (error.status === 429) return 'RATE_LIMIT_ERROR';
        if (error.message?.includes('Too many requests')) return 'RATE_LIMIT_ERROR';
        return 'UNKNOWN_ERROR';
    }

    incrementErrorCount(message) {
        const count = (this.errorCounts.get(message) || 0) + 1;
        this.errorCounts.set(message, count);
        
        // Limpiar contadores antiguos cada 5 minutos
        setTimeout(() => {
            this.errorCounts.delete(message);
        }, 5 * 60 * 1000);
        
        return count;
    }

    clearErrorCounts() {
        this.errorCounts.clear();
    }
}

// Logger.js - Sistema de logging
class Logger {
    constructor(level = 'info') {
        this.level = level;
        this.levels = { error: 0, warn: 1, info: 2, debug: 3 };
        this.logs = [];
        this.maxLogs = 1000;
    }

    log(level, message, data = {}) {
        if (this.levels[level] <= this.levels[this.level]) {
            const logEntry = {
                timestamp: new Date().toISOString(),
                level,
                message,
                data,
                url: window.location.href,
                userAgent: navigator.userAgent
            };

            this.logs.push(logEntry);
            
            // Mantener solo los últimos logs
            if (this.logs.length > this.maxLogs) {
                this.logs.shift();
            }

            // Enviar a consola
            console[level](message, data);

            // Enviar logs críticos al servidor
            if (level === 'error') {
                this.sendToServer(logEntry);
            }
        }
    }

    error(message, data) { this.log('error', message, data); }
    warn(message, data) { this.log('warn', message, data); }
    info(message, data) { this.log('info', message, data); }
    debug(message, data) { this.log('debug', message, data); }

    async sendToServer(logEntry) {
        try {
            await fetch('/api/logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(logEntry)
            });
        } catch (error) {
            console.error('Failed to send log to server:', error);
        }
    }

    getLogs(level = null) {
        return level ? 
            this.logs.filter(log => log.level === level) : 
            this.logs;
    }

    clearLogs() {
        this.logs = [];
    }
}

// NotificationService.js - Servicio de notificaciones
class NotificationService {
    constructor() {
        this.container = this.createContainer();
        this.notifications = [];
        this.maxNotifications = 5;
    }

    createContainer() {
        let container = document.getElementById('notifications-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notifications-container';
            container.className = 'notifications-container';
            container.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                pointer-events: none;
            `;
            document.body.appendChild(container);
        }
        return container;
    }

    show(message, type = 'info', duration = 5000) {
        const notification = this.createNotification(message, type);
        
        this.notifications.push(notification);
        this.container.appendChild(notification.element);

        // Remover notificaciones excesivas
        if (this.notifications.length > this.maxNotifications) {
            const oldest = this.notifications.shift();
            this.remove(oldest);
        }

        // Auto-remover
        if (duration > 0) {
            setTimeout(() => this.remove(notification), duration);
        }

        return notification;
    }

    createNotification(message, type) {
        const element = document.createElement('div');
        element.className = `notification notification-${type}`;
        element.style.cssText = `
            background: ${this.getBackgroundColor(type)};
            color: white;
            padding: 12px 16px;
            margin-bottom: 8px;
            border-radius: 4px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            pointer-events: auto;
            transform: translateX(100%);
            transition: transform 0.3s ease;
            max-width: 300px;
            word-wrap: break-word;
        `;

        element.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span>${message}</span>
                <button style="background: none; border: none; color: white; cursor: pointer; margin-left: 8px;">&times;</button>
            </div>
        `;

        const notification = { element, type, message };

        // Botón cerrar
        element.querySelector('button').addEventListener('click', () => {
            this.remove(notification);
        });

        // Animación de entrada
        setTimeout(() => {
            element.style.transform = 'translateX(0)';
        }, 10);

        return notification;
    }

    getBackgroundColor(type) {
        const colors = {
            success: '#10b981',
            error: '#ef4444',
            warning: '#f59e0b',
            info: '#3b82f6'
        };
        return colors[type] || colors.info;
    }

    remove(notification) {
        if (notification && notification.element.parentNode) {
            notification.element.style.transform = 'translateX(100%)';
            setTimeout(() => {
                if (notification.element.parentNode) {
                    notification.element.parentNode.removeChild(notification.element);
                }
            }, 300);

            const index = this.notifications.indexOf(notification);
            if (index > -1) {
                this.notifications.splice(index, 1);
            }
        }
    }

    showSuccess(message, duration) { return this.show(message, 'success', duration); }
    showError(message, duration) { return this.show(message, 'error', duration); }
    showWarning(message, duration) { return this.show(message, 'warning', duration); }
    showInfo(message, duration) { return this.show(message, 'info', duration); }

    clear() {
        this.notifications.forEach(notification => this.remove(notification));
    }
}

// Configuración del contenedor DI
const container = new DIContainer();

// Registrar servicios core
container
    .singleton('logger', () => new Logger('info'))
    .singleton('notificationService', () => new NotificationService())
    .singleton('errorHandler', (logger, notificationService) => 
        new ErrorHandler(logger, notificationService), 
        ['logger', 'notificationService'])
    .singleton('cacheManager', () => new Map()) // Usar IntelligentCache cuando esté disponible
    .singleton('apiService', () => window.secureApi || new ApiService())
    .singleton('projectRepository', (apiService, cacheManager) => 
        new ProjectRepository(apiService, cacheManager),
        ['apiService', 'cacheManager']);

// Exportar para uso global
window.DIContainer = DIContainer;
window.BaseRepository = BaseRepository;
window.ProjectRepository = ProjectRepository;
window.ErrorHandler = ErrorHandler;
window.Logger = Logger;
window.NotificationService = NotificationService;
window.container = container;