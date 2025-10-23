// Dynamic Renderer - Sistema de renderizado dinámico y componentes
class DynamicRenderer {
    constructor() {
        this.components = new Map();
        this.templates = new Map();
        this.observers = new Map();
        this.lazyLoader = null;
        
        this.init();
    }

    init() {
        this.setupLazyLoading();
        this.registerDefaultComponents();
        console.log('🎨 DynamicRenderer inicializado');
    }

    // ===== COMPONENT REGISTRATION =====
    
    registerComponent(name, componentClass) {
        this.components.set(name, componentClass);
    }

    registerTemplate(name, template) {
        this.templates.set(name, template);
    }

    registerDefaultComponents() {
        // Registrar componentes base
        this.registerComponent('project-card', ProjectCard);
        this.registerComponent('task-item', TaskItem);
        this.registerComponent('user-card', UserCard);
        this.registerComponent('kpi-widget', KPIWidget);
        this.registerComponent('activity-item', ActivityItem);
        this.registerComponent('data-table', DataTable);
        this.registerComponent('modal', Modal);
        this.registerComponent('notification', Notification);
    }

    // ===== DYNAMIC RENDERING =====
    
    render(componentName, data, container, options = {}) {
        const ComponentClass = this.components.get(componentName);
        if (!ComponentClass) {
            throw new Error(`Component '${componentName}' not found`);
        }

        const component = new ComponentClass(data, container, options);
        const element = component.render();
        
        // Configurar observador para actualizaciones
        this.setupComponentObserver(component, data);
        
        return { component, element };
    }

    renderList(componentName, dataArray, container, options = {}) {
        const {
            wrapper = 'div',
            wrapperClass = '',
            emptyMessage = 'No hay elementos para mostrar',
            loadingMessage = 'Cargando...',
            errorMessage = 'Error cargando datos',
            virtualScroll = false,
            itemHeight = 100,
            batchSize = 20
        } = options;

        // Limpiar contenedor
        container.innerHTML = '';

        // Crear wrapper
        const wrapperElement = document.createElement(wrapper);
        if (wrapperClass) {
            wrapperElement.className = wrapperClass;
        }
        container.appendChild(wrapperElement);

        // Manejar estados especiales
        if (!dataArray) {
            this.renderLoadingState(wrapperElement, loadingMessage);
            return { wrapper: wrapperElement, components: [] };
        }

        if (dataArray.length === 0) {
            this.renderEmptyState(wrapperElement, emptyMessage);
            return { wrapper: wrapperElement, components: [] };
        }

        // Renderizado virtual para listas grandes
        if (virtualScroll && dataArray.length > 50) {
            return this.renderVirtualList(componentName, dataArray, wrapperElement, {
                itemHeight,
                batchSize,
                ...options
            });
        }

        // Renderizado normal con batching
        return this.renderBatchedList(componentName, dataArray, wrapperElement, {
            batchSize,
            ...options
        });
    }

    renderBatchedList(componentName, dataArray, container, options = {}) {
        const { batchSize = 20, animateEntrance = true } = options;
        const components = [];
        let currentBatch = 0;

        const renderBatch = () => {
            const start = currentBatch * batchSize;
            const end = Math.min(start + batchSize, dataArray.length);
            
            for (let i = start; i < end; i++) {
                const item = dataArray[i];
                const { component, element } = this.render(componentName, item, container);
                
                components.push(component);
                
                // Animación de entrada
                if (animateEntrance) {
                    element.style.opacity = '0';
                    element.style.transform = 'translateY(20px)';
                    
                    setTimeout(() => {
                        element.style.transition = 'all 0.3s ease';
                        element.style.opacity = '1';
                        element.style.transform = 'translateY(0)';
                    }, (i - start) * 50);
                }
            }

            currentBatch++;
            
            // Continuar con el siguiente batch si hay más elementos
            if (end < dataArray.length) {
                setTimeout(renderBatch, 100);
            }
        };

        renderBatch();
        
        return { wrapper: container, components };
    }

    renderVirtualList(componentName, dataArray, container, options = {}) {
        const { itemHeight = 100, batchSize = 20 } = options;
        
        const virtualScroller = new VirtualScroller(
            container,
            itemHeight,
            (item, index) => {
                const tempContainer = document.createElement('div');
                const { element } = this.render(componentName, item, tempContainer);
                return element.outerHTML;
            }
        );

        virtualScroller.setData(dataArray);
        
        return { wrapper: container, virtualScroller };
    }

