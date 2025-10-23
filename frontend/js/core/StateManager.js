// State Manager - Gestión global de estado para la aplicación
class StateManager {
    constructor() {
        this.state = {
            // Usuario y autenticación
            user: {
                data: null,
                isAuthenticated: false,
                permissions: [],
                preferences: {}
            },
            
            // Dashboard
            dashboard: {
                stats: {},
                activity: [],
                charts: {},
                loading: false,
                error: null,
                lastUpdate: null
            },
            
            // Proyectos
            projects: {
                data: [],
                filtered: [],
                current: null,
                loading: false,
                error: null,
                filters: {},
                pagination: { page: 1, limit: 12, total: 0 },
                view: 'grid' // 'grid' | 'list'
            },
            
            // Tareas
            tasks: {
                data: [],
                byProject: {},
                byStatus: {},
                current: null,
                loading: false,
                error: null,
                filters: {},
                kanbanColumns: []
            },
            
            // Usuarios
            users: {
                data: [],
                current: null,
                loading: false,
                error: null,
                roles: [],
                permissions: []
            },
            
            // Servicios
            services: {
                data: [],
                types: [],
                current: null,
                loading: false,
                error: null,
                workflow: {}
            },
            
            // UI State
            ui: {
                theme: 'light',
                sidebar: { collapsed: false },
                modals: {},
                notifications: [],
                loading: false,
                currentSection: 'dashboard'
            },
            
            // Cache metadata
            cache: {
                timestamps: {},
                invalidations: []
            }
        };
        
        this.subscribers = new Map();
        this.middleware = [];
        this.history = [];
        this.maxHistorySize = 50;
        
        this.init();
    }

    init() {
        // Cargar estado desde localStorage si existe
        this.loadPersistedState();
        
        // Configurar auto-save
        this.setupAutoSave();
        
        console.log('🗃️ StateManager inicializado');
    }

    // ===== CORE STATE METHODS =====
    
    setState(path, value, options = {}) {
        const { 
            merge = false, 
            silent = false, 
            persist = true,
            validate = true 
        } = options;

        // Validar el cambio si es necesario
        if (validate && !this.validateStateChange(path, value)) {
            throw new Error(`Invalid state change for path: ${path}`);
        }

        // Guardar estado anterior para history
        if (!silent) {
            this.saveToHistory();
        }

        // Aplicar middleware
        const processedValue = this.applyMiddleware('SET_STATE', { path, value, merge });
        
        // Actualizar estado
        const oldValue = this.getState(path);
        
        if (merge && typeof oldValue === 'object' && typeof processedValue.value === 'object') {
            this.setNestedProperty(this.state, path, { ...oldValue, ...processedValue.value });
        } else {
            this.setNestedProperty(this.state, path, processedValue.value);
        }

        // Actualizar timestamp de cache
        this.updateCacheTimestamp(path);

        // Notificar suscriptores
        if (!silent) {
            this.notifySubscribers(path, this.getState(path), oldValue);
        }

        // Persistir si es necesario
        if (persist) {
            this.persistState(path);
        }

        return this.getState(path);
    }

    getState(path = null) {
        if (!path) {
            return { ...this.state };
        }
        
        return this.getNestedProperty(this.state, path);
    }

    subscribe(path, callback, options = {}) {
        const { 
            immediate = false,
            once = false,
            deep = false 
        } = options;

        if (!this.subscribers.has(path)) {
            this.subscribers.set(path, []);
        }

        const subscription = {
            callback,
            once,
            deep,
            id: this.generateId()
        };

        this.subscribers.get(path).push(subscription);

        // Llamar inmediatamente si se solicita
        if (immediate) {
            callback(this.getState(path), null);
        }

        // Retornar función de desuscripción
        return () => this.unsubscribe(path, subscription.id);
    }

    unsubscribe(path, subscriptionId) {
        const subscribers = this.subscribers.get(path);
        if (subscribers) {
            const index = subscribers.findIndex(sub => sub.id === subscriptionId);
            if (index !== -1) {
                subscribers.splice(index, 1);
            }
        }
    }

    // ===== SPECIALIZED METHODS =====

    // Usuario
    setUser(userData) {
        this.setState('user.data', userData);
        this.setState('user.isAuthenticated', !!userData);
        
        if (userData?.permissions) {
            this.setState('user.permissions', userData.permissions);
        }
    }

    getUser() {
        return this.getState('user.data');
    }

    isAuthenticated() {
        return this.getState('user.isAuthenticated');
    }

    // Dashboard
    setDashboardStats(stats) {
        this.setState('dashboard.stats', stats, { merge: true });
        this.setState('dashboard.lastUpdate', Date.now());
    }

    addActivity(activity) {
        const currentActivity = this.getState('dashboard.activity') || [];
        const newActivity = [activity, ...currentActivity].slice(0, 50); // Mantener solo 50
        this.setState('dashboard.activity', newActivity);
    }

