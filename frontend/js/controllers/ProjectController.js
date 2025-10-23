// Project Controller - Gestión dinámica de proyectos
class ProjectController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
        this.api = window.app?.api || new ApiService();
        this.cache = window.app?.cache || new CacheManager();
        this.eventBus = window.app?.eventBus || new EventBus();
        
        this.projects = [];
        this.filteredProjects = [];
        this.currentFilters = {};
        this.currentSort = { field: 'created_at', direction: 'desc' };
        this.isLoading = false;
        
        this.pagination = {
            page: 1,
            limit: 10,
            total: 0
        };
    }

    async init() {
        try {
            console.log('📁 Inicializando ProjectController');
            
            // Renderizar vista inicial
            this.renderInitialView();
            
            // Cargar proyectos
            await this.loadProjects();
            
            // Configurar eventos
            this.setupEventListeners();
            
            console.log('✅ ProjectController inicializado');
            
        } catch (error) {
            console.error('❌ Error inicializando ProjectController:', error);
            this.handleError(error);
        }
    }

    renderInitialView() {
        if (!this.view.container) return;
        
        this.view.container.innerHTML = `
            <div class="projects-page">
                <!-- Header -->
                <div class="page-header">
                    <div class="header-content">
                        <h1 class="page-title">Gestión de Proyectos</h1>
                        <p class="page-subtitle">Administra todos tus proyectos desde aquí</p>
                    </div>
                    <div class="header-actions">
                        <button class="btn btn-primary" id="create-project-btn">
                            <i data-feather="plus"></i>
                            Nuevo Proyecto
                        </button>
                    </div>
                </div>

                <!-- Filtros y Búsqueda -->
                <div class="projects-filters">
                    <div class="filters-row">
                        <div class="search-box">
                            <i data-feather="search"></i>
                            <input type="text" id="project-search" placeholder="Buscar proyectos...">
                        </div>
                        <div class="filter-group">
                            <select id="status-filter">
                                <option value="">Todos los estados</option>
                                <option value="planning">Planificación</option>
                                <option value="active">Activo</option>
                                <option value="on_hold">En Pausa</option>
                                <option value="completed">Completado</option>
                                <option value="cancelled">Cancelado</option>
                            </select>
                        </div>
                        <div class="filter-group">
                            <select id="priority-filter">
                                <option value="">Todas las prioridades</option>
                                <option value="low">Baja</option>
                                <option value="medium">Media</option>
                                <option value="high">Alta</option>
                                <option value="urgent">Urgente</option>
                            </select>
                        </div>
                        <div class="view-toggle">
                            <button class="view-btn active" data-view="grid">
                                <i data-feather="grid"></i>
                            </button>
                            <button class="view-btn" data-view="list">
                                <i data-feather="list"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Contenido de Proyectos -->
                <div class="projects-content">
                    <div id="projects-container" class="projects-grid">
                        <!-- Los proyectos se cargan aquí -->
                    </div>
                    
                    <!-- Paginación -->
                    <div id="projects-pagination" class="pagination">
                        <!-- Paginación se genera dinámicamente -->
                    </div>
                </div>

                <!-- Loading State -->
                <div id="projects-loading" class="loading-state" style="display: none;">
                    <div class="loading-spinner"></div>
                    <p>Cargando proyectos...</p>
                </div>

                <!-- Empty State -->
                <div id="projects-empty" class="empty-state" style="display: none;">
                    <div class="empty-icon">📁</div>
                    <h3>No hay proyectos</h3>
                    <p>Comienza creando tu primer proyecto</p>
                    <button class="btn btn-primary" onclick="projectController.showCreateModal()">
                        Crear Proyecto
                    </button>
                </div>
            </div>

            <!-- Modal de Proyecto -->
            <div id="project-modal" class="modal" style="display: none;">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 id="modal-title">Nuevo Proyecto</h3>
                        <button class="modal-close" id="close-modal">
                            <i data-feather="x"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <form id="project-form">
                            <div class="form-grid">
                                <div class="form-group">
                                    <label for="project-name">Nombre del Proyecto *</label>
                                    <input type="text" id="project-name" required>
                                </div>
                                <div class="form-group">
                                    <label for="project-status">Estado</label>
                                    <select id="project-status">
                                        <option value="planning">Planificación</option>
                                        <option value="active">Activo</option>
                                        <option value="on_hold">En Pausa</option>
                                        <option value="completed">Completado</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="project-priority">Prioridad</label>
                                    <select id="project-priority">
                                        <option value="low">Baja</option>
                                        <option value="medium" selected>Media</option>
                                        <option value="high">Alta</option>
                                        <option value="urgent">Urgente</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="project-progress">Progreso (%)</label>
                                    <input type="number" id="project-progress" min="0" max="100" value="0">
                                </div>
                                <div class="form-group full-width">
                                    <label for="project-description">Descripción</label>
                                    <textarea id="project-description" rows="3"></textarea>
                                </div>
                                <div class="form-group">
                                    <label for="project-start-date">Fecha de Inicio</label>
                                    <input type="date" id="project-start-date">
                                </div>
                                <div class="form-group">
                                    <label for="project-end-date">Fecha de Fin</label>
                                    <input type="date" id="project-end-date">
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" id="cancel-project">
                            Cancelar
                        </button>
                        <button type="submit" class="btn btn-primary" id="save-project">
                            Guardar Proyecto
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Inicializar iconos
        if (window.feather) {
            feather.replace();
        }
    }

    async loadProjects(refresh = false) {
        if (this.isLoading) return;
        
        this.isLoading = true;
        this.showLoadingState();

        try {
            const cacheKey = `projects_${JSON.stringify(this.currentFilters)}_${this.pagination.page}`;
            
            let result;
            if (!refresh) {
                result = this.cache.get(cacheKey);
            }

            if (!result) {
                const params = {
                    page: this.pagination.page,
                    limit: this.pagination.limit,
                    sort: `${this.currentSort.field}_${this.currentSort.direction}`,
                    ...this.currentFilters
                };

                result = await this.api.getProjects(params);
                this.cache.set(cacheKey, result, { ttl: 300000 }); // 5 minutos
            }

            this.projects = result.projects || result || [];
            this.pagination.total = result.total || this.projects.length;
            
            this.renderProjects();
            this.renderPagination();
            
        } catch (error) {
            console.error('Error cargando proyectos:', error);
            this.showErrorState(error);
        } finally {
            this.isLoading = false;
            this.hideLoadingState();
        }
    }

    renderProjects() {
        const container = document.getElementById('projects-container');
        if (!container) return;

        if (this.projects.length === 0) {
            this.showEmptyState();
            return;
        }

        this.hideEmptyState();
        
        const viewMode = document.querySelector('.view-btn.active')?.dataset.view || 'grid';
        container.className = viewMode === 'grid' ? 'projects-grid' : 'projects-list';
        
        container.innerHTML = this.projects.map(project => 
            this.createProjectCard(project, viewMode)
        ).join('');

        // Animar entrada de cards
        this.animateProjectCards();
    }

    createProjectCard(project, viewMode = 'grid') {
        const statusClass = this.getStatusClass(project.status);
        const priorityClass = this.getPriorityClass(project.priority);
        
        if (viewMode === 'list') {
            return `
                <div class="project-card list-view" data-id="${project.id}">
                    <div class="project-info">
                        <h3 class="project-name">${project.name}</h3>
                        <p class="project-description">${project.description || 'Sin descripción'}</p>
                    </div>
                    <div class="project-meta">
                        <span class="project-status ${statusClass}">${this.getStatusLabel(project.status)}</span>
                        <span class="project-priority ${priorityClass}">${this.getPriorityLabel(project.priority)}</span>
                    </div>
                    <div class="project-progress">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${project.progress || 0}%"></div>
                        </div>
                        <span class="progress-text">${project.progress || 0}%</span>
                    </div>
                    <div class="project-actions">
                        <button class="btn-icon" onclick="projectController.editProject(${project.id})" title="Editar">
                            <i data-feather="edit"></i>
                        </button>
                        <button class="btn-icon" onclick="projectController.viewProject(${project.id})" title="Ver">
                            <i data-feather="eye"></i>
                        </button>
                        <button class="btn-icon danger" onclick="projectController.deleteProject(${project.id})" title="Eliminar">
                            <i data-feather="trash-2"></i>
                        </button>
                    </div>
                </div>
            `;
        }

        return `
            <div class="project-card grid-view" data-id="${project.id}">
                <div class="project-header">
                    <h3 class="project-name">${project.name}</h3>
                    <div class="project-menu">
                        <button class="btn-menu" onclick="projectController.toggleProjectMenu(${project.id})">
                            <i data-feather="more-vertical"></i>
                        </button>
                        <div class="project-menu-dropdown" id="menu-${project.id}">
                            <button onclick="projectController.editProject(${project.id})">
                                <i data-feather="edit"></i> Editar
                            </button>
                            <button onclick="projectController.viewProject(${project.id})">
                                <i data-feather="eye"></i> Ver Detalles
                            </button>
                            <button onclick="projectController.duplicateProject(${project.id})">
                                <i data-feather="copy"></i> Duplicar
                            </button>
                            <button class="danger" onclick="projectController.deleteProject(${project.id})">
                                <i data-feather="trash-2"></i> Eliminar
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="project-body">
                    <p class="project-description">${project.description || 'Sin descripción'}</p>
                    
                    <div class="project-meta">
                        <div class="meta-item">
                            <span class="project-status ${statusClass}">
                                ${this.getStatusLabel(project.status)}
                            </span>
                        </div>
                        <div class="meta-item">
                            <span class="project-priority ${priorityClass}">
                                ${this.getPriorityLabel(project.priority)}
                            </span>
                        </div>
                    </div>
                    
                    <div class="project-progress">
                        <div class="progress-header">
                            <span>Progreso</span>
                            <span class="progress-percentage">${project.progress || 0}%</span>
                        </div>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${project.progress || 0}%"></div>
                        </div>
                    </div>
                    
                    <div class="project-dates">
                        <div class="date-item">
                            <i data-feather="calendar"></i>
                            <span>${this.formatDate(project.start_date)}</span>
                        </div>
                        ${project.end_date ? `
                            <div class="date-item">
                                <i data-feather="flag"></i>
                                <span>${this.formatDate(project.end_date)}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
                
                <div class="project-footer">
                    <div class="project-team">
                        ${this.renderProjectTeam(project.team || [])}
                    </div>
                    <button class="btn btn-sm btn-primary" onclick="projectController.viewProject(${project.id})">
                        Ver Proyecto
                    </button>
                </div>
            </div>
        `;
    }

    renderProjectTeam(team) {
        if (!team || team.length === 0) {
            return '<span class="no-team">Sin asignar</span>';
        }

        const maxVisible = 3;
        const visible = team.slice(0, maxVisible);
        const remaining = team.length - maxVisible;

        let html = visible.map(member => `
            <div class="team-avatar" title="${member.name}">
                ${member.avatar || member.name.charAt(0)}
            </div>
        `).join('');

        if (remaining > 0) {
            html += `<div class="team-avatar more">+${remaining}</div>`;
        }

        return html;
    }

    animateProjectCards() {
        const cards = document.querySelectorAll('.project-card');
        cards.forEach((card, index) => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                card.style.transition = 'all 0.3s ease';
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 100);
        });
    }

    setupEventListeners() {
        // Crear proyecto
        document.getElementById('create-project-btn')?.addEventListener('click', () => {
            this.showCreateModal();
        });

        // Búsqueda
        document.getElementById('project-search')?.addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });

        // Filtros
        document.getElementById('status-filter')?.addEventListener('change', (e) => {
            this.handleFilter('status', e.target.value);
        });

        document.getElementById('priority-filter')?.addEventListener('change', (e) => {
            this.handleFilter('priority', e.target.value);
        });

        // Vista
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.handleViewChange(e.target.closest('.view-btn'));
            });
        });

        // Modal
        document.getElementById('close-modal')?.addEventListener('click', () => {
            this.hideModal();
        });

        document.getElementById('cancel-project')?.addEventListener('click', () => {
            this.hideModal();
        });

        document.getElementById('save-project')?.addEventListener('click', () => {
            this.saveProject();
        });

        // Eventos globales
        this.eventBus.on('project:create-request', () => {
            this.showCreateModal();
        });
    }

    handleSearch(query) {
        this.currentFilters.search = query;
        this.pagination.page = 1;
        this.debounceSearch();
    }

    debounceSearch() {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.loadProjects();
        }, 300);
    }

    handleFilter(type, value) {
        if (value) {
            this.currentFilters[type] = value;
        } else {
            delete this.currentFilters[type];
        }
        
        this.pagination.page = 1;
        this.loadProjects();
    }

    handleViewChange(button) {
        document.querySelectorAll('.view-btn').forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');
        this.renderProjects();
    }

    showCreateModal() {
        this.currentProject = null;
        document.getElementById('modal-title').textContent = 'Nuevo Proyecto';
        document.getElementById('project-form').reset();
        document.getElementById('project-modal').style.display = 'flex';
    }

    showEditModal(project) {
        this.currentProject = project;
        document.getElementById('modal-title').textContent = 'Editar Proyecto';
        
        // Llenar formulario
        document.getElementById('project-name').value = project.name || '';
        document.getElementById('project-status').value = project.status || 'planning';
        document.getElementById('project-priority').value = project.priority || 'medium';
        document.getElementById('project-progress').value = project.progress || 0;
        document.getElementById('project-description').value = project.description || '';
        document.getElementById('project-start-date').value = project.start_date || '';
        document.getElementById('project-end-date').value = project.end_date || '';
        
        document.getElementById('project-modal').style.display = 'flex';
    }

    hideModal() {
        document.getElementById('project-modal').style.display = 'none';
        this.currentProject = null;
    }

    async saveProject() {
        const form = document.getElementById('project-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const projectData = {
            name: document.getElementById('project-name').value,
            status: document.getElementById('project-status').value,
            priority: document.getElementById('project-priority').value,
            progress: parseInt(document.getElementById('project-progress').value) || 0,
            description: document.getElementById('project-description').value,
            start_date: document.getElementById('project-start-date').value,
            end_date: document.getElementById('project-end-date').value
        };

        try {
            let result;
            if (this.currentProject) {
                result = await this.api.updateProject(this.currentProject.id, projectData);
                this.eventBus.emitProjectUpdated(result);
            } else {
                result = await this.api.createProject(projectData);
                this.eventBus.emitProjectCreated(result);
            }

            this.hideModal();
            this.cache.clearCache('projects');
            await this.loadProjects(true);
            
            this.eventBus.emitNotification(
                this.currentProject ? 'Proyecto actualizado' : 'Proyecto creado',
                'success'
            );

        } catch (error) {
            console.error('Error guardando proyecto:', error);
            this.eventBus.emitNotification('Error guardando proyecto', 'error');
        }
    }

    async editProject(id) {
        const project = this.projects.find(p => p.id === id);
        if (project) {
            this.showEditModal(project);
        }
    }

    async viewProject(id) {
        // TODO: Implementar vista detallada del proyecto
        console.log('Ver proyecto:', id);
    }

    async deleteProject(id) {
        if (!confirm('¿Estás seguro de que quieres eliminar este proyecto?')) {
            return;
        }

        try {
            await this.api.deleteProject(id);
            this.eventBus.emitProjectDeleted(id);
            this.cache.clearCache('projects');
            await this.loadProjects(true);
            
            this.eventBus.emitNotification('Proyecto eliminado', 'success');
            
        } catch (error) {
            console.error('Error eliminando proyecto:', error);
            this.eventBus.emitNotification('Error eliminando proyecto', 'error');
        }
    }

    // Utility methods
    getStatusClass(status) {
        const classes = {
            planning: 'status-planning',
            active: 'status-active',
            on_hold: 'status-hold',
            completed: 'status-completed',
            cancelled: 'status-cancelled'
        };
        return classes[status] || 'status-default';
    }

    getStatusLabel(status) {
        const labels = {
            planning: 'Planificación',
            active: 'Activo',
            on_hold: 'En Pausa',
            completed: 'Completado',
            cancelled: 'Cancelado'
        };
        return labels[status] || status;
    }

    getPriorityClass(priority) {
        const classes = {
            low: 'priority-low',
            medium: 'priority-medium',
            high: 'priority-high',
            urgent: 'priority-urgent'
        };
        return classes[priority] || 'priority-medium';
    }

    getPriorityLabel(priority) {
        const labels = {
            low: 'Baja',
            medium: 'Media',
            high: 'Alta',
            urgent: 'Urgente'
        };
        return labels[priority] || priority;
    }

    formatDate(dateString) {
        if (!dateString) return 'Sin fecha';
        
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }

    showLoadingState() {
        document.getElementById('projects-loading')?.style.setProperty('display', 'flex');
        document.getElementById('projects-container')?.style.setProperty('display', 'none');
    }

    hideLoadingState() {
        document.getElementById('projects-loading')?.style.setProperty('display', 'none');
        document.getElementById('projects-container')?.style.setProperty('display', 'grid');
    }

    showEmptyState() {
        document.getElementById('projects-empty')?.style.setProperty('display', 'flex');
        document.getElementById('projects-container')?.style.setProperty('display', 'none');
    }

    hideEmptyState() {
        document.getElementById('projects-empty')?.style.setProperty('display', 'none');
        document.getElementById('projects-container')?.style.setProperty('display', 'grid');
    }

    showErrorState(error) {
        const container = document.getElementById('projects-container');
        if (container) {
            container.innerHTML = `
                <div class="error-state">
                    <h3>Error cargando proyectos</h3>
                    <p>${error.message}</p>
                    <button class="btn btn-primary" onclick="projectController.loadProjects(true)">
                        Reintentar
                    </button>
                </div>
            `;
        }
    }

    handleError(error) {
        console.error('Project controller error:', error);
        this.eventBus.emitError(error);
    }

    async destroy() {
        // Limpiar timeouts
        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
        }

        console.log('🗑️ ProjectController destruido');
    }
}

// Hacer disponible globalmente para eventos onclick
window.projectController = null;