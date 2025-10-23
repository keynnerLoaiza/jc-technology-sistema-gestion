// js/projects.js - Gestión de proyectos
class ProjectManager {
    constructor() {
        this.apiUrl = 'http://localhost:3001/api';
        this.token = localStorage.getItem('token');
    }

    // Obtener headers con autenticación
    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.token}`
        };
    }

    // Cargar todos los proyectos
    async loadProjects() {
        console.log('Cargando proyectos...');
        
        try {
            const response = await fetch(`${this.apiUrl}/projects`, {
                headers: this.getHeaders()
            });

            if (response.ok) {
                const projects = await response.json();
                console.log('Proyectos desde API:', projects);
                this.renderProjects(Array.isArray(projects) ? projects : projects.data || []);
                return projects;
            } else {
                console.warn('API response not OK:', response.status);
                throw new Error(`Error ${response.status}: ${response.statusText}`);
            }
        } catch (error) {
            console.error('Error cargando proyectos desde API:', error);
            console.log('Cargando proyectos desde datos locales...');
            this.loadMockProjects();
        }
    }

    // Cargar proyectos mock como fallback
    loadMockProjects() {
        // Obtener proyectos guardados localmente
        const localProjects = JSON.parse(localStorage.getItem('projects') || '[]');
        
        const mockProjects = [
            {
                id: 1,
                nombre: 'Sistema de Gestión Empresarial',
                descripcion: 'Desarrollo de sistema completo para gestión de recursos empresariales',
                estado: 'En Progreso',
                cliente: 'Empresa ABC S.A.S',
                lider: 'Juan Pérez',
                fecha_inicio: '2024-01-15',
                fecha_fin: '2024-06-15',
                progreso: 65
            },
            {
                id: 2,
                nombre: 'App Móvil E-commerce',
                descripcion: 'Aplicación móvil para comercio electrónico con integración de pagos',
                estado: 'Completado',
                cliente: 'Startup Innovadora',
                lider: 'María García',
                fecha_inicio: '2023-10-01',
                fecha_fin: '2024-01-31',
                progreso: 100
            },
            {
                id: 3,
                nombre: 'Dashboard Analytics',
                descripcion: 'Dashboard de análisis de datos en tiempo real con visualizaciones interactivas',
                estado: 'Planificación',
                cliente: 'Corporación XYZ',
                lider: 'Carlos López',
                fecha_inicio: '2024-03-01',
                fecha_fin: '2024-08-01',
                progreso: 15
            }
        ];

        // Combinar proyectos mock con proyectos locales
        const allProjects = [...mockProjects, ...localProjects.map(p => ({
            ...p,
            estado: p.estado || 'Planificación',
            cliente: this.getClienteName(p.cliente_id) || p.cliente || 'Cliente no definido',
            lider: this.getLeaderName(p.lider_id) || p.lider || 'Líder no definido',
            progreso: Math.floor(Math.random() * 100) // Progreso aleatorio para demo
        }))];

        console.log('Proyectos cargados:', allProjects);
        this.renderProjects(allProjects);
    }

    // Renderizar proyectos en el DOM
    renderProjects(projects) {
        const container = document.getElementById('projects-container');
        if (!container) return;

        container.innerHTML = '';

        projects.forEach(project => {
            const projectCard = this.createProjectCard(project);
            container.appendChild(projectCard);
        });
    }

    // Crear tarjeta de proyecto
    createProjectCard(project) {
        const card = document.createElement('div');
        card.className = 'project-card';
        card.innerHTML = `
            <div class="project-header">
                <h3>${project.nombre}</h3>
                <span class="project-status ${this.getStatusClass(project.estado)}">${project.estado}</span>
            </div>
            <p class="project-description">${project.descripcion || 'Sin descripción'}</p>
            <div class="project-details">
                <div class="project-client">
                    <strong>Cliente:</strong> ${project.cliente || 'No asignado'}
                </div>
                <div class="project-leader">
                    <strong>Líder:</strong> ${project.lider || 'No asignado'}
                </div>
                <div class="project-dates">
                    <strong>Inicio:</strong> ${this.formatDate(project.fecha_inicio)} | 
                    <strong>Fin:</strong> ${this.formatDate(project.fecha_fin)}
                </div>
            </div>
            ${project.progreso !== undefined ? `
                <div class="project-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${project.progreso}%"></div>
                    </div>
                    <span class="progress-text">${project.progreso}%</span>
                </div>
            ` : ''}
            <div class="project-actions">
                <button class="btn btn-sm btn-primary" onclick="projectManager.viewProject(${project.id})">Ver</button>
                <button class="btn btn-sm btn-secondary" onclick="projectManager.editProject(${project.id})">Editar</button>
                <button class="btn btn-sm btn-danger" onclick="projectManager.deleteProject(${project.id})">Eliminar</button>
            </div>
        `;

        return card;
    }

    // Obtener clase CSS para el estado
    getStatusClass(estado) {
        const statusMap = {
            'Completado': 'completed',
            'En Progreso': 'in-progress',
            'Planificación': 'planning',
            'Pausado': 'paused',
            'Cancelado': 'cancelled'
        };
        return statusMap[estado] || 'default';
    }

    // Formatear fecha
    formatDate(dateString) {
        if (!dateString) return 'No definida';
        const date = new Date(dateString);
        return date.toLocaleDateString('es-ES');
    }

    // Ver proyecto
    viewProject(id) {
        // Implementar vista detallada del proyecto
        alert(`Ver proyecto ${id} - Funcionalidad en desarrollo`);
    }

    // Editar proyecto
    editProject(id) {
        // Implementar edición del proyecto
        alert(`Editar proyecto ${id} - Funcionalidad en desarrollo`);
    }

    // Obtener nombre del cliente por ID
    getClienteName(clienteId) {
        const clientes = {
            1: 'Empresa ABC S.A.S',
            2: 'Corporación XYZ', 
            3: 'Startup Innovadora',
            4: 'Gobierno Municipal',
            5: 'Universidad Nacional'
        };
        return clientes[clienteId];
    }

    // Obtener nombre del líder por ID
    getLeaderName(liderId) {
        const lideres = {
            1: 'Juan Pérez',
            2: 'María García',
            3: 'Carlos López',
            4: 'Ana Martínez',
            5: 'Pedro Rodríguez'
        };
        return lideres[liderId];
    }

    // Eliminar proyecto
    async deleteProject(id) {
        if (!confirm('¿Estás seguro de que quieres eliminar este proyecto?')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiUrl}/projects/${id}`, {
                method: 'DELETE',
                headers: this.getHeaders()
            });

            if (response.ok) {
                alert('Proyecto eliminado exitosamente');
                this.loadProjects(); // Recargar lista
            } else {
                throw new Error('Error al eliminar proyecto');
            }
        } catch (error) {
            console.error('Error eliminando proyecto:', error);
            
            // Eliminar de localStorage como fallback
            const projects = JSON.parse(localStorage.getItem('projects') || '[]');
            const updatedProjects = projects.filter(p => p.id != id);
            localStorage.setItem('projects', JSON.stringify(updatedProjects));
            
            alert('Proyecto eliminado localmente');
            this.loadProjects(); // Recargar lista
        }
    }

    // Crear nuevo proyecto
    createProject() {
        window.open('crear-proyecto.html', '_blank');
    }
}

// Instancia global
const projectManager = new ProjectManager();

// Inicializar cuando se carga la página
document.addEventListener('DOMContentLoaded', function() {
    // Cargar proyectos si estamos en la sección de proyectos
    if (window.location.hash === '#proyectos' || document.getElementById('projects-container')) {
        projectManager.loadProjects();
    }
});

// Escuchar cambios de hash para cargar proyectos cuando se navega a la sección
window.addEventListener('hashchange', function() {
    if (window.location.hash === '#proyectos') {
        projectManager.loadProjects();
    }
});