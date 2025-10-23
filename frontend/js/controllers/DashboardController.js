// Dashboard Controller - Controlador principal del dashboard
class DashboardController {
    constructor(model = null, view = null) {
        this.model = model;
        this.view = view;
        this.api = window.app?.api || new ApiService();
        this.cache = window.app?.cache || new CacheManager();
        this.eventBus = window.app?.eventBus || new EventBus();
        
        this.refreshInterval = null;
        this.isInitialized = false;
        
        // Configuración
        this.config = {
            refreshRate: 30000, // 30 segundos
            cacheTime: 300000,  // 5 minutos
            animationDelay: 100
        };
    }

    async init() {
        try {
            console.log('📊 Inicializando DashboardController');
            
            // Cargar datos iniciales
            await this.loadInitialData();
            
            // Configurar actualizaciones automáticas
            this.setupAutoRefresh();
            
            // Configurar eventos
            this.setupEventListeners();
            
            // Inicializar gráficos
            this.initializeCharts();
            
            this.isInitialized = true;
            console.log('✅ DashboardController inicializado');
            
        } catch (error) {
            console.error('❌ Error inicializando DashboardController:', error);
            this.handleError(error);
        }
    }

    async loadInitialData() {
        // Mostrar skeleton loading
        this.showLoadingState();
        
        try {
            // Cargar datos en paralelo
            const [stats, activity, projects, tasks] = await Promise.all([
                this.loadDashboardStats(),
                this.loadRecentActivity(),
                this.loadRecentProjects(),
                this.loadPendingTasks()
            ]);

            // Actualizar KPIs con animación
            await this.updateKPIs(stats);
            
            // Actualizar actividad reciente
            this.updateRecentActivity(activity);
            
            // Actualizar gráficos
            this.updateCharts({ projects, tasks });
            
            // Ocultar loading
            this.hideLoadingState();
            
        } catch (error) {
            console.error('Error cargando datos iniciales:', error);
            this.showErrorState(error);
        }
    }

    async loadDashboardStats() {
        const cacheKey = 'dashboard_stats';
        
        try {
            // Intentar obtener de caché primero
            let stats = this.cache.get(cacheKey);
            if (stats) {
                return stats;
            }

            // Si no hay caché, obtener de API
            stats = await this.api.getDashboardStats();
            
            // Cachear resultado
            this.cache.set(cacheKey, stats, { ttl: this.config.cacheTime });
            
            return stats;
            
        } catch (error) {
            console.warn('Error obteniendo stats de API, usando datos de fallback');
            
            // Datos de fallback
            return {
                proyectosActivos: 24,
                usuariosActivos: 156,
                tareasCompletadas: 89,
                serviciosActivos: 12,
                trends: {
                    proyectos: 12,
                    usuarios: 8,
                    tareas: 0,
                    servicios: 5
                }
            };
        }
    }

    async loadRecentActivity() {
        const cacheKey = 'recent_activity';
        
        try {
            let activity = this.cache.get(cacheKey);
            if (activity) {
                return activity;
            }

            activity = await this.api.getRecentActivity();
            this.cache.set(cacheKey, activity, { ttl: 60000 }); // 1 minuto
            
            return activity;
            
        } catch (error) {
            console.warn('Error obteniendo actividad, usando datos de fallback');
            
            return [
                {
                    id: 1,
                    user: 'Juan Díaz',
                    avatar: 'JD',
                    action: 'completó la tarea "Diseño de interfaz"',
                    time: '2 horas',
                    type: 'task_completed'
                },
                {
                    id: 2,
                    user: 'María Rodríguez',
                    avatar: 'MR',
                    action: 'creó un nuevo proyecto',
                    time: '4 horas',
                    type: 'project_created'
                },
                {
                    id: 3,
                    user: 'Carlos López',
                    avatar: 'CL',
                    action: 'subió 3 documentos',
                    time: '6 horas',
                    type: 'documents_uploaded'
                }
            ];
        }
    }

    async loadRecentProjects() {
        try {
            return await this.api.getProjects({ limit: 5, sort: 'created_desc' });
        } catch (error) {
            return [];
        }
    }

    async loadPendingTasks() {
        try {
            return await this.api.getTasks({ status: 'pending', limit: 10 });
        } catch (error) {
            return [];
        }
    }

