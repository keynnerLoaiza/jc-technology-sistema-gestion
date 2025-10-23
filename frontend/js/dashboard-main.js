// frontend/js/dashboard-main.js - Lógica principal del dashboard separada
class DashboardMain {
    constructor() {
        this.api = null;
        this.currentUser = null;
        this.modules = new Map();
        this.init();
    }

    async init() {
        try {
            await this.checkAuthentication();
            this.setupAPI();
            this.setupEventListeners();
            await this.loadUserData();
            this.setupNavigation();
            this.showApplication();
            
            console.log('✅ Dashboard inicializado correctamente');
        } catch (error) {
            console.error('❌ Error inicializando dashboard:', error);
            this.handleInitError(error);
        }
    }

    async checkAuthentication() {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = 'login-working.html';
            throw new Error('No authenticated');
        }
    }

    setupAPI() {
        this.api = {
            baseURL: window.ConfigManager ? window.ConfigManager.get('API_BASE_URL') : 'http://localhost:3001/api',
            token: localStorage.getItem('token'),
            
            async request(endpoint, options = {}) {
                const url = `${this.baseURL}${endpoint}`;
                const config = {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.token}`
                    },
                    ...options
                };

                try {
                    const response = await fetch(url, config);
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    return await response.json();
                } catch (error) {
                    console.error('API Error:', error);
                    throw error;
                }
            },

            async get(endpoint) {
                return this.request(endpoint, { method: 'GET' });
            }
        };
    }

    setupEventListeners() {
        // Logout
        document.getElementById('logout-btn')?.addEventListener('click', () => {
            this.logout();
        });

        // Navegación
        document.addEventListener('click', (e) => {
            const navLink = e.target.closest('.nav-link-optimized');
            if (navLink && navLink.dataset.section) {
                e.preventDefault();
                this.navigateToSection(navLink.dataset.section, navLink);
            }
            
            // Cerrar modal al hacer click fuera
            if (e.target.classList.contains('modal')) {
                const modal = e.target;
                if (modal.id === 'service-modal') {
                    this.hideServiceModal();
                }
            }
        });
        
        // Cerrar modal con Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const modal = document.getElementById('service-modal');
                if (modal && modal.style.display === 'flex') {
                    this.hideServiceModal();
                }
            }
        });
    }

    async loadUserData() {
        try {
            const userData = await this.api.get('/users/profile');
            this.currentUser = userData;
            this.updateUserInfo(userData);
        } catch (error) {
            console.warn('Error loading user data, using fallback:', error);
            this.currentUser = { username: 'Admin', role: 'Administrador' };
            this.updateUserInfo(this.currentUser);
        }
    }

    updateUserInfo(user) {
        const userAvatar = document.getElementById('user-avatar');
        const userName = document.getElementById('user-name');
        const userRole = document.getElementById('user-role');
        
        if (userAvatar) userAvatar.textContent = (user.nombre || user.username || 'U').charAt(0).toUpperCase();
        if (userName) userName.textContent = user.nombre || user.username || 'Usuario';
        if (userRole) userRole.textContent = user.rol || user.role || 'Usuario';
    }

    setupNavigation() {
        const navLinks = document.querySelectorAll('.nav-link-optimized');
        const sections = document.querySelectorAll('.content-section');
        
        // Activar primera sección por defecto
        if (sections.length > 0) {
            sections[0].classList.add('active');
            if (navLinks.length > 0) {
                navLinks[0].classList.add('active');
            }
        }
    }

    async navigateToSection(sectionId, linkElement) {
        try {
            // Actualizar navegación visual
            document.querySelectorAll('.nav-link-optimized').forEach(l => l.classList.remove('active'));
            document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
            
            linkElement.classList.add('active');
            
            const targetSection = document.getElementById(sectionId);
            if (targetSection) {
                targetSection.classList.add('active');
            }
            
            // Actualizar breadcrumb
            const currentPage = document.getElementById('current-page');
            if (currentPage) {
                currentPage.textContent = linkElement.querySelector('span')?.textContent || sectionId;
            }
            
            // Cargar datos de la sección
            await this.loadSectionData(sectionId);
            
        } catch (error) {
            console.error(`Error navegando a ${sectionId}:`, error);
        }
    }

    async loadSectionData(sectionId) {
        const loaders = {
            'proyectos': () => this.loadProyectosData(),
            'tareas': () => this.loadTareasData(),
            'servicios': () => this.loadServiciosData(),
            'usuarios': () => this.loadUsuariosData(),
            'calendario': () => this.loadCalendarioData(),
            'perfil': () => this.loadPerfilData()
        };

        const loader = loaders[sectionId];
        if (loader) {
            try {
                await loader();
            } catch (error) {
                console.error(`Error loading ${sectionId}:`, error);
                this.showSectionError(sectionId, error);
            }
        }
    }

    async loadProyectosData() {
        const container = document.querySelector('#proyectos .projects-grid');
        if (!container) return;
        
        container.innerHTML = '<div class="loading-skeleton">Cargando proyectos...</div>';
        
        try {
            const response = await this.api.get('/projects');
            const projects = response.data || response;
            
            if (projects.length === 0) {
                container.innerHTML = '<p class="empty-state">No hay proyectos disponibles</p>';
                return;
            }
            
            container.innerHTML = projects.map(project => `
                <div class="project-card">
                    <h3>${project.nombre || project.projectName || 'Proyecto sin nombre'}</h3>
                    <p>${project.descripcion || project.description || 'Sin descripción'}</p>
                    <div class="project-status">${project.estado || project.status || 'Sin estado'}</div>
                </div>
            `).join('');
            
        } catch (error) {
            container.innerHTML = '<p class="error-state">Error cargando proyectos</p>';
        }
    }

    async loadTareasData() {
        const container = document.querySelector('#tareas .kanban-board');
        if (!container) return;
        
        container.innerHTML = '<div class="loading-state">Cargando tareas...</div>';
        
        try {
            const response = await this.api.get('/tasks');
            const tasks = response.data || response || [];
            
            const todoTasks = tasks.filter(t => t.status === 'pendiente' || t.estado === 'pendiente');
            const inProgressTasks = tasks.filter(t => t.status === 'en_progreso' || t.estado === 'en_progreso');
            const doneTasks = tasks.filter(t => t.status === 'completada' || t.estado === 'completada');

            container.innerHTML = `
                <div class="kanban-column">
                    <h3>Por Hacer (${todoTasks.length})</h3>
                    ${todoTasks.map(task => `
                        <div class="task-card">
                            <strong>${task.title || task.titulo || task.description}</strong>
                            <small>${task.projectName || 'Sin proyecto'}</small>
                        </div>
                    `).join('')}
                    ${todoTasks.length === 0 ? '<p class="empty-state">No hay tareas pendientes</p>' : ''}
                </div>
                <div class="kanban-column">
                    <h3>En Progreso (${inProgressTasks.length})</h3>
                    ${inProgressTasks.map(task => `
                        <div class="task-card">
                            <strong>${task.title || task.titulo || task.description}</strong>
                            <small>${task.projectName || 'Sin proyecto'}</small>
                        </div>
                    `).join('')}
                    ${inProgressTasks.length === 0 ? '<p class="empty-state">No hay tareas en progreso</p>' : ''}
                </div>
                <div class="kanban-column">
                    <h3>Completado (${doneTasks.length})</h3>
                    ${doneTasks.map(task => `
                        <div class="task-card">
                            <strong>${task.title || task.titulo || task.description}</strong>
                            <small>${task.projectName || 'Sin proyecto'}</small>
                        </div>
                    `).join('')}
                    ${doneTasks.length === 0 ? '<p class="empty-state">No hay tareas completadas</p>' : ''}
                </div>
            `;
        } catch (error) {
            console.error('Error cargando tareas:', error);
            container.innerHTML = '<p class="error-state">Error cargando tareas. Usando datos de ejemplo.</p>';
        }
    }

    async loadServiciosData() {
        const container = document.querySelector('#servicios .services-grid');
        if (!container) return;
        
        container.innerHTML = '<div class="loading-state">Cargando servicios...</div>';
        
        try {
            const response = await this.api.get('/services');
            const services = response.data || response || [];
            
            container.innerHTML = `
                <div class="services-header">
                    <h2>Solicitar Servicios</h2>
                    <p>Selecciona el tipo de servicio que necesitas</p>
                </div>
                
                <div class="service-cards-grid">
                    <div class="service-card">
                        <div class="service-icon">📝</div>
                        <h3>Solicitar Asesoría</h3>
                        <p>Obtén asesoría especializada para tu proyecto o consulta específica</p>
                        <button class="btn btn-primary" onclick="window.dashboardMain.showServiceModal('asesoria')">Solicitar Asesoría</button>
                    </div>
                    
                    <div class="service-card">
                        <div class="service-icon">🔧</div>
                        <h3>Solicitar Consultoría</h3>
                        <p>Consultoría técnica avanzada y solución de problemas complejos</p>
                        <button class="btn btn-primary" onclick="window.dashboardMain.showServiceModal('consultoria')">Solicitar Consultoría</button>
                    </div>
                </div>
                
                <div class="services-list">
                    <h3>Mis Solicitudes (${services.length})</h3>
                    <div class="services-requests">
                        ${services.length > 0 ? services.map(service => `
                            <div class="service-request">
                                <div class="request-header">
                                    <h4>${service.title}</h4>
                                    <span class="status-badge status-${service.status}">${this.getStatusLabel(service.status)}</span>
                                </div>
                                <p>${service.description}</p>
                                <div class="request-meta">
                                    <span><strong>Tipo:</strong> ${service.advisory_type === 'asesoria' ? 'Asesoría' : 'Consultoría'}</span>
                                    <span><strong>Fecha:</strong> ${service.requested_date} ${service.requested_time}</span>
                                    <span><strong>Prioridad:</strong> ${service.priority}</span>
                                </div>
                            </div>
                        `).join('') : '<p class="empty-state">No tienes solicitudes de servicios</p>'}
                    </div>
                </div>
                
                <!-- Modal de Solicitud -->
                <div id="service-modal" class="modal" style="display: none;">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h3 id="service-modal-title">Solicitar Servicio</h3>
                            <button class="modal-close" onclick="window.dashboardMain.hideServiceModal()">&times;</button>
                        </div>
                        <div class="modal-body">
                            <form id="service-form">
                                <div class="form-group">
                                    <label for="service-title">Título de la Solicitud *</label>
                                    <input type="text" id="service-title" required>
                                </div>
                                <div class="form-group">
                                    <label for="service-description">Descripción *</label>
                                    <textarea id="service-description" rows="4" required placeholder="Describe detalladamente lo que necesitas..."></textarea>
                                </div>
                                <div class="form-row">
                                    <div class="form-group">
                                        <label for="service-date">Fecha Preferida *</label>
                                        <input type="date" id="service-date" required>
                                    </div>
                                    <div class="form-group">
                                        <label for="service-time">Hora Preferida *</label>
                                        <input type="time" id="service-time" required>
                                    </div>
                                </div>
                                <div class="form-group">
                                    <label for="service-priority">Prioridad</label>
                                    <select id="service-priority">
                                        <option value="baja">Baja</option>
                                        <option value="media" selected>Media</option>
                                        <option value="alta">Alta</option>
                                        <option value="urgente">Urgente</option>
                                    </select>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" onclick="window.dashboardMain.hideServiceModal()">Cancelar</button>
                            <button type="button" class="btn btn-primary" onclick="window.dashboardMain.submitServiceRequest()">Enviar Solicitud</button>
                        </div>
                    </div>
                </div>
            `;
        } catch (error) {
            console.error('Error cargando servicios:', error);
            container.innerHTML = `
                <div class="service-cards-grid">
                    <div class="service-card">
                        <div class="service-icon">📝</div>
                        <h3>Solicitar Asesoría</h3>
                        <p>Obtén asesoría especializada para tu proyecto</p>
                        <button class="btn btn-primary" onclick="window.dashboardMain.showServiceModal('asesoria')">Solicitar Asesoría</button>
                    </div>
                    <div class="service-card">
                        <div class="service-icon">🔧</div>
                        <h3>Solicitar Consultoría</h3>
                        <p>Consultoría técnica avanzada</p>
                        <button class="btn btn-primary" onclick="window.dashboardMain.showServiceModal('consultoria')">Solicitar Consultoría</button>
                    </div>
                </div>
            `;
        }
    }

    async loadUsuariosData() {
        const container = document.querySelector('#usuarios .users-table');
        if (!container) return;
        
        container.innerHTML = '<div class="loading-state">Cargando usuarios...</div>';
        
        try {
            const response = await this.api.get('/users');
            const users = response.data || response || [];
            
            if (users.length === 0) {
                container.innerHTML = '<p class="empty-state">No hay usuarios registrados</p>';
                return;
            }
            
            container.innerHTML = `
                <table class="data-table">
                    <thead>
                        <tr><th>Nombre</th><th>Email</th><th>Rol</th><th>Estado</th></tr>
                    </thead>
                    <tbody>
                        ${users.map(user => `
                            <tr>
                                <td>${user.userName || user.nombre || user.username || 'Sin nombre'}</td>
                                <td>${user.email || 'Sin email'}</td>
                                <td>${user.role || user.rol || 'user'}</td>
                                <td><span class="status ${user.status === 'active' ? 'active' : 'inactive'}">
                                    ${user.status === 'active' ? 'Activo' : 'Inactivo'}
                                </span></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } catch (error) {
            console.error('Error cargando usuarios:', error);
            container.innerHTML = '<p class="error-state">Error cargando usuarios</p>';
        }
    }

    async loadCalendarioData() {
        const container = document.querySelector('#calendario .calendar-grid');
        if (!container) return;
        
        try {
            // Generar calendario del mes actual
            const today = new Date();
            const year = today.getFullYear();
            const month = today.getMonth();
            
            // Actualizar header del mes
            const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
                              'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
            const monthHeader = document.getElementById('current-month');
            if (monthHeader) {
                monthHeader.textContent = `${monthNames[month]} ${year}`;
            }
            
            // Generar días del calendario
            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            
            let calendarHTML = '<div class="calendar-days-header">';
            const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
            dayNames.forEach(day => {
                calendarHTML += `<div class="day-header">${day}</div>`;
            });
            calendarHTML += '</div><div class="calendar-days">';
            
            // Días vacíos al inicio
            for (let i = 0; i < firstDay; i++) {
                calendarHTML += '<div class="calendar-day empty"></div>';
            }
            
            // Días del mes
            for (let day = 1; day <= daysInMonth; day++) {
                const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                const hasEvent = Math.random() > 0.8; // Mock events
                calendarHTML += `
                    <div class="calendar-day ${isToday ? 'today' : ''} ${hasEvent ? 'has-event' : ''}">
                        <span class="day-number">${day}</span>
                        ${hasEvent ? '<div class="event-dot"></div>' : ''}
                    </div>
                `;
            }
            
            calendarHTML += '</div>';
            container.innerHTML = calendarHTML;
            
        } catch (error) {
            container.innerHTML = '<p class="error-state">Error cargando calendario</p>';
        }
    }

    async loadPerfilData() {
        const container = document.querySelector('#perfil .profile-info');
        if (!container) return;
        
        try {
            const profile = this.currentUser || await this.api.get('/users/profile');
            container.innerHTML = `
                <div class="profile-card">
                    <div class="profile-avatar">${(profile.nombre || profile.username || 'U').charAt(0).toUpperCase()}</div>
                    <div class="profile-details">
                        <h3>${profile.nombre || profile.username}</h3>
                        <p><strong>Email:</strong> ${profile.email}</p>
                        <p><strong>Rol:</strong> ${profile.rol || profile.role}</p>
                    </div>
                </div>
            `;
        } catch (error) {
            container.innerHTML = '<p class="error-state">Error cargando perfil</p>';
        }
    }

    showSectionError(sectionId, error) {
        const section = document.getElementById(sectionId);
        if (section) {
            const container = section.querySelector('.projects-grid, .kanban-board, .services-grid, .users-table, .profile-info');
            if (container) {
                container.innerHTML = `<p class="error-state">Error cargando ${sectionId}: ${error.message}</p>`;
            }
        }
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

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('userSession');
        sessionStorage.clear();
        window.location.href = 'login-working.html';
    }

    // Métodos para servicios
    showServiceModal(type) {
        const modal = document.getElementById('service-modal');
        const title = document.getElementById('service-modal-title');
        
        if (modal && title) {
            title.textContent = type === 'asesoria' ? 'Solicitar Asesoría' : 'Solicitar Consultoría';
            modal.style.display = 'flex';
            modal.dataset.serviceType = type;
            
            // Establecer fecha mínima como hoy
            const dateInput = document.getElementById('service-date');
            if (dateInput) {
                const today = new Date().toISOString().split('T')[0];
                dateInput.min = today;
                dateInput.value = today;
            }
            
            // Establecer hora por defecto
            const timeInput = document.getElementById('service-time');
            if (timeInput) {
                timeInput.value = '10:00';
            }
        }
    }
    
    hideServiceModal() {
        const modal = document.getElementById('service-modal');
        if (modal) {
            modal.style.display = 'none';
            document.getElementById('service-form').reset();
        }
    }
    
    async submitServiceRequest() {
        const form = document.getElementById('service-form');
        const modal = document.getElementById('service-modal');
        
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        
        const serviceData = {
            title: document.getElementById('service-title').value,
            description: document.getElementById('service-description').value,
            advisory_type: modal.dataset.serviceType,
            requested_date: document.getElementById('service-date').value,
            requested_time: document.getElementById('service-time').value,
            priority: document.getElementById('service-priority').value
        };
        
        // Mostrar loading
        const submitBtn = document.querySelector('#service-modal .btn-primary');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Enviando...';
        submitBtn.disabled = true;
        
        try {
            // Intentar enviar al servidor
            const response = await this.api.request('/services', {
                method: 'POST',
                body: JSON.stringify(serviceData)
            });
            
            this.hideServiceModal();
            
            // Mostrar mensaje de éxito
            this.showNotification('✅ Solicitud enviada exitosamente', 'success');
            
            // Recargar servicios
            await this.loadServiciosData();
            
        } catch (error) {
            console.warn('Error enviando al servidor, creando solicitud local:', error);
            
            // Fallback: crear solicitud mock local
            const mockService = {
                id: Date.now(),
                ...serviceData,
                status: 'pendiente',
                created_at: new Date().toISOString()
            };
            
            this.hideServiceModal();
            
            // Mostrar mensaje de éxito (modo mock)
            this.showNotification('✅ Solicitud creada (modo local)', 'success');
            
            // Simular que se agregó a la lista
            setTimeout(() => {
                this.loadServiciosData();
            }, 500);
        } finally {
            // Restaurar botón
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    }
    
    getStatusLabel(status) {
        const labels = {
            'pendiente': 'Pendiente',
            'confirmada': 'Confirmada', 
            'en_progreso': 'En Progreso',
            'completada': 'Completada',
            'cancelada': 'Cancelada'
        };
        return labels[status] || status;
    }
    
    showNotification(message, type = 'info') {
        // Crear notificación temporal
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span>${message}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">&times;</button>
            </div>
        `;
        
        // Agregar estilos si no existen
        if (!document.getElementById('notification-styles')) {
            const styles = document.createElement('style');
            styles.id = 'notification-styles';
            styles.textContent = `
                .notification {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    z-index: 10000;
                    min-width: 300px;
                    padding: 15px;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                    animation: slideIn 0.3s ease;
                }
                .notification-success {
                    background: #d4edda;
                    color: #155724;
                    border-left: 4px solid #28a745;
                }
                .notification-error {
                    background: #f8d7da;
                    color: #721c24;
                    border-left: 4px solid #dc3545;
                }
                .notification-info {
                    background: #d1ecf1;
                    color: #0c5460;
                    border-left: 4px solid #17a2b8;
                }
                .notification-content {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                .notification-close {
                    background: none;
                    border: none;
                    font-size: 18px;
                    cursor: pointer;
                    padding: 0;
                    margin-left: 10px;
                }
                @keyframes slideIn {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `;
            document.head.appendChild(styles);
        }
        
        document.body.appendChild(notification);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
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

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.dashboardMain = new DashboardMain();
});