    // ===== STATE RENDERING =====
    
    renderLoadingState(container, message = 'Cargando...') {
        container.innerHTML = `
            <div class="loading-state">
                <div class="loading-spinner"></div>
                <p class="loading-message">${message}</p>
            </div>
        `;
    }

    renderEmptyState(container, message = 'No hay elementos', actionButton = null) {
        let actionHTML = '';
        if (actionButton) {
            actionHTML = `
                <button class="btn btn-primary empty-action" 
                        onclick="${actionButton.action}">
                    ${actionButton.text}
                </button>
            `;
        }

        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📭</div>
                <h3 class="empty-title">Sin contenido</h3>
                <p class="empty-message">${message}</p>
                ${actionHTML}
            </div>
        `;
    }

    renderErrorState(container, error, retryAction = null) {
        let retryHTML = '';
        if (retryAction) {
            retryHTML = `
                <button class="btn btn-primary error-retry" 
                        onclick="${retryAction}">
                    Reintentar
                </button>
            `;
        }

        container.innerHTML = `
            <div class="error-state">
                <div class="error-icon">⚠️</div>
                <h3 class="error-title">Error</h3>
                <p class="error-message">${error.message || 'Ha ocurrido un error'}</p>
                ${retryHTML}
            </div>
        `;
    }

    renderSkeletonState(container, count = 3, type = 'card') {
        const skeletons = Array(count).fill(null).map(() => {
            switch (type) {
                case 'card':
                    return `
                        <div class="skeleton-card">
                            <div class="skeleton-header">
                                <div class="skeleton-title"></div>
                                <div class="skeleton-badge"></div>
                            </div>
                            <div class="skeleton-body">
                                <div class="skeleton-text"></div>
                                <div class="skeleton-text short"></div>
                            </div>
                        </div>
                    `;
                case 'list':
                    return `
                        <div class="skeleton-list-item">
                            <div class="skeleton-avatar"></div>
                            <div class="skeleton-content">
                                <div class="skeleton-title"></div>
                                <div class="skeleton-text"></div>
                            </div>
                        </div>
                    `;
                case 'table':
                    return `
                        <tr class="skeleton-row">
                            <td><div class="skeleton-text"></div></td>
                            <td><div class="skeleton-text short"></div></td>
                            <td><div class="skeleton-badge"></div></td>
                            <td><div class="skeleton-text"></div></td>
                        </tr>
                    `;
                default:
                    return `<div class="skeleton-item"></div>`;
            }
        }).join('');

        container.innerHTML = `<div class="skeleton-container">${skeletons}</div>`;
    }

    // ===== COMPONENT UPDATES =====
    
    updateComponent(component, newData) {
        if (component && typeof component.update === 'function') {
            component.update(newData);
        }
    }

    updateComponentList(components, newDataArray) {
        components.forEach((component, index) => {
            if (newDataArray[index]) {
                this.updateComponent(component, newDataArray[index]);
            }
        });
    }

    // ===== LAZY LOADING =====
    
    setupLazyLoading() {
        this.lazyLoader = new IntersectionObserver(
            this.handleLazyLoad.bind(this),
            { threshold: 0.1, rootMargin: '50px' }
        );
    }

    observeLazyLoad(element, loadFunction) {
        element.dataset.lazyLoad = loadFunction.name;
        this.lazyLoader.observe(element);
    }

    handleLazyLoad(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                const functionName = element.dataset.lazyLoad;
                
                if (window[functionName]) {
                    window[functionName](element);
                    this.lazyLoader.unobserve(element);
                }
            }
        });
    }

    // ===== COMPONENT OBSERVERS =====
    
    setupComponentObserver(component, initialData) {
        if (!component.id) {
            component.id = this.generateId();
        }

        const observer = {
            component,
            data: initialData,
            lastUpdate: Date.now()
        };

        this.observers.set(component.id, observer);
    }

    notifyComponentUpdate(componentId, newData) {
        const observer = this.observers.get(componentId);
        if (observer) {
            observer.data = newData;
            observer.lastUpdate = Date.now();
            this.updateComponent(observer.component, newData);
        }
    }

    // ===== TEMPLATE SYSTEM =====
    
    compileTemplate(templateString, data) {
        return templateString.replace(/\{\{(\w+)\}\}/g, (match, key) => {
            return this.getNestedProperty(data, key) || '';
        });
    }

    renderFromTemplate(templateName, data, container) {
        const template = this.templates.get(templateName);
        if (!template) {
            throw new Error(`Template '${templateName}' not found`);
        }

        const compiled = this.compileTemplate(template, data);
        
        if (container) {
            container.innerHTML = compiled;
            return container;
        }
        
        const element = document.createElement('div');
        element.innerHTML = compiled;
        return element.firstElementChild;
    }

    // ===== ANIMATION HELPERS =====
    
    animateIn(element, animation = 'fadeIn') {
        element.classList.add('animate-in', animation);
        
        return new Promise(resolve => {
            element.addEventListener('animationend', () => {
                element.classList.remove('animate-in', animation);
                resolve();
            }, { once: true });
        });
    }

    animateOut(element, animation = 'fadeOut') {
        element.classList.add('animate-out', animation);
        
        return new Promise(resolve => {
            element.addEventListener('animationend', () => {
                element.remove();
                resolve();
            }, { once: true });
        });
    }

    // ===== UTILITY METHODS =====
    
    getNestedProperty(obj, path) {
        return path.split('.').reduce((current, key) => {
            return current && current[key] !== undefined ? current[key] : '';
        }, obj);
    }

    generateId() {
        return Math.random().toString(36).substr(2, 9);
    }

    // ===== CLEANUP =====
    
    cleanup() {
        // Limpiar observadores
        this.observers.clear();
        
        // Desconectar lazy loader
        if (this.lazyLoader) {
            this.lazyLoader.disconnect();
        }
        
        console.log('🧹 DynamicRenderer limpiado');
    }
}

// ===== BASE COMPONENT CLASS =====

class BaseComponent {
    constructor(data, container, options = {}) {
        this.data = data;
        this.container = container;
        this.options = options;
        this.element = null;
        this.id = this.generateId();
        this.eventListeners = [];
    }

    render() {
        this.element = this.createElement();
        this.bindEvents();
        
        if (this.container) {
            this.container.appendChild(this.element);
        }
        
        return this.element;
    }

    createElement() {
        const element = document.createElement('div');
        element.innerHTML = this.getTemplate();
        return element.firstElementChild;
    }

    getTemplate() {
        return '<div>Base Component</div>';
    }

    update(newData) {
        this.data = { ...this.data, ...newData };
        if (this.element) {
            const newElement = this.createElement();
            this.element.replaceWith(newElement);
            this.element = newElement;
            this.bindEvents();
        }
    }

    bindEvents() {
        // Override en componentes específicos
    }

    addEventListener(selector, event, handler) {
        const element = this.element.querySelector(selector);
        if (element) {
            element.addEventListener(event, handler);
            this.eventListeners.push({ element, event, handler });
        }
    }

    destroy() {
        // Limpiar event listeners
        this.eventListeners.forEach(({ element, event, handler }) => {
            element.removeEventListener(event, handler);
        });
        
        // Remover elemento del DOM
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
    }

    generateId() {
        return Math.random().toString(36).substr(2, 9);
    }
}

// ===== SPECIFIC COMPONENTS =====

class ProjectCard extends BaseComponent {
    getTemplate() {
        const { name, description, status, priority, progress, team = [] } = this.data;
        
        return `
            <div class="project-card" data-id="${this.data.id}">
                <div class="project-header">
                    <h3 class="project-name">${name}</h3>
                    <span class="project-status status-${status}">${this.getStatusLabel(status)}</span>
                </div>
                <div class="project-body">
                    <p class="project-description">${description || 'Sin descripción'}</p>
                    <div class="project-meta">
                        <span class="project-priority priority-${priority}">${this.getPriorityLabel(priority)}</span>
                        <span class="project-progress">${progress || 0}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progress || 0}%"></div>
                    </div>
                </div>
                <div class="project-footer">
                    <div class="project-team">
                        ${this.renderTeam(team)}
                    </div>
                    <div class="project-actions">
                        <button class="btn-action btn-edit" data-action="edit">
                            <i data-feather="edit"></i>
                        </button>
                        <button class="btn-action btn-view" data-action="view">
                            <i data-feather="eye"></i>
                        </button>
                        <button class="btn-action btn-delete" data-action="delete">
                            <i data-feather="trash-2"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    bindEvents() {
        this.addEventListener('.btn-edit', 'click', () => {
            window.app.eventBus.emit('project:edit', this.data);
        });

        this.addEventListener('.btn-view', 'click', () => {
            window.app.eventBus.emit('project:view', this.data);
        });

        this.addEventListener('.btn-delete', 'click', () => {
            if (confirm('¿Eliminar este proyecto?')) {
                window.app.eventBus.emit('project:delete', this.data.id);
            }
        });
    }