    // Proyectos
    setProjects(projects, pagination = null) {
        this.setState('projects.data', projects);
        this.setState('projects.loading', false);
        this.setState('projects.error', null);
        
        if (pagination) {
            this.setState('projects.pagination', pagination, { merge: true });
        }
        
        this.applyProjectFilters();
    }

    addProject(project) {
        const projects = this.getState('projects.data') || [];
        this.setState('projects.data', [project, ...projects]);
        this.applyProjectFilters();
    }

    updateProject(projectId, updates) {
        const projects = this.getState('projects.data') || [];
        const updatedProjects = projects.map(project => 
            project.id === projectId ? { ...project, ...updates } : project
        );
        this.setState('projects.data', updatedProjects);
        this.applyProjectFilters();
    }

    removeProject(projectId) {
        const projects = this.getState('projects.data') || [];
        const filteredProjects = projects.filter(project => project.id !== projectId);
        this.setState('projects.data', filteredProjects);
        this.applyProjectFilters();
    }

    setProjectFilters(filters) {
        this.setState('projects.filters', filters, { merge: true });
        this.applyProjectFilters();
    }

    applyProjectFilters() {
        const projects = this.getState('projects.data') || [];
        const filters = this.getState('projects.filters') || {};
        
        let filtered = [...projects];

        // Aplicar filtros
        if (filters.search) {
            const search = filters.search.toLowerCase();
            filtered = filtered.filter(project => 
                project.name.toLowerCase().includes(search) ||
                project.description?.toLowerCase().includes(search)
            );
        }

        if (filters.status) {
            filtered = filtered.filter(project => project.status === filters.status);
        }

        if (filters.priority) {
            filtered = filtered.filter(project => project.priority === filters.priority);
        }

        this.setState('projects.filtered', filtered, { silent: true });
    }

    // Tareas
    setTasks(tasks) {
        this.setState('tasks.data', tasks);
        this.setState('tasks.loading', false);
        this.setState('tasks.error', null);
        this.organizeTasks();
    }

    addTask(task) {
        const tasks = this.getState('tasks.data') || [];
        this.setState('tasks.data', [task, ...tasks]);
        this.organizeTasks();
    }

    updateTask(taskId, updates) {
        const tasks = this.getState('tasks.data') || [];
        const updatedTasks = tasks.map(task => 
            task.id === taskId ? { ...task, ...updates } : task
        );
        this.setState('tasks.data', updatedTasks);
        this.organizeTasks();
    }

    organizeTasks() {
        const tasks = this.getState('tasks.data') || [];
        
        // Organizar por proyecto
        const byProject = tasks.reduce((acc, task) => {
            const projectId = task.project_id || 'unassigned';
            if (!acc[projectId]) acc[projectId] = [];
            acc[projectId].push(task);
            return acc;
        }, {});

        // Organizar por estado
        const byStatus = tasks.reduce((acc, task) => {
            const status = task.status || 'pending';
            if (!acc[status]) acc[status] = [];
            acc[status].push(task);
            return acc;
        }, {});

        this.setState('tasks.byProject', byProject, { silent: true });
        this.setState('tasks.byStatus', byStatus, { silent: true });
    }

    // UI State
    setCurrentSection(section) {
        this.setState('ui.currentSection', section);
    }

    toggleSidebar() {
        const collapsed = this.getState('ui.sidebar.collapsed');
        this.setState('ui.sidebar.collapsed', !collapsed);
    }

    setTheme(theme) {
        this.setState('ui.theme', theme);
        document.body.className = theme === 'dark' ? 'dark-theme' : '';
    }

    showModal(modalId, data = {}) {
        this.setState(`ui.modals.${modalId}`, { visible: true, data });
    }

    hideModal(modalId) {
        this.setState(`ui.modals.${modalId}`, { visible: false, data: {} });
    }

    addNotification(notification) {
        const notifications = this.getState('ui.notifications') || [];
        const newNotification = {
            id: this.generateId(),
            timestamp: Date.now(),
            ...notification
        };
        
        this.setState('ui.notifications', [newNotification, ...notifications]);
        
        // Auto-remove después de un tiempo
        if (notification.autoRemove !== false) {
            setTimeout(() => {
                this.removeNotification(newNotification.id);
            }, notification.duration || 5000);
        }
    }

    removeNotification(notificationId) {
        const notifications = this.getState('ui.notifications') || [];
        const filtered = notifications.filter(n => n.id !== notificationId);
        this.setState('ui.notifications', filtered);
    }

    // Loading states
    setLoading(path, loading) {
        this.setState(`${path}.loading`, loading);
        if (loading) {
            this.setState(`${path}.error`, null);
        }
    }

    setError(path, error) {
        this.setState(`${path}.error`, error);
        this.setState(`${path}.loading`, false);
    }

    // ===== MIDDLEWARE SYSTEM =====
    
    addMiddleware(middleware) {
        this.middleware.push(middleware);
    }

    applyMiddleware(action, payload) {
        return this.middleware.reduce((acc, middleware) => {
            return middleware(action, acc);
        }, payload);
    }

    // ===== PERSISTENCE =====
    
