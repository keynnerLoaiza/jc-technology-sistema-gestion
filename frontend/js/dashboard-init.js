// dashboard-init.js - Inicialización del dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard inicializando...');
    
    // Verificar autenticación
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
        console.log('No hay sesión activa, redirigiendo al login...');
        window.location.href = 'login-working.html';
        return;
    }
    
    // Mostrar información del usuario
    try {
        const userData = JSON.parse(user);
        const userNameElement = document.getElementById('user-name');
        const userRoleElement = document.getElementById('user-role');
        const userAvatarElement = document.getElementById('user-avatar');
        
        if (userNameElement) userNameElement.textContent = userData.nombre || userData.username;
        if (userRoleElement) userRoleElement.textContent = userData.rol || 'Usuario';
        if (userAvatarElement) userAvatarElement.textContent = (userData.nombre || userData.username).charAt(0).toUpperCase();
    } catch (error) {
        console.error('Error parseando datos de usuario:', error);
    }
    
    // Inicializar navegación
    initNavigation();
    
    // Cargar proyectos si estamos en esa sección
    if (window.location.hash === '#proyectos' || !window.location.hash) {
        loadProjectsSection();
    }
    
    // Configurar logout
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = 'login-working.html';
        });
    }
});

// Inicializar navegación
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link-optimized');
    const sections = document.querySelectorAll('.content-section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetSection = this.getAttribute('data-section');
            
            // Actualizar enlaces activos
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            
            // Mostrar sección correspondiente
            sections.forEach(section => {
                section.classList.remove('active');
                if (section.id === targetSection) {
                    section.classList.add('active');
                }
            });
            
            // Actualizar breadcrumb
            const currentPageElement = document.getElementById('current-page');
            if (currentPageElement) {
                currentPageElement.textContent = this.querySelector('span').textContent;
            }
            
            // Cargar datos específicos de la sección
            if (targetSection === 'proyectos') {
                loadProjectsSection();
            }
            
            // Actualizar hash de la URL
            window.location.hash = '#' + targetSection;
        });
    });
}

// Cargar sección de proyectos
function loadProjectsSection() {
    console.log('Cargando sección de proyectos...');
    
    // Verificar si ProjectManager está disponible
    if (typeof projectManager !== 'undefined') {
        projectManager.loadProjects();
    } else {
        console.log('ProjectManager no disponible, cargando proyectos manualmente...');
        loadProjectsManually();
    }
}

// Cargar proyectos manualmente como fallback
function loadProjectsManually() {
    const container = document.getElementById('projects-container');
    if (!container) {
        console.error('Contenedor de proyectos no encontrado');
        return;
    }
    
    // Obtener proyectos del localStorage
    const localProjects = JSON.parse(localStorage.getItem('projects') || '[]');
    
    // Proyectos de ejemplo
    const mockProjects = [
        {
            id: 1,
            nombre: 'Sistema de Gestión Empresarial',
            descripcion: 'Desarrollo de sistema completo para gestión de recursos empresariales',
            estado: 'En Progreso',
            cliente: 'Empresa ABC S.A.S',
            lider: 'Juan Pérez',
            fecha_inicio: '2024-01-15',
            fecha_fin: '2024-06-15'
        }
    ];
    
    // Combinar proyectos
    const allProjects = [...mockProjects, ...localProjects.map(p => ({
        ...p,
        estado: p.estado || 'Planificación',
        cliente: getClienteName(p.cliente_id) || 'Cliente no definido',
        lider: getLeaderName(p.lider_id) || 'Líder no definido'
    }))];
    
    console.log('Proyectos a mostrar:', allProjects);
    
    // Renderizar proyectos
    container.innerHTML = '';
    
    if (allProjects.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #666;">
                <h3>No hay proyectos</h3>
                <p>Crea tu primer proyecto haciendo clic en "Nuevo Proyecto"</p>
            </div>
        `;
        return;
    }
    
    allProjects.forEach(project => {
        const projectCard = createProjectCard(project);
        container.appendChild(projectCard);
    });
}

// Crear tarjeta de proyecto
function createProjectCard(project) {
    const card = document.createElement('div');
    card.className = 'project-card';
    card.innerHTML = `
        <div class="project-header">
            <h3>${project.nombre}</h3>
            <span class="project-status ${getStatusClass(project.estado)}">${project.estado}</span>
        </div>
        <p class="project-description">${project.descripcion || 'Sin descripción'}</p>
        <div class="project-details">
            <div><strong>Cliente:</strong> ${project.cliente}</div>
            <div><strong>Líder:</strong> ${project.lider}</div>
            <div><strong>Inicio:</strong> ${formatDate(project.fecha_inicio)}</div>
            <div><strong>Fin:</strong> ${formatDate(project.fecha_fin)}</div>
        </div>
        <div class="project-actions">
            <button class="btn btn-sm btn-primary" onclick="viewProject(${project.id})">Ver</button>
            <button class="btn btn-sm btn-secondary" onclick="editProject(${project.id})">Editar</button>
            <button class="btn btn-sm btn-danger" onclick="deleteProject(${project.id})">Eliminar</button>
        </div>
    `;
    return card;
}

// Funciones auxiliares
function getStatusClass(estado) {
    const statusMap = {
        'Completado': 'completed',
        'En Progreso': 'in-progress', 
        'Planificación': 'planning'
    };
    return statusMap[estado] || 'default';
}

function formatDate(dateString) {
    if (!dateString) return 'No definida';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES');
}

function getClienteName(clienteId) {
    const clientes = {
        1: 'Empresa ABC S.A.S',
        2: 'Corporación XYZ',
        3: 'Startup Innovadora',
        4: 'Gobierno Municipal',
        5: 'Universidad Nacional'
    };
    return clientes[clienteId];
}

function getLeaderName(liderId) {
    const lideres = {
        1: 'Juan Pérez',
        2: 'María García', 
        3: 'Carlos López',
        4: 'Ana Martínez',
        5: 'Pedro Rodríguez'
    };
    return lideres[liderId];
}

// Funciones globales para los botones
function viewProject(id) {
    alert(`Ver proyecto ${id} - Funcionalidad en desarrollo`);
}

function editProject(id) {
    alert(`Editar proyecto ${id} - Funcionalidad en desarrollo`);
}

function deleteProject(id) {
    if (!confirm('¿Estás seguro de que quieres eliminar este proyecto?')) {
        return;
    }
    
    const projects = JSON.parse(localStorage.getItem('projects') || '[]');
    const updatedProjects = projects.filter(p => p.id != id);
    localStorage.setItem('projects', JSON.stringify(updatedProjects));
    
    alert('Proyecto eliminado');
    loadProjectsSection(); // Recargar
}