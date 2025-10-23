// Sistema de KPIs dinámicos para el dashboard
class DashboardKPIs {
    constructor() {
        this.apiBase = window.location.origin.includes('localhost') ? 'http://localhost:3001' : '';
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutos
        this.updateInterval = null;
    }
    
    // Inicializar sistema de KPIs
    async initialize() {
        try {
            await this.loadAllKPIs();
            this.startAutoUpdate();
            console.log('✅ Sistema de KPIs inicializado');
        } catch (error) {
            console.error('❌ Error inicializando KPIs:', error);
            this.loadFallbackKPIs();
        }
    }
    
    // Cargar todos los KPIs
    async loadAllKPIs() {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay token de autenticación');
        }
        
        try {
            // Cargar estadísticas principales
            const statsResponse = await fetch(`${this.apiBase}/api/dashboard/stats`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (statsResponse.ok) {
                const stats = await statsResponse.json();
                this.updateMainKPIs(stats);
            } else {
                throw new Error('Error cargando estadísticas principales');
            }
            
            // Cargar KPIs adicionales en paralelo
            await Promise.all([
                this.loadProjectKPIs(),
                this.loadTaskKPIs(),
                this.loadUserKPIs(),
                this.loadRecentActivity()
            ]);
            
        } catch (error) {
            console.error('Error loading KPIs:', error);
            throw error;
        }
    }
    
    // Actualizar KPIs principales
    updateMainKPIs(stats) {
        const kpis = [
            { id: 'projects-count', value: stats.projects || 0, label: 'Proyectos Activos' },
            { id: 'companies-count', value: stats.companies || 0, label: 'Clientes' },
            { id: 'users-count', value: stats.users || 0, label: 'Usuarios' },
            { id: 'tasks-count', value: stats.tasks || 0, label: 'Tareas Totales' }
        ];
        
        kpis.forEach(kpi => {
            const element = document.getElementById(kpi.id);
            if (element) {
                this.animateNumber(element, kpi.value);
            }
        });
        
        console.log('📊 KPIs principales actualizados:', stats);
    }
    
