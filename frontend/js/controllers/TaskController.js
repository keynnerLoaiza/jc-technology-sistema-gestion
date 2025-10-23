// Task Controller - Gestión dinámica de tareas con vista Kanban
class TaskController {
    constructor(model, view) {
        this.model = model;
        this.view = view;
        this.api = window.app?.api || new ApiService();
        this.state = window.app?.state || new StateManager();
        this.eventBus = window.app?.eventBus || new EventBus();
        this.renderer = window.app?.renderer || new DynamicRenderer();
        
        this.tasks = [];
        this.kanbanColumns = [];
        this.currentView = 'kanban'; // 'kanban' | 'list' | 'calendar'
        this.filters = {};
        this.draggedTask = null;
        
        this.config = {
            autoSave: true,
            realTimeUpdates: true,
            dragDrop: true,
            refreshRate: 60000 // 1 minuto
        };
    }

    async init() {
        try {
            console.log('✅ Inicializando TaskController');
            
            // Renderizar vista inicial
            this.renderInitialView();
            
            // Cargar configuración de columnas
            await this.loadKanbanColumns();
            
            // Cargar tareas
            await this.loadTasks();
            
            // Configurar eventos
            this.setupEventListeners();
            
            // Configurar actualizaciones en tiempo real
            this.setupRealTimeUpdates();
            
            console.log('✅ TaskController inicializado');
            
        } catch (error) {
            console.error('❌ Error inicializando TaskController:', error);
            this.handleError(error);
        }
    }