    loadPersistedState() {
        try {
            const persistedState = localStorage.getItem('jc_app_state');
            if (persistedState) {
                const parsed = JSON.parse(persistedState);
                
                // Solo cargar ciertos campos
                const fieldsToLoad = ['ui.theme', 'ui.sidebar', 'user.preferences'];
                
                fieldsToLoad.forEach(field => {
                    const value = this.getNestedProperty(parsed, field);
                    if (value !== undefined) {
                        this.setNestedProperty(this.state, field, value);
                    }
                });
            }
        } catch (error) {
            console.warn('Error loading persisted state:', error);
        }
    }

    persistState(path = null) {
        try {
            const stateToPersist = {
                ui: {
                    theme: this.getState('ui.theme'),
                    sidebar: this.getState('ui.sidebar')
                },
                user: {
                    preferences: this.getState('user.preferences')
                }
            };
            
            localStorage.setItem('jc_app_state', JSON.stringify(stateToPersist));
        } catch (error) {
            console.warn('Error persisting state:', error);
        }
    }

    setupAutoSave() {
        // Guardar estado cada 30 segundos
        setInterval(() => {
            this.persistState();
        }, 30000);
    }

    // ===== HISTORY =====
    
    saveToHistory() {
        this.history.push({
            state: JSON.parse(JSON.stringify(this.state)),
            timestamp: Date.now()
        });
        
        if (this.history.length > this.maxHistorySize) {
            this.history.shift();
        }
    }

    undo() {
        if (this.history.length > 0) {
            const previousState = this.history.pop();
            this.state = previousState.state;
            this.notifyAllSubscribers();
        }
    }

    // ===== CACHE MANAGEMENT =====
    
    updateCacheTimestamp(path) {
        this.setState(`cache.timestamps.${path}`, Date.now(), { 
            silent: true, 
            persist: false 
        });
    }

    isCacheValid(path, maxAge = 300000) { // 5 minutos por defecto
        const timestamp = this.getState(`cache.timestamps.${path}`);
        return timestamp && (Date.now() - timestamp) < maxAge;
    }

    invalidateCache(pattern = null) {
        if (pattern) {
            const timestamps = this.getState('cache.timestamps') || {};
            Object.keys(timestamps).forEach(key => {
                if (key.includes(pattern)) {
                    delete timestamps[key];
                }
            });
            this.setState('cache.timestamps', timestamps, { silent: true });
        } else {
            this.setState('cache.timestamps', {}, { silent: true });
        }
    }

    // ===== UTILITY METHODS =====
    
    notifySubscribers(path, newValue, oldValue) {
        // Notificar suscriptores exactos
        const exactSubscribers = this.subscribers.get(path) || [];
        this.executeSubscribers(exactSubscribers, newValue, oldValue);

        // Notificar suscriptores de rutas padre (deep watching)
        for (const [subscriberPath, subscribers] of this.subscribers) {
            if (path.startsWith(subscriberPath + '.')) {
                const deepSubscribers = subscribers.filter(sub => sub.deep);
                this.executeSubscribers(deepSubscribers, newValue, oldValue);
            }
        }
    }

    executeSubscribers(subscribers, newValue, oldValue) {
        subscribers.forEach((subscription, index) => {
            try {
                subscription.callback(newValue, oldValue);
                
                if (subscription.once) {
                    subscribers.splice(index, 1);
                }
            } catch (error) {
                console.error('Error in state subscriber:', error);
            }
        });
    }

    notifyAllSubscribers() {
        for (const [path, subscribers] of this.subscribers) {
            const value = this.getState(path);
            this.executeSubscribers(subscribers, value, null);
        }
    }

    validateStateChange(path, value) {
        // Implementar validaciones específicas según el path
        if (path.includes('user.permissions') && !Array.isArray(value)) {
            return false;
        }
        
        if (path.includes('pagination.page') && (!Number.isInteger(value) || value < 1)) {
            return false;
        }
        
        return true;
    }

    setNestedProperty(obj, path, value) {
        const keys = path.split('.');
        let current = obj;
        
        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i];
            if (!(key in current) || typeof current[key] !== 'object') {
                current[key] = {};
            }
            current = current[key];
        }
        
        current[keys[keys.length - 1]] = value;
    }

    getNestedProperty(obj, path) {
        return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : undefined;
        }, obj);
    }

    generateId() {
        return Math.random().toString(36).substr(2, 9);
    }

    // ===== DEBUG METHODS =====
    
    getDebugInfo() {
        return {
            stateSize: JSON.stringify(this.state).length,
            subscribersCount: Array.from(this.subscribers.values()).reduce((acc, subs) => acc + subs.length, 0),
            historySize: this.history.length,
            cacheEntries: Object.keys(this.getState('cache.timestamps') || {}).length
        };
    }

    exportState() {
        return JSON.stringify(this.state, null, 2);
    }

    importState(stateJson) {
        try {
            const newState = JSON.parse(stateJson);
            this.state = newState;
            this.notifyAllSubscribers();
            return true;
        } catch (error) {
            console.error('Error importing state:', error);
            return false;
        }
    }
}