// js/core/notifications.js - Advanced Notification System
class NotificationManager {
    static instance = null;
    
    constructor() {
        this.notifications = [];
        this.container = null;
        this.maxNotifications = 5;
        this.defaultDuration = 5000;
    }
    
    static getInstance() {
        if (!NotificationManager.instance) {
            NotificationManager.instance = new NotificationManager();
        }
        return NotificationManager.instance;
    }
    
    static initialize() {
        const manager = NotificationManager.getInstance();
        manager.createContainer();
        manager.requestPermission();
        return manager;
    }
    
    createContainer() {
        this.container = document.getElementById('notifications-container');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'notifications-container';
            this.container.className = 'notifications-container';
            document.body.appendChild(this.container);
        }
    }
    
    async requestPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            await Notification.requestPermission();
        }
    }
    
    show(message, type = 'info', options = {}) {
        const notification = {
            id: this.generateId(),
            message,
            type,
            timestamp: new Date(),
            duration: options.duration || this.defaultDuration,
            persistent: options.persistent || false,
            actions: options.actions || []
        };
        
        this.notifications.push(notification);
        this.renderNotification(notification);
        
        // Auto-remove non-persistent notifications
        if (!notification.persistent) {
            setTimeout(() => {
                this.remove(notification.id);
            }, notification.duration);
        }
        
        // Browser notification for important messages
        if (options.browser && Notification.permission === 'granted') {
            new Notification(message, {
                icon: '/favicon.ico',
                tag: notification.id
            });
        }
        
        // Log notification
        if (window.AuditManager) {
            AuditManager.getInstance().logEvent('notification', 'show', {
                type,
                message: message.substring(0, 100)
            });
        }
        
        // Limit notifications
        if (this.notifications.length > this.maxNotifications) {
            const oldest = this.notifications.shift();
            this.remove(oldest.id);
        }
        
        return notification.id;
    }
    
    renderNotification(notification) {
        const element = document.createElement('div');
        element.className = `notification notification-${notification.type}`;
        element.setAttribute('data-id', notification.id);
        element.setAttribute('role', 'alert');
        element.setAttribute('aria-live', 'polite');
        
        element.innerHTML = `
            <div class="notification-content">
                <div class="notification-icon">
                    <i class="icon-${this.getIcon(notification.type)}" aria-hidden="true"></i>
                </div>
                <div class="notification-message">${notification.message}</div>
                <div class="notification-actions">
                    ${notification.actions.map(action => 
                        `<button class="notification-action" data-action="${action.id}">${action.label}</button>`
                    ).join('')}
                    <button class="notification-close" aria-label="Cerrar notificación">
                        <i class="icon-close" aria-hidden="true"></i>
                    </button>
                </div>
            </div>
            <div class="notification-progress"></div>
        `;
        
        // Add event listeners
        element.querySelector('.notification-close').addEventListener('click', () => {
            this.remove(notification.id);
        });
        
        notification.actions.forEach(action => {
            const button = element.querySelector(`[data-action="${action.id}"]`);
            if (button) {
                button.addEventListener('click', () => {
                    action.callback();
                    if (action.closeOnClick !== false) {
                        this.remove(notification.id);
                    }
                });
            }
        });
        
        // Add animation
        element.style.transform = 'translateX(100%)';
        element.style.opacity = '0';
        
        this.container.appendChild(element);
        
        // Trigger animation
        requestAnimationFrame(() => {
            element.style.transform = 'translateX(0)';
            element.style.opacity = '1';
        });
        
        // Progress bar animation
        if (!notification.persistent) {
            const progressBar = element.querySelector('.notification-progress');
            progressBar.style.animation = `notification-progress ${notification.duration}ms linear`;
        }
    }
    
    remove(id) {
        const element = this.container.querySelector(`[data-id="${id}"]`);
        if (element) {
            element.style.transform = 'translateX(100%)';
            element.style.opacity = '0';
            
            setTimeout(() => {
                if (element.parentNode) {
                    element.parentNode.removeChild(element);
                }
            }, 300);
        }
        
        this.notifications = this.notifications.filter(n => n.id !== id);
    }
    
    clear() {
        this.notifications.forEach(n => this.remove(n.id));
        this.notifications = [];
    }
    
    getIcon(type) {
        const icons = {
            success: 'check',
            error: 'alert',
            warning: 'warning',
            info: 'info'
        };
        return icons[type] || 'info';
    }
    
    generateId() {
        return `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    
    // Convenience methods
    success(message, options = {}) {
        return this.show(message, 'success', options);
    }
    
    error(message, options = {}) {
        return this.show(message, 'error', { ...options, persistent: true });
    }
    
    warning(message, options = {}) {
        return this.show(message, 'warning', options);
    }
    
    info(message, options = {}) {
        return this.show(message, 'info', options);
    }
}