    // Cargar KPIs de proyectos
    async loadProjectKPIs() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${this.apiBase}/api/projects/stats`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const projectStats = await response.json();
                this.updateProjectStats(projectStats);
            }
        } catch (error) {
            console.log('Project KPIs not available:', error.message);
        }
    }
    
    // Cargar KPIs de tareas
    async loadTaskKPIs() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${this.apiBase}/api/tasks/stats`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const taskStats = await response.json();
                this.updateTaskStats(taskStats);
            }
        } catch (error) {
            console.log('Task KPIs not available:', error.message);
        }
    }
    
    // Cargar KPIs de usuarios
    async loadUserKPIs() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${this.apiBase}/api/users/stats`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const userStats = await response.json();
                this.updateUserStats(userStats);
            }
        } catch (error) {
            console.log('User KPIs not available:', error.message);
        }
    }
    
    // Cargar actividad reciente
    async loadRecentActivity() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${this.apiBase}/api/activity/recent`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                const activities = await response.json();
                this.updateRecentActivity(activities);
            }
        } catch (error) {
            console.log('Recent activity not available:', error.message);
        }
    }
    
    // Actualizar estadísticas de proyectos
    updateProjectStats(stats) {
        // Actualizar progreso de proyectos
        const progressElement = document.getElementById('project-progress');
        if (progressElement && stats.completion) {
            progressElement.style.width = `${stats.completion}%`;
            progressElement.textContent = `${stats.completion}%`;
        }
        
        // Actualizar proyectos por estado
        if (stats.byStatus) {
            const activeElement = document.getElementById('active-projects');
            const completedElement = document.getElementById('completed-projects');
            
            if (activeElement) activeElement.textContent = stats.byStatus.active || 0;
            if (completedElement) completedElement.textContent = stats.byStatus.completed || 0;
        }
    }
    
    // Actualizar estadísticas de tareas
    updateTaskStats(stats) {
        if (stats.byStatus) {
            const pendingElement = document.getElementById('pending-tasks');
            const inProgressElement = document.getElementById('in-progress-tasks');
            const completedTasksElement = document.getElementById('completed-tasks');
            
            if (pendingElement) pendingElement.textContent = stats.byStatus.pending || 0;
            if (inProgressElement) inProgressElement.textContent = stats.byStatus.in_progress || 0;
            if (completedTasksElement) completedTasksElement.textContent = stats.byStatus.completed || 0;
        }
        
        // Actualizar eficiencia
        if (stats.efficiency) {
            const efficiencyElement = document.getElementById('task-efficiency');
            if (efficiencyElement) {
                efficiencyElement.textContent = `${stats.efficiency}%`;
            }
        }
    }
    
    // Actualizar estadísticas de usuarios
    updateUserStats(stats) {
        const activeUsersElement = document.getElementById('active-users');
        const onlineUsersElement = document.getElementById('online-users');
        
        if (activeUsersElement && stats.active) {
            activeUsersElement.textContent = stats.active;
        }
        
        if (onlineUsersElement && stats.online) {
            onlineUsersElement.textContent = stats.online;
        }
    }
    
    // Actualizar actividad reciente
    updateRecentActivity(activities) {
        const activityContainer = document.getElementById('recent-activity');
        if (!activityContainer || !activities.length) return;
        
        const activityHTML = activities.slice(0, 5).map(activity => `
            <div class="activity-item d-flex align-items-center mb-2">
                <div class="activity-icon me-2">
                    <i class="fas fa-${this.getActivityIcon(activity.type)} text-primary"></i>
                </div>
                <div class="activity-content flex-grow-1">
                    <small class="text-muted">${activity.description}</small>
                    <div class="text-xs text-muted">${this.formatTime(activity.timestamp)}</div>
                </div>
            </div>
        `).join('');
        
        activityContainer.innerHTML = activityHTML;
    }
    
    // Obtener icono para tipo de actividad
    getActivityIcon(type) {
        const icons = {
            'project_created': 'plus-circle',
            'task_completed': 'check-circle',
            'user_login': 'sign-in-alt',
            'file_uploaded': 'upload',
            'comment_added': 'comment',
            'default': 'info-circle'
        };
        
        return icons[type] || icons.default;
    }
    
    // Formatear tiempo relativo
    formatTime(timestamp) {
        const now = new Date();
        const time = new Date(timestamp);
        const diff = now - time;
        
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return 'Ahora mismo';
        if (minutes < 60) return `Hace ${minutes} min`;
        if (hours < 24) return `Hace ${hours} h`;
        return `Hace ${days} días`;
    }
    
    // Animar números
    animateNumber(element, targetValue, duration = 1000) {
        const startValue = parseInt(element.textContent) || 0;
        const increment = (targetValue - startValue) / (duration / 16);
        let currentValue = startValue;
        
        const animate = () => {
            currentValue += increment;
            
            if ((increment > 0 && currentValue >= targetValue) || 
                (increment < 0 && currentValue <= targetValue)) {
                element.textContent = targetValue;
                return;
            }
            
            element.textContent = Math.floor(currentValue);
            requestAnimationFrame(animate);
        };
        
        animate();
    }
    
    // Cargar KPIs de fallback (datos mock)
    loadFallbackKPIs() {
        console.log('🔄 Cargando KPIs de fallback');
        
        const fallbackStats = {
            projects: 12,
            companies: 8,
            users: 15,
            tasks: 45
        };
        
        this.updateMainKPIs(fallbackStats);
        
        // Simular otros KPIs
        setTimeout(() => {
            this.updateProjectStats({
                completion: 68,
                byStatus: { active: 8, completed: 4 }
            });
            
            this.updateTaskStats({
                byStatus: { pending: 12, in_progress: 18, completed: 15 },
                efficiency: 85
            });
            
            this.updateUserStats({
                active: 12,
                online: 5
            });
        }, 500);
    }
    
    // Iniciar actualización automática
    startAutoUpdate() {
        // Actualizar cada 5 minutos
        this.updateInterval = setInterval(() => {
            this.loadAllKPIs().catch(error => {
                console.log('Auto-update failed:', error.message);
            });
        }, 5 * 60 * 1000);
    }
    
    // Detener actualización automática
    stopAutoUpdate() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }
    
    // Forzar actualización manual
    async forceUpdate() {
        try {
            await this.loadAllKPIs();
            this.showUpdateNotification('KPIs actualizados correctamente');
        } catch (error) {
            this.showUpdateNotification('Error actualizando KPIs', 'error');
        }
    }
    
    // Mostrar notificación de actualización
    showUpdateNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `alert alert-${type === 'error' ? 'danger' : 'success'} alert-dismissible fade show position-fixed`;
        notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 250px;';
        notification.innerHTML = `
            <small>${message}</small>
            <button type="button" class="btn-close btn-close-sm" onclick="this.parentElement.remove()"></button>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }
    
    // Limpiar recursos
    destroy() {
        this.stopAutoUpdate();
        this.cache.clear();
    }
}

// Instancia global
window.dashboardKPIs = new DashboardKPIs();

// Auto-inicializar cuando el DOM esté listo
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.dashboardKPIs.initialize();
    });
} else {
    window.dashboardKPIs.initialize();
}

// Limpiar al salir de la página
window.addEventListener('beforeunload', () => {
    if (window.dashboardKPIs) {
        window.dashboardKPIs.destroy();
    }
});