    renderTeam(team) {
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

    getPriorityLabel(priority) {
        const labels = {
            low: 'Baja',
            medium: 'Media',
            high: 'Alta',
            urgent: 'Urgente'
        };
        return labels[priority] || priority;
    }
}

class KPIWidget extends BaseComponent {
    getTemplate() {
        const { title, value, trend, icon, color = 'primary' } = this.data;
        
        return `
            <div class="kpi-card">
                <div class="kpi-header">
                    <div class="kpi-title">${title}</div>
                    <div class="kpi-icon ${color}">
                        <i data-feather="${icon}"></i>
                    </div>
                </div>
                <div class="kpi-value" data-value="${value}">0</div>
                <div class="kpi-trend ${this.getTrendClass(trend)}">
                    <i data-feather="${this.getTrendIcon(trend)}"></i>
                    <span>${this.getTrendText(trend)}</span>
                </div>
            </div>
        `;
    }

    render() {
        const element = super.render();
        this.animateValue();
        return element;
    }

    animateValue() {
        const valueElement = this.element.querySelector('.kpi-value');
        const targetValue = parseInt(this.data.value);
        
        let currentValue = 0;
        const increment = targetValue / 30;
        const timer = setInterval(() => {
            currentValue += increment;
            if (currentValue >= targetValue) {
                currentValue = targetValue;
                clearInterval(timer);
            }
            valueElement.textContent = Math.floor(currentValue);
        }, 50);
    }