    renderInitialView() {
        if (!this.view.container) return;
        
        this.view.container.innerHTML = `
            <div class="tasks-page">
                <!-- Header -->
                <div class="page-header">
                    <div class="header-content">
                        <h1 class="page-title">Gestión de Tareas</h1>
                        <p class="page-subtitle">Organiza y da seguimiento a todas las tareas</p>
                    </div>
                    <div class="header-actions">
                        <button class="btn btn-secondary" id="import-tasks-btn">
                            <i data-feather="upload"></i>
                            Importar
                        </button>
                        <button class="btn btn-primary" id="create-task-btn">
                            <i data-feather="plus"></i>
                            Nueva Tarea
                        </button>
                    </div>
                </div>

                <!-- Toolbar -->
                <div class="tasks-toolbar">
                    <div class="toolbar-left">
                        <div class="view-switcher">
                            <button class="view-btn active" data-view="kanban" title="Vista Kanban">
                                <i data-feather="columns"></i>
                            </button>
                            <button class="view-btn" data-view="list" title="Vista Lista">
                                <i data-feather="list"></i>
                            </button>
                            <button class="view-btn" data-view="calendar" title="Vista Calendario">
                                <i data-feather="calendar"></i>
                            </button>
                        </div>
                        
                        <div class="quick-filters">
                            <select id="project-filter">
                                <option value="">Todos los proyectos</option>
                            </select>
                            <select id="assignee-filter">
                                <option value="">Todos los asignados</option>
                            </select>
                            <select id="priority-filter">
                                <option value="">Todas las prioridades</option>
                                <option value="urgent">Urgente</option>
                                <option value="high">Alta</option>
                                <option value="medium">Media</option>
                                <option value="low">Baja</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="toolbar-right">
                        <div class="search-box">
                            <i data-feather="search"></i>
                            <input type="text" id="task-search" placeholder="Buscar tareas...">
                        </div>
                        <button class="btn-icon" id="filter-toggle" title="Filtros avanzados">
                            <i data-feather="filter"></i>
                        </button>
                        <button class="btn-icon" id="refresh-tasks" title="Actualizar">
                            <i data-feather="refresh-cw"></i>
                        </button>
                    </div>
                </div>

                <!-- Filtros Avanzados (Colapsable) -->
                <div id="advanced-filters" class="advanced-filters" style="display: none;">
                    <div class="filters-grid">
                        <div class="filter-group">
                            <label>Fecha de vencimiento</label>
                            <div class="date-range">
                                <input type="date" id="due-date-from">
                                <span>hasta</span>
                                <input type="date" id="due-date-to">
                            </div>
                        </div>
                        <div class="filter-group">
                            <label>Etiquetas</label>
                            <div id="tags-filter" class="tags-selector">
                                <!-- Se cargan dinámicamente -->
                            </div>
                        </div>
                        <div class="filter-group">
                            <label>Progreso</label>
                            <div class="progress-range">
                                <input type="range" id="progress-min" min="0" max="100" value="0">
                                <input type="range" id="progress-max" min="0" max="100" value="100">
                            </div>
                        </div>
                    </div>
                    <div class="filters-actions">
                        <button class="btn btn-secondary" id="clear-filters">Limpiar</button>
                        <button class="btn btn-primary" id="apply-filters">Aplicar</button>
                    </div>
                </div>

                <!-- Contenido Principal -->
                <div class="tasks-content">
                    <!-- Vista Kanban -->
                    <div id="kanban-view" class="kanban-container">
                        <div id="kanban-board" class="kanban-board">
                            <!-- Las columnas se generan dinámicamente -->
                        </div>
                    </div>

                    <!-- Vista Lista -->
                    <div id="list-view" class="list-container" style="display: none;">
                        <div class="tasks-table">
                            <table id="tasks-table">
                                <thead>
                                    <tr>
                                        <th><input type="checkbox" id="select-all-tasks"></th>
                                        <th>Tarea</th>
                                        <th>Proyecto</th>
                                        <th>Asignado</th>
                                        <th>Estado</th>
                                        <th>Prioridad</th>
                                        <th>Vencimiento</th>
                                        <th>Progreso</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody id="tasks-tbody">
                                    <!-- Las filas se generan dinámicamente -->
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <!-- Vista Calendario -->
                    <div id="calendar-view" class="calendar-container" style="display: none;">
                        <div id="tasks-calendar">
                            <!-- Calendario se inicializa dinámicamente -->
                        </div>
                    </div>
                </div>

                <!-- Estados especiales -->
                <div id="tasks-loading" class="loading-state" style="display: none;">
                    <div class="loading-spinner"></div>
                    <p>Cargando tareas...</p>
                </div>

                <div id="tasks-empty" class="empty-state" style="display: none;">
                    <div class="empty-icon">📋</div>
                    <h3>No hay tareas</h3>
                    <p>Comienza creando tu primera tarea</p>
                    <button class="btn btn-primary" onclick="taskController.showCreateModal()">
                        Crear Tarea
                    </button>
                </div>
            </div>

            <!-- Modal de Tarea -->
            <div id="task-modal" class="modal" style="display: none;">
                <div class="modal-content large">
                    <div class="modal-header">
                        <h3 id="task-modal-title">Nueva Tarea</h3>
                        <button class="modal-close" id="close-task-modal">
                            <i data-feather="x"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <form id="task-form" class="task-form">
                            <div class="form-grid">
                                <div class="form-group span-2">
                                    <label for="task-title">Título de la Tarea *</label>
                                    <input type="text" id="task-title" required>
                                </div>
                                
                                <div class="form-group">
                                    <label for="task-project">Proyecto</label>
                                    <select id="task-project">
                                        <option value="">Sin proyecto</option>
                                    </select>
                                </div>
                                
                                <div class="form-group">
                                    <label for="task-assignee">Asignado a</label>
                                    <select id="task-assignee">
                                        <option value="">Sin asignar</option>
                                    </select>
                                </div>
                                
                                <div class="form-group">
                                    <label for="task-status">Estado</label>
                                    <select id="task-status">
                                        <!-- Se cargan dinámicamente -->
                                    </select>
                                </div>
                                
                                <div class="form-group">
                                    <label for="task-priority">Prioridad</label>
                                    <select id="task-priority">
                                        <option value="low">Baja</option>
                                        <option value="medium" selected>Media</option>
                                        <option value="high">Alta</option>
                                        <option value="urgent">Urgente</option>
                                    </select>
                                </div>
                                
                                <div class="form-group">
                                    <label for="task-due-date">Fecha de vencimiento</label>
                                    <input type="datetime-local" id="task-due-date">
                                </div>
                                
                                <div class="form-group">
                                    <label for="task-progress">Progreso (%)</label>
                                    <input type="number" id="task-progress" min="0" max="100" value="0">
                                </div>
                                
                                <div class="form-group span-2">
                                    <label for="task-description">Descripción</label>
                                    <textarea id="task-description" rows="4"></textarea>
                                </div>
                                
                                <div class="form-group span-2">
                                    <label for="task-tags">Etiquetas</label>
                                    <div class="tags-input">
                                        <input type="text" id="task-tags" placeholder="Agregar etiquetas...">
                                        <div id="selected-tags" class="selected-tags"></div>
                                    </div>
                                </div>
                                
                                <div class="form-group span-2">
                                    <label for="task-attachments">Archivos adjuntos</label>
                                    <div class="file-upload">
                                        <input type="file" id="task-attachments" multiple>
                                        <div class="upload-area">
                                            <i data-feather="upload"></i>
                                            <p>Arrastra archivos aquí o haz clic para seleccionar</p>
                                        </div>
                                        <div id="uploaded-files" class="uploaded-files"></div>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" id="cancel-task">
                            Cancelar
                        </button>
                        <button type="submit" class="btn btn-primary" id="save-task">
                            Guardar Tarea
                        </button>
                    </div>
                </div>
            </div>

            <!-- Modal de Vista Rápida -->
            <div id="task-quick-view" class="modal" style="display: none;">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 id="quick-view-title">Detalles de Tarea</h3>
                        <button class="modal-close" id="close-quick-view">
                            <i data-feather="x"></i>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div id="quick-view-content">
                            <!-- Contenido se carga dinámicamente -->
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Inicializar iconos
        if (window.feather) {
            feather.replace();
        }
    }

    async loadKanbanColumns() {
        try {
            // Intentar cargar desde API
            this.kanbanColumns = await this.api.get('/api/task-statuses');
        } catch (error) {
            // Fallback a columnas por defecto
            this.kanbanColumns = [
                { id: 'pending', name: 'Pendiente', color: '#6b7280', order: 1 },
                { id: 'in_progress', name: 'En Progreso', color: '#f59e0b', order: 2 },
                { id: 'review', name: 'En Revisión', color: '#3b82f6', order: 3 },
                { id: 'completed', name: 'Completado', color: '#10b981', order: 4 }
            ];
        }

        this.renderKanbanBoard();
    }

    async loadTasks(refresh = false) {
        this.state.setLoading('tasks', true);
        this.showLoadingState();

        try {
            const cacheKey = `tasks_${JSON.stringify(this.filters)}`;
            
            let tasks;
            if (!refresh && this.state.isCacheValid(cacheKey)) {
                tasks = this.state.getState('tasks.data');
            } else {
                tasks = await this.api.getTasks(null, this.filters);
                this.state.setTasks(tasks);
            }

            this.tasks = tasks;
            this.renderCurrentView();
            
        } catch (error) {
            console.error('Error cargando tareas:', error);
            this.state.setError('tasks', error);
            this.showErrorState(error);
        } finally {
            this.state.setLoading('tasks', false);
            this.hideLoadingState();
        }
    }

    renderKanbanBoard() {
        const kanbanBoard = document.getElementById('kanban-board');
        if (!kanbanBoard) return;

        kanbanBoard.innerHTML = this.kanbanColumns.map(column => `
            <div class="kanban-column" data-status="${column.id}">
                <div class="column-header" style="border-top: 3px solid ${column.color}">
                    <h3 class="column-title">${column.name}</h3>
                    <span class="task-count" id="count-${column.id}">0</span>
                    <button class="btn-add-task" data-status="${column.id}" title="Agregar tarea">
                        <i data-feather="plus"></i>
                    </button>
                </div>
                <div class="column-body" id="column-${column.id}">
                    <!-- Las tareas se renderizan aquí -->
                </div>
            </div>
        `).join('');

        // Configurar drag & drop
        this.setupDragAndDrop();
        
        // Inicializar iconos
        if (window.feather) {
            feather.replace();
        }
    }

    renderCurrentView() {
        switch (this.currentView) {
            case 'kanban':
                this.renderKanbanTasks();
                break;
            case 'list':
                this.renderListTasks();
                break;
            case 'calendar':
                this.renderCalendarTasks();
                break;
        }
    }

    renderKanbanTasks() {
        // Limpiar columnas
        this.kanbanColumns.forEach(column => {
            const columnBody = document.getElementById(`column-${column.id}`);
            if (columnBody) {
                columnBody.innerHTML = '';
            }
        });

        // Agrupar tareas por estado
        const tasksByStatus = this.tasks.reduce((acc, task) => {
            const status = task.status || 'pending';
            if (!acc[status]) acc[status] = [];
            acc[status].push(task);
            return acc;
        }, {});

        // Renderizar tareas en cada columna
        this.kanbanColumns.forEach(column => {
            const columnTasks = tasksByStatus[column.id] || [];
            const columnBody = document.getElementById(`column-${column.id}`);
            const countElement = document.getElementById(`count-${column.id}`);
            
            if (countElement) {
                countElement.textContent = columnTasks.length;
            }

            if (columnBody) {
                columnTasks.forEach(task => {
                    const taskCard = this.createTaskCard(task);
                    columnBody.appendChild(taskCard);
                });
            }
        });
    }

    createTaskCard(task) {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.draggable = this.config.dragDrop;
        card.dataset.taskId = task.id;
        
        const priorityClass = `priority-${task.priority || 'medium'}`;
        const dueDate = task.due_date ? new Date(task.due_date) : null;
        const isOverdue = dueDate && dueDate < new Date();
        
        card.innerHTML = `
            <div class="task-header">
                <h4 class="task-title">${task.title}</h4>
                <div class="task-menu">
                    <button class="btn-menu" onclick="taskController.toggleTaskMenu('${task.id}')">
                        <i data-feather="more-vertical"></i>
                    </button>
                </div>
            </div>
            
            <div class="task-body">
                ${task.description ? `<p class="task-description">${task.description}</p>` : ''}
                
                ${task.project ? `
                    <div class="task-project">
                        <i data-feather="folder"></i>
                        <span>${task.project.name}</span>
                    </div>
                ` : ''}
                
                <div class="task-meta">
                    <span class="task-priority ${priorityClass}">
                        ${this.getPriorityLabel(task.priority)}
                    </span>
                    
                    ${dueDate ? `
                        <span class="task-due-date ${isOverdue ? 'overdue' : ''}">
                            <i data-feather="calendar"></i>
                            ${this.formatDate(dueDate)}
                        </span>
                    ` : ''}
                </div>
                
                ${task.progress > 0 ? `
                    <div class="task-progress">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${task.progress}%"></div>
                        </div>
                        <span class="progress-text">${task.progress}%</span>
                    </div>
                ` : ''}
                
                ${task.tags && task.tags.length > 0 ? `
                    <div class="task-tags">
                        ${task.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                    </div>
                ` : ''}
            </div>
            
            <div class="task-footer">
                ${task.assignee ? `
                    <div class="task-assignee">
                        <div class="assignee-avatar">${task.assignee.avatar || task.assignee.name.charAt(0)}</div>
                        <span class="assignee-name">${task.assignee.name}</span>
                    </div>
                ` : '<span class="no-assignee">Sin asignar</span>'}
                
                <div class="task-actions">
                    ${task.comments_count > 0 ? `
                        <button class="btn-icon" title="Comentarios">
                            <i data-feather="message-circle"></i>
                            <span>${task.comments_count}</span>
                        </button>
                    ` : ''}
                    
                    ${task.attachments_count > 0 ? `
                        <button class="btn-icon" title="Archivos">
                            <i data-feather="paperclip"></i>
                            <span>${task.attachments_count}</span>
                        </button>
                    ` : ''}
                </div>
            </div>
        `;

        // Eventos de la tarjeta
        card.addEventListener('click', (e) => {
            if (!e.target.closest('.btn-menu') && !e.target.closest('.task-actions')) {
                this.showTaskQuickView(task);
            }
        });

        // Drag events
        if (this.config.dragDrop) {
            card.addEventListener('dragstart', (e) => {
                this.draggedTask = task;
                card.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('dragging');
                this.draggedTask = null;
            });
        }

        return card;
    }

    setupDragAndDrop() {
        if (!this.config.dragDrop) return;

        this.kanbanColumns.forEach(column => {
            const columnBody = document.getElementById(`column-${column.id}`);
            if (!columnBody) return;

            columnBody.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                columnBody.classList.add('drag-over');
            });

            columnBody.addEventListener('dragleave', () => {
                columnBody.classList.remove('drag-over');
            });

            columnBody.addEventListener('drop', async (e) => {
                e.preventDefault();
                columnBody.classList.remove('drag-over');
                
                if (this.draggedTask && this.draggedTask.status !== column.id) {
                    await this.updateTaskStatus(this.draggedTask.id, column.id);
                }
            });
        });
    }

    async updateTaskStatus(taskId, newStatus) {
        try {
            const updatedTask = await this.api.put(`/api/tasks/${taskId}/status`, {
                status: newStatus
            });

            // Actualizar estado local
            this.state.updateTask(taskId, { status: newStatus });
            
            // Re-renderizar vista
            this.renderCurrentView();
            
            // Emitir evento
            this.eventBus.emitTaskUpdated(updatedTask);
            
            // Notificación
            this.state.addNotification({
                type: 'success',
                message: 'Estado de tarea actualizado'
            });
            
        } catch (error) {
            console.error('Error actualizando estado de tarea:', error);
            this.state.addNotification({
                type: 'error',
                message: 'Error actualizando tarea'
            });
        }
    }

    setupEventListeners() {
        // Crear tarea
        document.getElementById('create-task-btn')?.addEventListener('click', () => {
            this.showCreateModal();
        });

        // Cambio de vista
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchView(e.target.closest('.view-btn').dataset.view);
            });
        });

        // Filtros
        document.getElementById('task-search')?.addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });

        document.getElementById('project-filter')?.addEventListener('change', (e) => {
            this.handleFilter('project_id', e.target.value);
        });

        document.getElementById('assignee-filter')?.addEventListener('change', (e) => {
            this.handleFilter('assignee_id', e.target.value);
        });

        document.getElementById('priority-filter')?.addEventListener('change', (e) => {
            this.handleFilter('priority', e.target.value);
        });

        // Toggle filtros avanzados
        document.getElementById('filter-toggle')?.addEventListener('click', () => {
            this.toggleAdvancedFilters();
        });

        // Refresh
        document.getElementById('refresh-tasks')?.addEventListener('click', () => {
            this.loadTasks(true);
        });

        // Modal events
        document.getElementById('close-task-modal')?.addEventListener('click', () => {
            this.hideModal('task-modal');
        });

        document.getElementById('save-task')?.addEventListener('click', () => {
            this.saveTask();
        });

        // Eventos globales
        this.eventBus.on('task:create-request', () => {
            this.showCreateModal();
        });

        this.eventBus.on('project:selected', (project) => {
            this.filters.project_id = project.id;
            this.loadTasks();
        });
    }

    setupRealTimeUpdates() {
        if (!this.config.realTimeUpdates) return;

        // Polling para actualizaciones
        setInterval(() => {
            this.loadTasks();
        }, this.config.refreshRate);

        // Escuchar eventos de otros usuarios
        this.eventBus.on('task:updated-external', (task) => {
            this.state.updateTask(task.id, task);
            this.renderCurrentView();
        });
    }

    switchView(viewName) {
        // Actualizar botones
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === viewName);
        });

        // Ocultar todas las vistas
        document.getElementById('kanban-view').style.display = 'none';
        document.getElementById('list-view').style.display = 'none';
        document.getElementById('calendar-view').style.display = 'none';

        // Mostrar vista seleccionada
        document.getElementById(`${viewName}-view`).style.display = 'block';

        this.currentView = viewName;
        this.renderCurrentView();
    }

    showCreateModal() {
        this.currentTask = null;
        document.getElementById('task-modal-title').textContent = 'Nueva Tarea';
        document.getElementById('task-form').reset();
        this.showModal('task-modal');
    }

    showEditModal(task) {
        this.currentTask = task;
        document.getElementById('task-modal-title').textContent = 'Editar Tarea';
        this.populateTaskForm(task);
        this.showModal('task-modal');
    }

    showTaskQuickView(task) {
        const content = document.getElementById('quick-view-content');
        content.innerHTML = this.getTaskQuickViewTemplate(task);
        document.getElementById('quick-view-title').textContent = task.title;
        this.showModal('task-quick-view');
    }

    async saveTask() {
        const form = document.getElementById('task-form');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const taskData = this.getTaskFormData();

        try {
            let result;
            if (this.currentTask) {
                result = await this.api.updateTask(this.currentTask.id, taskData);
                this.state.updateTask(this.currentTask.id, result);
                this.eventBus.emitTaskUpdated(result);
            } else {
                result = await this.api.createTask(taskData);
                this.state.addTask(result);
                this.eventBus.emitTaskCreated(result);
            }

            this.hideModal('task-modal');
            this.renderCurrentView();
            
            this.state.addNotification({
                type: 'success',
                message: this.currentTask ? 'Tarea actualizada' : 'Tarea creada'
            });

        } catch (error) {
            console.error('Error guardando tarea:', error);
            this.state.addNotification({
                type: 'error',
                message: 'Error guardando tarea'
            });
        }
    }

    // Utility methods
    getPriorityLabel(priority) {
        const labels = {
            low: 'Baja',
            medium: 'Media',
            high: 'Alta',
            urgent: 'Urgente'
        };
        return labels[priority] || priority;
    }

    formatDate(date) {
        return date.toLocaleDateString('es-ES', {
            day: '2-digit',
            month: '2-digit'
        });
    }

    showModal(modalId) {
        document.getElementById(modalId).style.display = 'flex';
    }

    hideModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
    }

    showLoadingState() {
        document.getElementById('tasks-loading')?.style.setProperty('display', 'flex');
    }

    hideLoadingState() {
        document.getElementById('tasks-loading')?.style.setProperty('display', 'none');
    }

    handleError(error) {
        console.error('Task controller error:', error);
        this.eventBus.emitError(error);
    }

    async destroy() {
        console.log('🗑️ TaskController destruido');
    }
}

// Hacer disponible globalmente
window.taskController = null;