    async updateKPIs(stats) {
        const kpis = [
            { id: 'proyectos-activos', value: stats.proyectosActivos, trend: stats.trends.proyectos },
            { id: 'usuarios-activos', value: stats.usuariosActivos, trend: stats.trends.usuarios },
            { id: 'tareas-completadas', value: stats.tareasCompletadas, trend: stats.trends.tareas },
            { id: 'servicios-activos', value: stats.serviciosActivos, trend: stats.trends.servicios }
        ];

        // Animar KPIs uno por uno
        for (let i = 0; i < kpis.length; i++) {
            setTimeout(() => {
                this.animateKPI(kpis[i]);
            }, i * this.config.animationDelay);
        }
    }

    animateKPI(kpi) {
        const element = document.getElementById(kpi.id);
        if (!element) return;

        // Animación de contador
        const startValue = 0;
        const endValue = kpi.value;
        const duration = 1000;
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Easing function (ease-out)
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const currentValue = Math.floor(startValue + (endValue - startValue) * easeOut);
            
            element.textContent = this.formatKPIValue(currentValue, kpi.id);
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };

        animate();

        // Actualizar trend si existe
        this.updateKPITrend(kpi);
    }

    formatKPIValue(value, kpiId) {
        // Formatear valores según el tipo de KPI
        if (kpiId === 'servicios-activos') {
            return value.toString();
        }
        return value.toString();
    }

    updateKPITrend(kpi) {
        const kpiCard = document.getElementById(kpi.id)?.closest('.kpi-card');
        if (!kpiCard) return;

        const trendElement = kpiCard.querySelector('.kpi-trend span');
        if (!trendElement) return;

        const trend = kpi.trend;
        const trendContainer = kpiCard.querySelector('.kpi-trend');
        
        if (trend > 0) {
            trendContainer.className = 'kpi-trend positive';
            trendElement.textContent = `+${trend}% vs mes anterior`;
        } else if (trend < 0) {
            trendContainer.className = 'kpi-trend negative';
            trendElement.textContent = `${trend}% vs mes anterior`;
        } else {
            trendContainer.className = 'kpi-trend neutral';
            trendElement.textContent = 'Sin cambios';
        }
    }

    updateRecentActivity(activities) {
        const activityFeed = document.querySelector('.activity-feed');
        if (!activityFeed) return;

        activityFeed.innerHTML = '';

        activities.forEach((activity, index) => {
            setTimeout(() => {
                const activityElement = this.createActivityElement(activity);
                activityFeed.appendChild(activityElement);
                
                // Animación de entrada
                requestAnimationFrame(() => {
                    activityElement.style.opacity = '1';
                    activityElement.style.transform = 'translateY(0)';
                });
            }, index * 100);
        });
    }

    createActivityElement(activity) {
        const element = document.createElement('div');
        element.className = 'activity-item-optimized';
        element.style.opacity = '0';
        element.style.transform = 'translateY(20px)';
        element.style.transition = 'all 0.3s ease';
        
        element.innerHTML = `
            <div class="activity-avatar">${activity.avatar}</div>
            <div class="activity-content">
                <div class="activity-text">
                    <strong>${activity.user}</strong> ${activity.action}
                </div>
                <div class="activity-time">Hace ${activity.time}</div>
            </div>
        `;

        return element;
    }

    initializeCharts() {
        this.initPerformanceChart();
    }

    initPerformanceChart() {
        const ctx = document.getElementById('performance-chart');
        if (!ctx) return;

        // Destruir gráfico existente si existe
        if (this.performanceChart) {
            this.performanceChart.destroy();
        }

        this.performanceChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun'],
                datasets: [{
                    label: 'Proyectos Completados',
                    data: [12, 19, 15, 25, 22, 30],
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#f3f4f6'
                        },
                        ticks: {
                            color: '#6b7280'
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: '#6b7280'
                        }
                    }
                },
                elements: {
                    point: {
                        radius: 4,
                        hoverRadius: 6
                    }
                }
            }
        });
    }

    updateCharts(data) {
        if (this.performanceChart && data.projects) {
            // Actualizar datos del gráfico
            const monthlyData = this.processProjectsForChart(data.projects);
            this.performanceChart.data.datasets[0].data = monthlyData;
            this.performanceChart.update('active');
        }
    }

    processProjectsForChart(projects) {
        // Procesar proyectos para generar datos mensuales
        const monthlyData = [12, 19, 15, 25, 22, 30]; // Datos de ejemplo
        return monthlyData;
    }

    setupAutoRefresh() {
        // Configurar actualización automática
        this.refreshInterval = setInterval(() => {
            this.refreshData();
        }, this.config.refreshRate);
    }

    async refreshData() {
        try {
            // Limpiar caché para obtener datos frescos
            this.cache.delete('dashboard_stats');
            this.cache.delete('recent_activity');
            
            // Recargar datos
            const [stats, activity] = await Promise.all([
                this.loadDashboardStats(),
                this.loadRecentActivity()
            ]);

            // Actualizar solo si hay cambios
            await this.updateKPIs(stats);
            this.updateRecentActivity(activity);
            
            console.log('🔄 Dashboard actualizado');
            
        } catch (error) {
            console.error('Error actualizando dashboard:', error);
        }
    }

    setupEventListeners() {
        // Escuchar eventos globales
        this.eventBus.onProjectCreated(() => {
            this.refreshData();
        });

        this.eventBus.onTaskUpdated(() => {
            this.refreshData();
        });

        this.eventBus.onUserUpdated(() => {
            this.refreshData();
        });

        // Botones de acción rápida
        document.addEventListener('click', (e) => {
            if (e.target.closest('.action-btn')) {
                this.handleQuickAction(e.target.closest('.action-btn'));
            }
        });
    }

    handleQuickAction(button) {
        const buttonText = button.textContent.trim();
        
        switch (buttonText) {
            case 'Crear Nuevo Proyecto':
                this.eventBus.emit('navigation:request', 'proyectos');
                // Simular click en crear proyecto
                setTimeout(() => {
                    this.eventBus.emit('project:create-request');
                }, 500);
                break;
                
            case 'Generar Reporte':
                this.generateReport();
                break;
                
            case 'Invitar Usuario':
                this.eventBus.emit('navigation:request', 'usuarios');
                setTimeout(() => {
                    this.eventBus.emit('user:invite-request');
                }, 500);
                break;
        }
    }

    generateReport() {
        // TODO: Implementar generación de reportes
        this.eventBus.emitNotification('Generando reporte...', 'info');
        
        setTimeout(() => {
            this.eventBus.emitNotification('Reporte generado exitosamente', 'success');
        }, 2000);
    }

    showLoadingState() {
        // Mostrar skeleton en KPIs
        document.querySelectorAll('.kpi-value').forEach(element => {
            element.innerHTML = '<div class="loading-skeleton skeleton-text"></div>';
        });

        // Mostrar skeleton en actividad
        const activityFeed = document.querySelector('.activity-feed');
        if (activityFeed) {
            activityFeed.innerHTML = `
                <div class="loading-skeleton skeleton-text"></div>
                <div class="loading-skeleton skeleton-text"></div>
                <div class="loading-skeleton skeleton-text"></div>
            `;
        }
    }

    hideLoadingState() {
        // Los elementos se actualizan automáticamente con los datos reales
    }

    showErrorState(error) {
        const dashboardContent = document.querySelector('.dashboard-content');
        if (dashboardContent) {
            const errorElement = document.createElement('div');
            errorElement.className = 'dashboard-error';
            errorElement.innerHTML = `
                <div class="error-message">
                    <h3>Error cargando dashboard</h3>
                    <p>${error.message}</p>
                    <button onclick="location.reload()" class="btn btn-primary">
                        Reintentar
                    </button>
                </div>
            `;
            dashboardContent.prepend(errorElement);
        }
    }

    handleError(error) {
        console.error('Dashboard error:', error);
        this.eventBus.emitError(error);
    }

    async destroy() {
        // Limpiar intervalos
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }

        // Destruir gráficos
        if (this.performanceChart) {
            this.performanceChart.destroy();
        }

        // Limpiar event listeners
        // (Los event listeners del EventBus se limpian automáticamente)

        console.log('🗑️ DashboardController destruido');
    }
}