    getTrendClass(trend) {
        if (trend > 0) return 'positive';
        if (trend < 0) return 'negative';
        return 'neutral';
    }

    getTrendIcon(trend) {
        if (trend > 0) return 'trending-up';
        if (trend < 0) return 'trending-down';
        return 'minus';
    }

    getTrendText(trend) {
        if (trend > 0) return `+${trend}% vs mes anterior`;
        if (trend < 0) return `${trend}% vs mes anterior`;
        return 'Sin cambios';
    }
}

class ActivityItem extends BaseComponent {
    getTemplate() {
        const { user, action, time, type } = this.data;
        
        return `
            <div class="activity-item-optimized">
                <div class="activity-avatar">${user.avatar || user.name.charAt(0)}</div>
                <div class="activity-content">
                    <div class="activity-text">
                        <strong>${user.name}</strong> ${action}
                    </div>
                    <div class="activity-time">Hace ${time}</div>
                </div>
                <div class="activity-type type-${type}">
                    <i data-feather="${this.getTypeIcon(type)}"></i>
                </div>
            </div>
        `;
    }

    getTypeIcon(type) {
        const icons = {
            project_created: 'folder-plus',
            task_completed: 'check-circle',
            user_joined: 'user-plus',
            document_uploaded: 'upload',
            comment_added: 'message-circle'
        };
        return icons[type] || 'activity';
    }
}

// Virtual Scroller para listas grandes
class VirtualScroller {
    constructor(container, itemHeight, renderItem) {
        this.container = container;
        this.itemHeight = itemHeight;
        this.renderItem = renderItem;
        this.data = [];
        this.visibleStart = 0;
        this.visibleEnd = 0;
        this.scrollTop = 0;
        
        this.setupScrollListener();
    }

    setData(data) {
        this.data = data;
        this.updateVisibleRange();
        this.render();
    }

    setupScrollListener() {
        this.container.addEventListener('scroll', () => {
            this.scrollTop = this.container.scrollTop;
            this.updateVisibleRange();
            this.render();
        });
    }

    updateVisibleRange() {
        const containerHeight = this.container.clientHeight;
        const buffer = 5; // Items extra para suavizar scroll
        
        this.visibleStart = Math.max(0, Math.floor(this.scrollTop / this.itemHeight) - buffer);
        this.visibleEnd = Math.min(
            this.data.length,
            this.visibleStart + Math.ceil(containerHeight / this.itemHeight) + buffer * 2
        );
    }

    render() {
        const totalHeight = this.data.length * this.itemHeight;
        const offsetY = this.visibleStart * this.itemHeight;
        
        const visibleItems = this.data
            .slice(this.visibleStart, this.visibleEnd)
            .map((item, index) => this.renderItem(item, this.visibleStart + index))
            .join('');

        this.container.innerHTML = `
            <div style="height: ${totalHeight}px; position: relative;">
                <div style="transform: translateY(${offsetY}px);">
                    ${visibleItems}
                </div>
            </div>
        `;
    }
}