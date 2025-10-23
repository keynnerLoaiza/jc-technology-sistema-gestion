// CacheManager.js - Sistema de caché mejorado
class CacheManager {
    constructor(maxSize = 100, defaultTTL = 5 * 60 * 1000) {
        this.cache = new Map();
        this.timers = new Map();
        this.maxSize = maxSize;
        this.defaultTTL = defaultTTL;
        this.accessCount = new Map();
    }

    init() {
        console.log('🗄️ CacheManager inicializado');
    }

    set(key, value, ttl = this.defaultTTL) {
        if (this.cache.size >= this.maxSize) {
            this.evictLeastUsed();
        }

        this.cache.set(key, value);
        this.accessCount.set(key, 0);
        
        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
        }

        const timer = setTimeout(() => {
            this.delete(key);
        }, ttl);
        
        this.timers.set(key, timer);
    }

    get(key) {
        if (!this.cache.has(key)) return null;
        
        this.accessCount.set(key, this.accessCount.get(key) + 1);
        return this.cache.get(key);
    }

    delete(key) {
        this.cache.delete(key);
        this.accessCount.delete(key);
        
        if (this.timers.has(key)) {
            clearTimeout(this.timers.get(key));
            this.timers.delete(key);
        }
    }

    evictLeastUsed() {
        let leastUsedKey = null;
        let minAccess = Infinity;

        for (const [key, count] of this.accessCount) {
            if (count < minAccess) {
                minAccess = count;
                leastUsedKey = key;
            }
        }

        if (leastUsedKey) {
            this.delete(leastUsedKey);
        }
    }

    clear() {
        this.cache.clear();
        this.accessCount.clear();
        this.timers.forEach(timer => clearTimeout(timer));
        this.timers.clear();
    }
}

// Router.js - Sistema de enrutamiento simple
class Router {
    constructor() {
        this.routes = new Map();
        this.currentRoute = null;
    }

    init() {
        console.log('🛣️ Router inicializado');
    }

    addRoute(path, handler) {
        this.routes.set(path, handler);
    }

    navigate(path) {
        const handler = this.routes.get(path);
        if (handler) {
            this.currentRoute = path;
            handler();
        }
    }
}

// EventBus.js - Sistema de eventos
class EventBus {
    constructor() {
        this.events = new Map();
    }

    init() {
        console.log('📡 EventBus inicializado');
    }

    on(event, callback) {
        if (!this.events.has(event)) {
            this.events.set(event, []);
        }
        this.events.get(event).push(callback);
    }

    emit(event, data) {
        const callbacks = this.events.get(event);
        if (callbacks) {
            callbacks.forEach(callback => callback(data));
        }
    }

    off(event, callback) {
        const callbacks = this.events.get(event);
        if (callbacks) {
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }
}

// StateManager.js - Gestión de estado
class StateManager {
    constructor() {
        this.state = {};
        this.subscribers = new Map();
    }

    setState(key, value) {
        this.state[key] = value;
        this.notifySubscribers(key, value);
    }

    getState(key) {
        return this.state[key];
    }

    subscribe(key, callback) {
        if (!this.subscribers.has(key)) {
            this.subscribers.set(key, []);
        }
        this.subscribers.get(key).push(callback);
    }

    notifySubscribers(key, value) {
        const callbacks = this.subscribers.get(key);
        if (callbacks) {
            callbacks.forEach(callback => callback(value));
        }
    }
}

// DynamicRenderer.js - Renderizado dinámico seguro
class DynamicRenderer {
    constructor() {
        this.templates = new Map();
    }

    render(template, data, container) {
        if (typeof template === 'string') {
            const safeHTML = this.interpolate(template, this.sanitizeData(data));
            this.safeSetHTML(container, safeHTML);
        } else if (typeof template === 'function') {
            const safeHTML = template(this.sanitizeData(data));
            this.safeSetHTML(container, safeHTML);
        }
    }

    sanitizeData(data) {
        if (typeof data !== 'object' || data === null) {
            return typeof data === 'string' ? this.escapeHTML(data) : data;
        }

        if (Array.isArray(data)) {
            return data.map(item => this.sanitizeData(item));
        }

        const sanitized = {};
        for (const [key, value] of Object.entries(data)) {
            sanitized[key] = this.sanitizeData(value);
        }
        return sanitized;
    }

    escapeHTML(str) {
        if (typeof str !== 'string') return str;
        
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;');
    }

    safeSetHTML(container, html) {
        // Crear un elemento temporal para validar el HTML
        const temp = document.createElement('div');
        temp.innerHTML = html;
        
        // Remover scripts y eventos peligrosos
        const scripts = temp.querySelectorAll('script');
        scripts.forEach(script => script.remove());
        
        const elements = temp.querySelectorAll('*');
        elements.forEach(el => {
            // Remover atributos de eventos
            Array.from(el.attributes).forEach(attr => {
                if (attr.name.startsWith('on')) {
                    el.removeAttribute(attr.name);
                }
            });
        });
        
        container.innerHTML = temp.innerHTML;
    }

    interpolate(template, data) {
        return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
            return data[key] || '';
        });
    }
}

