// Core Application - J&C Technology Dashboard
class App {
    constructor() {
        this.modules = new Map();
        this.currentModule = null;
        this.isInitialized = false;
        
        // Core services
        this.api = new ApiService();
        this.cache = new CacheManager();
        this.router = new Router();
        this.eventBus = new EventBus();
        
        this.init();
    }

    async init() {
        try {
            // Verificar autenticación
            await this.checkAuthentication();
            
            // Inicializar servicios core
            await this.initializeServices();
            
            // Inicializar state manager y renderer
            this.state = new StateManager();
            this.renderer = new DynamicRenderer();
            
            // Registrar módulos
            this.registerModules();
            
            // Configurar eventos globales
            this.setupGlobalEvents();
            
            // Cargar módulo inicial
            await this.loadInitialModule();
            
            // Ocultar loading y mostrar app
            this.showApplication();
            
            this.isInitialized = true;
            console.log('✅ App inicializada correctamente');
            
        } catch (error) {
            console.error('❌ Error inicializando app:', error);
            this.handleInitError(error);
        }
    }

    async checkAuthentication() {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = 'login.html';
            throw new Error('No authenticated');
        }

        try {
            const user = await this.api.get('/auth/verify');
            this.currentUser = user;
            this.updateUserInfo(user);
        } catch (error) {
            // Fallback a datos locales si falla la API
            this.currentUser = { 
                username: 'Admin', 
                role: 'Administrador',
                avatar: 'A'
            };
            this.updateUserInfo(this.currentUser);
        }
    }

    async initializeServices() {
        // Inicializar API service
        await this.api.init();
        
        // Configurar cache
        this.cache.init();
        
        // Configurar router
        this.router.init();
        
        // Configurar event bus
        this.eventBus.init();
    }

    registerModules() {
        // Registrar todos los módulos disponibles
        this.modules.set('dashboard', {
            controller: DashboardController,
            view: DashboardView,
            model: null,
            loaded: false
        });

        this.modules.set('proyectos', {
            controller: ProjectController,
            view: { container: null },
            model: null,
            loaded: false
        });

        this.modules.set('tareas', {
            controller: TaskController,
            view: { container: null },
            model: null,
            loaded: false
        });

        this.modules.set('usuarios', {
            controller: UserController,
            view: UserView,
            model: UserModel,
            loaded: false
        });

        this.modules.set('servicios', {
            controller: ServiceController,
            view: ServiceView,
            model: ServiceModel,
            loaded: false
        });

        this.modules.set('roles', {
            controller: RoleController,
            view: RoleView,
            model: RoleModel,
            loaded: false
        });

        this.modules.set('perfil', {
            controller: ProfileController,
            view: ProfileView,
            model: UserModel,
            loaded: false
        });
    }

    setupGlobalEvents() {
        // Navegación
        document.addEventListener('click', (e) => {
            const navLink = e.target.closest('.nav-link-optimized');
            if (navLink) {
                e.preventDefault();
                const section = navLink.dataset.section;
                if (section) {
                    this.navigateToModule(section);
                }
            }
        });

        // Logout
        document.getElementById('logout-btn')?.addEventListener('click', () => {
            this.logout();
        });

        // Búsqueda global
        document.getElementById('search-btn')?.addEventListener('click', () => {
            this.openGlobalSearch();
        });

        // Notificaciones
        document.getElementById('notifications-btn')?.addEventListener('click', () => {
            this.openNotifications();
        });

        // Cambio de tema
        document.getElementById('theme-toggle')?.addEventListener('click', () => {
            this.toggleTheme();
        });

        // Event bus listeners
        this.eventBus.on('module:loaded', (moduleName) => {
            console.log(`📦 Módulo ${moduleName} cargado`);
        });

        this.eventBus.on('data:updated', (data) => {
            this.handleDataUpdate(data);
        });

        this.eventBus.on('error:occurred', (error) => {
            this.handleError(error);
        });
    }

    async loadInitialModule() {
        // Cargar dashboard por defecto
        await this.navigateToModule('dashboard');
    }

    async navigateToModule(moduleName) {
        try {
            // Mostrar loading si es necesario
            if (!this.modules.get(moduleName)?.loaded) {
                this.showModuleLoading(moduleName);
            }

            // Descargar módulo anterior si existe
            if (this.currentModule) {
                await this.unloadModule(this.currentModule);
            }

            // Cargar nuevo módulo
            await this.loadModule(moduleName);
            
            // Actualizar navegación
            this.updateNavigation(moduleName);
            
            // Actualizar breadcrumb
            this.updateBreadcrumb(moduleName);
            
            this.currentModule = moduleName;
            
            // Emitir evento
            this.eventBus.emit('navigation:changed', moduleName);
            
        } catch (error) {
            console.error(`Error navegando a ${moduleName}:`, error);
            this.showError(`Error cargando ${moduleName}`);
        }
    }

    async loadModule(moduleName) {
        const moduleConfig = this.modules.get(moduleName);
        if (!moduleConfig) {
            throw new Error(`Módulo ${moduleName} no encontrado`);
        }

        try {
            // Lazy load del módulo si no está cargado
            if (!moduleConfig.loaded) {
                await this.lazyLoadModule(moduleName, moduleConfig);
            }

            // Obtener contenedor de la sección
            const sectionId = `${moduleName}-section`;
            let section = document.getElementById(sectionId);
            
            if (!section) {
                // Crear sección si no existe
                section = this.createModuleSection(moduleName);
            }

            // Inicializar controlador
            if (moduleConfig.controller) {
                const model = moduleConfig.model ? new moduleConfig.model() : null;
                const view = { container: section };
                const controller = new moduleConfig.controller(model, view);
                
                // Guardar instancias
                moduleConfig.instances = { controller, view, model };
                
                // Inicializar módulo
                await controller.init();
                
                // Hacer disponible globalmente para eventos onclick
                if (moduleName === 'proyectos') {
                    window.projectController = controller;
                } else if (moduleName === 'tareas') {
                    window.taskController = controller;
                }
            }

            // Mostrar sección
            this.showModuleSection(sectionId);
            
            moduleConfig.loaded = true;
            this.eventBus.emit('module:loaded', moduleName);
            
        } catch (error) {
            console.error(`Error cargando módulo ${moduleName}:`, error);
            this.showModuleError(moduleName, error);
        }
    }

    async lazyLoadModule(moduleName, moduleConfig) {
        // Cargar scripts del módulo dinámicamente
        const scripts = [
            `js/models/${this.getModelFileName(moduleName)}`,
            `js/views/${this.getViewFileName(moduleName)}`,
            `js/controllers/${this.getControllerFileName(moduleName)}`
        ];

        for (const script of scripts) {
            if (script.includes('null')) continue; // Skip si no hay modelo
            
            try {
                await this.loadScript(script);
            } catch (error) {
                console.warn(`Script ${script} no encontrado, usando fallback`);
            }
        }

        // Cargar CSS específico del módulo si existe
        const cssFile = `css/components/${moduleName}.css`;
        await this.loadCSS(cssFile).catch(() => {
            console.log(`CSS ${cssFile} no encontrado, usando estilos base`);
        });
    }

    loadScript(src) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    loadCSS(href) {
        return new Promise((resolve, reject) => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            link.onload = resolve;
            link.onerror = reject;
            document.head.appendChild(link);
        });
    }

    createModuleSection(moduleName) {
        const section = document.createElement('section');
        section.id = `${moduleName}-section`;
        section.className = 'content-section';
        
        const dashboardContent = document.querySelector('.dashboard-content');
        dashboardContent.appendChild(section);
        
        return section;
    }

    showModuleSection(sectionId) {
        // Ocultar todas las secciones
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });
        
        // Mostrar sección actual
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.add('active');
        }
    }

    async unloadModule(moduleName) {
        const moduleConfig = this.modules.get(moduleName);
        if (moduleConfig?.instances?.controller?.destroy) {
            await moduleConfig.instances.controller.destroy();
        }
    }

    updateNavigation(moduleName) {
        // Remover active de todos los links
        document.querySelectorAll('.nav-link-optimized').forEach(link => {
            link.classList.remove('active');
        });
        
        // Agregar active al link actual
        const activeLink = document.querySelector(`[data-section="${moduleName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    updateBreadcrumb(moduleName) {
        const breadcrumbTitles = {
            dashboard: 'Dashboard',
            proyectos: 'Proyectos',
            tareas: 'Tareas',
            usuarios: 'Usuarios',
            servicios: 'Servicios',
            roles: 'Roles y Permisos',
            perfil: 'Mi Perfil',
            analytics: 'Analytics',
            configuracion: 'Configuración'
        };
        
        const currentPage = document.getElementById('current-page');
        if (currentPage) {
            currentPage.textContent = breadcrumbTitles[moduleName] || moduleName;
        }
    }

    updateUserInfo(user) {
        const userAvatar = document.getElementById('user-avatar');
        const userName = document.getElementById('user-name');
        const userRole = document.getElementById('user-role');
        
        if (userAvatar) userAvatar.textContent = user.avatar || user.username?.charAt(0) || 'U';
        if (userName) userName.textContent = user.username || 'Usuario';
        if (userRole) userRole.textContent = user.role || 'Usuario';
    }

    showApplication() {
        const loadingScreen = document.getElementById('loading-screen');
        const dashboardContainer = document.getElementById('dashboard-container');
        
        if (loadingScreen) loadingScreen.style.display = 'none';
        if (dashboardContainer) dashboardContainer.classList.remove('app-hidden');
        
        // Inicializar iconos Feather
        if (window.feather) {
            feather.replace();
        }
    }

    showModuleLoading(moduleName) {
        const section = document.getElementById(`${moduleName}-section`);
        if (section) {
            section.innerHTML = `
                <div class="module-loading">
                    <div class="loading-skeleton">
                        <div class="skeleton-title"></div>
                        <div class="skeleton-text"></div>
                        <div class="skeleton-text"></div>
                    </div>
                </div>
            `;
        }
    }

    showModuleError(moduleName, error) {
        const section = document.getElementById(`${moduleName}-section`);
        if (section) {
            section.innerHTML = `
                <div class="module-error">
                    <h3>Error cargando ${moduleName}</h3>
                    <p>${error.message}</p>
                    <button onclick="app.navigateToModule('${moduleName}')" class="btn btn-primary">
                        Reintentar
                    </button>
                </div>
            `;
        }
    }

    // Utility methods
    getModelFileName(moduleName) {
        const modelMap = {
            proyectos: 'ProjectModel.js',
            tareas: 'TaskModel.js',
            usuarios: 'UserModel.js',
            servicios: 'ServiceModel.js',
            roles: 'RoleModel.js',
            perfil: 'UserModel.js'
        };
        return modelMap[moduleName] || null;
    }

    getViewFileName(moduleName) {
        const viewMap = {
            dashboard: 'DashboardView.js',
            proyectos: 'ProjectView.js',
            tareas: 'TaskView.js',
            usuarios: 'UserView.js',
            servicios: 'ServiceView.js',
            roles: 'RoleView.js',
            perfil: 'ProfileView.js'
        };
        return viewMap[moduleName];
    }

    getControllerFileName(moduleName) {
        const controllerMap = {
            dashboard: 'DashboardController.js',
            proyectos: 'ProjectController.js',
            tareas: 'TaskController.js',
            usuarios: 'UserController.js',
            servicios: 'ServiceController.js',
            roles: 'RoleController.js',
            perfil: 'ProfileController.js'
        };
        return controllerMap[moduleName];
    }

    // Global actions
    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('userSession');
        sessionStorage.clear();
        window.location.href = 'login.html';
    }

    openGlobalSearch() {
        // TODO: Implementar búsqueda global
        console.log('🔍 Búsqueda global');
    }

    openNotifications() {
        // TODO: Implementar panel de notificaciones
        console.log('🔔 Notificaciones');
    }

    toggleTheme() {
        document.body.classList.toggle('dark-theme');
        const theme = document.body.classList.contains('dark-theme') ? 'dark' : 'light';
        localStorage.setItem('theme', theme);
    }

    handleDataUpdate(data) {
        // Manejar actualizaciones de datos globales
        console.log('📊 Datos actualizados:', data);
    }

    handleError(error) {
        console.error('❌ Error global:', error);
        this.showNotification('Error: ' + error.message, 'error');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type = 'info') {
        // TODO: Implementar sistema de notificaciones
        console.log(`${type.toUpperCase()}: ${message}`);
    }

    handleInitError(error) {
        document.body.innerHTML = `
            <div class="init-error">
                <h1>Error de Inicialización</h1>
                <p>${error.message}</p>
                <button onclick="location.reload()">Recargar</button>
            </div>
        `;
    }
}

// Inicializar aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});