// Controladores básicos
class DashboardController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
    }

    async init() {
        console.log('📊 Dashboard inicializado');
        this.render();
    }

    render() {
        if (this.view.container) {
            this.view.container.innerHTML = `
                <div class="page-header">
                    <h1 class="page-title">Dashboard</h1>
                    <p class="page-subtitle">Resumen de actividad reciente</p>
                </div>
                <div class="dashboard-stats">
                    <div class="stat-card">
                        <h3>Proyectos Activos</h3>
                        <div class="stat-number">24</div>
                    </div>
                    <div class="stat-card">
                        <h3>Tareas Pendientes</h3>
                        <div class="stat-number">12</div>
                    </div>
                </div>
            `;
        }
    }
}

class ProjectController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
    }

    async init() {
        console.log('📁 Proyectos inicializado');
        this.render();
    }

    render() {
        if (this.view.container) {
            this.view.container.innerHTML = `
                <div class="page-header">
                    <h1 class="page-title">Gestión de Proyectos</h1>
                    <button class="btn btn-primary" onclick="projectController.showCreateModal()">
                        Nuevo Proyecto
                    </button>
                </div>
                <div class="projects-grid" id="projects-grid">
                    <div class="loading-skeleton">Cargando proyectos...</div>
                </div>
            `;
            this.loadProjects();
        }
    }

    async loadProjects() {
        try {
            const api = new ApiService();
            const projects = await api.getProjects();
            const grid = document.getElementById('projects-grid');
            
            if (projects && projects.length > 0) {
                grid.innerHTML = '';
                projects.forEach(project => {
                    const card = document.createElement('div');
                    card.className = 'project-card';
                    
                    const title = document.createElement('h3');
                    title.textContent = project.nombre || 'Proyecto sin nombre';
                    
                    const desc = document.createElement('p');
                    desc.textContent = project.descripcion || 'Sin descripción';
                    
                    const status = document.createElement('div');
                    status.className = 'project-status';
                    status.textContent = project.estado || 'Sin estado';
                    
                    card.appendChild(title);
                    card.appendChild(desc);
                    card.appendChild(status);
                    grid.appendChild(card);
                });
            } else {
                const message = document.createElement('p');
                message.textContent = 'No hay proyectos disponibles';
                grid.appendChild(message);
            }
        } catch (error) {
            console.error('Error cargando proyectos:', error);
            document.getElementById('projects-grid').innerHTML = '<p>Error cargando proyectos</p>';
        }
    }

    showCreateModal() {
        alert('Función de crear proyecto - Por implementar');
    }
}

class TaskController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
    }

    async init() {
        console.log('✅ Tareas inicializado');
        this.render();
    }

    render() {
        if (this.view.container) {
            this.view.container.innerHTML = `
                <div class="page-header">
                    <h1 class="page-title">Gestión de Tareas</h1>
                </div>
                <div class="kanban-board" id="kanban-board">
                    <div class="loading-skeleton">Cargando tareas...</div>
                </div>
            `;
            this.loadTasks();
        }
    }

    async loadTasks() {
        try {
            const api = new ApiService();
            const tasks = await api.getTasks();
            const board = document.getElementById('kanban-board');
            
            const todoTasks = tasks.filter(t => t.estado === 'pendiente');
            const inProgressTasks = tasks.filter(t => t.estado === 'en_progreso');
            const doneTasks = tasks.filter(t => t.estado === 'completada');

            board.innerHTML = '';
            
            // Crear columnas de forma segura
            const columns = [
                { title: 'Por Hacer', tasks: todoTasks },
                { title: 'En Progreso', tasks: inProgressTasks },
                { title: 'Completado', tasks: doneTasks }
            ];
            
            columns.forEach(column => {
                const columnDiv = document.createElement('div');
                columnDiv.className = 'kanban-column';
                
                const header = document.createElement('h3');
                header.textContent = `${column.title} (${column.tasks.length})`;
                columnDiv.appendChild(header);
                
                column.tasks.forEach(task => {
                    const taskCard = document.createElement('div');
                    taskCard.className = 'task-card';
                    taskCard.textContent = task.titulo || 'Tarea sin título';
                    columnDiv.appendChild(taskCard);
                });
                
                board.appendChild(columnDiv);
            });
        } catch (error) {
            console.error('Error cargando tareas:', error);
            document.getElementById('kanban-board').innerHTML = '<p>Error cargando tareas</p>';
        }
    }
}

// Controladores placeholder para otros módulos
class UserController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
    }
    async init() {
        console.log('👥 Usuarios inicializado');
        if (this.view.container) {
            this.view.container.innerHTML = '<h1>Gestión de Usuarios</h1><p>Módulo en desarrollo...</p>';
        }
    }
}

class ServiceController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
    }
    async init() {
        console.log('🛠️ Servicios inicializado');
        if (this.view.container) {
            this.view.container.innerHTML = '<h1>Servicios</h1><p>Módulo en desarrollo...</p>';
        }
    }
}

class RoleController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
    }
    async init() {
        console.log('🔐 Roles inicializado');
        if (this.view.container) {
            this.view.container.innerHTML = '<h1>Roles y Permisos</h1><p>Módulo en desarrollo...</p>';
        }
    }
}

class ProfileController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
    }
    async init() {
        console.log('👤 Perfil inicializado');
        if (this.view.container) {
            this.view.container.innerHTML = '<h1>Mi Perfil</h1><p>Módulo en desarrollo...</p>';
        }
    }
}

// Views placeholder
class DashboardView {}
class UserView {}
class ServiceView {}
class RoleView {}
class ProfileView {}

// Models placeholder
class UserModel {}
class ServiceModel {}
class RoleModel {}