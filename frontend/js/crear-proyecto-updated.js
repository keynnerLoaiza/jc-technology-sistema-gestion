// Configuración y estado global
const API_BASE = window.location.origin.includes('localhost') ? 'http://localhost:3001' : '';
let companies = [];
let users = [];

// Inicialización al cargar la página
document.addEventListener('DOMContentLoaded', async function() {
    await initializeForm();
    setupEventListeners();
});

// Inicializar formulario con datos de la base de datos
async function initializeForm() {
    try {
        showLoading('Cargando datos...');
        
        // Cargar datos en paralelo
        await Promise.all([
            loadCompanies(),
            loadUsers()
        ]);
        
        hideLoading();
        console.log('✅ Formulario inicializado correctamente');
    } catch (error) {
        console.error('❌ Error inicializando formulario:', error);
        showError('Error cargando datos iniciales');
        hideLoading();
    }
}

// Cargar empresas desde la base de datos
async function loadCompanies() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/companies`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const result = await response.json();
            companies = result.data || result;
            populateCompanySelect();
            console.log(`📋 Cargadas ${companies.length} empresas`);
        } else {
            throw new Error('Error cargando empresas');
        }
    } catch (error) {
        console.error('Error loading companies:', error);
        // Fallback a datos mock si falla
        companies = [
            { idcompany: 1, companyName: 'Empresa Demo 1' },
            { idcompany: 2, companyName: 'Empresa Demo 2' }
        ];
        populateCompanySelect();
    }
}

// Cargar usuarios desde la base de datos
async function loadUsers() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/users`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const result = await response.json();
            users = result.data || result;
            populateUserSelects();
            console.log(`👥 Cargados ${users.length} usuarios`);
        } else {
            throw new Error('Error cargando usuarios');
        }
    } catch (error) {
        console.error('Error loading users:', error);
        // Fallback a datos mock si falla
        users = [
            { idsysuser: 1, userName: 'Admin Usuario' },
            { idsysuser: 2, userName: 'Usuario Demo' }
        ];
        populateUserSelects();
    }
}

// Poblar select de empresas
function populateCompanySelect() {
    const select = document.getElementById('cliente');
    if (!select) return;
    
    select.innerHTML = '<option value="">Seleccionar cliente...</option>';
    
    companies.forEach(company => {
        const option = document.createElement('option');
        option.value = company.idcompany;
        option.textContent = company.companyName;
        select.appendChild(option);
    });
}

// Poblar selects de usuarios
function populateUserSelects() {
    const leaderSelect = document.getElementById('lider');
    const teamSelect = document.getElementById('equipo');
    
    if (leaderSelect) {
        leaderSelect.innerHTML = '<option value="">Seleccionar líder...</option>';
        users.forEach(user => {
            const option = document.createElement('option');
            option.value = user.idsysuser;
            option.textContent = user.userName;
            leaderSelect.appendChild(option);
        });
    }
    
    if (teamSelect) {
        teamSelect.innerHTML = '';
        users.forEach(user => {
            const option = document.createElement('option');
            option.value = user.idsysuser;
            option.textContent = user.userName;
            teamSelect.appendChild(option);
        });
    }
}

// Configurar event listeners
function setupEventListeners() {
    const form = document.getElementById('projectForm');
    if (form) {
        form.addEventListener('submit', handleFormSubmit);
    }
    
    // Botón de cancelar
    const cancelBtn = document.querySelector('.btn-secondary');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            window.location.href = 'dashboard.html';
        });
    }
    
    // Validación en tiempo real
    setupRealTimeValidation();
}

// Validación en tiempo real
function setupRealTimeValidation() {
    const requiredFields = ['nombre', 'descripcion', 'cliente', 'lider', 'fechaInicio'];
    
    requiredFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('blur', () => validateField(field));
            field.addEventListener('input', () => clearFieldError(field));
        }
    });
    
    // Validación de fechas
    const startDate = document.getElementById('fechaInicio');
    const endDate = document.getElementById('fechaFin');
    
    if (startDate && endDate) {
        startDate.addEventListener('change', () => validateDates());
        endDate.addEventListener('change', () => validateDates());
    }
}

// Validar campo individual
function validateField(field) {
    const value = field.value.trim();
    const fieldName = field.getAttribute('data-name') || field.id;
    
    clearFieldError(field);
    
    if (field.hasAttribute('required') && !value) {
        showFieldError(field, `${fieldName} es requerido`);
        return false;
    }
    
    // Validaciones específicas
    switch (field.id) {
        case 'nombre':
            if (value.length < 3) {
                showFieldError(field, 'El nombre debe tener al menos 3 caracteres');
                return false;
            }
            break;
        case 'descripcion':
            if (value.length < 10) {
                showFieldError(field, 'La descripción debe tener al menos 10 caracteres');
                return false;
            }
            break;
        case 'presupuesto':
            if (value && (isNaN(value) || parseFloat(value) <= 0)) {
                showFieldError(field, 'El presupuesto debe ser un número positivo');
                return false;
            }
            break;
    }
    
    return true;
}

// Validar fechas
function validateDates() {
    const startDate = document.getElementById('fechaInicio');
    const endDate = document.getElementById('fechaFin');
    
    if (!startDate || !endDate) return true;
    
    const start = new Date(startDate.value);
    const end = new Date(endDate.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    clearFieldError(startDate);
    clearFieldError(endDate);
    
    // Fecha de inicio no puede ser en el pasado
    if (start < today) {
        showFieldError(startDate, 'La fecha de inicio no puede ser anterior a hoy');
        return false;
    }
    
    // Fecha de fin debe ser posterior a fecha de inicio
    if (endDate.value && end <= start) {
        showFieldError(endDate, 'La fecha de fin debe ser posterior a la fecha de inicio');
        return false;
    }
    
    return true;
}

// Manejar envío del formulario
async function handleFormSubmit(event) {
    event.preventDefault();
    
    if (!validateForm()) {
        showError('Por favor corrige los errores en el formulario');
        return;
    }
    
    const formData = new FormData(event.target);
    const submitBtn = event.target.querySelector('button[type="submit"]');
    
    try {
        // Deshabilitar botón y mostrar loading
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creando...';
        
        await createProject(formData);
        
    } catch (error) {
        console.error('Error en envío:', error);
        showError('Error creando proyecto: ' + error.message);
    } finally {
        // Restaurar botón
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-plus"></i> Crear Proyecto';
    }
}

// Crear proyecto en la base de datos
async function createProject(formData) {
    const token = localStorage.getItem('token');
    
    // Preparar datos del proyecto
    const projectData = {
        name: formData.get('nombre'),
        description: formData.get('descripcion'),
        companyId: parseInt(formData.get('cliente')),
        leaderId: parseInt(formData.get('lider')),
        startDate: formData.get('fechaInicio'),
        endDate: formData.get('fechaFin') || null,
        budget: formData.get('presupuesto') ? parseFloat(formData.get('presupuesto')) : null,
        teamMembers: formData.getAll('equipo').map(id => parseInt(id))
    };
    
    console.log('📤 Enviando proyecto:', projectData);
    
    const response = await fetch(`${API_BASE}/api/projects`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(projectData)
    });
    
    const result = await response.json();
    
    if (response.ok && result.success) {
        showSuccess('✅ Proyecto creado exitosamente');
        
        // Actualizar localStorage con el nuevo proyecto
        updateLocalProjects(projectData, result.projectId);
        
        // Redireccionar después de un momento
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1500);
    } else {
        throw new Error(result.error || 'Error desconocido');
    }
}

// Actualizar proyectos en localStorage
function updateLocalProjects(projectData, projectId) {
    try {
        let projects = JSON.parse(localStorage.getItem('projects') || '[]');
        
        const newProject = {
            idproject: projectId,
            projectName: projectData.name,
            description: projectData.description,
            startDate: projectData.startDate,
            endDate: projectData.endDate,
            companyName: companies.find(c => c.idcompany === projectData.companyId)?.companyName || 'Cliente',
            leaderName: users.find(u => u.idsysuser === projectData.leaderId)?.userName || 'Líder',
            status: 'active',
            createdAt: new Date().toISOString()
        };
        
        projects.unshift(newProject);
        localStorage.setItem('projects', JSON.stringify(projects));
        
        console.log('💾 Proyecto guardado en localStorage');
    } catch (error) {
        console.error('Error updating localStorage:', error);
    }
}

// Validar formulario completo
function validateForm() {
    const requiredFields = ['nombre', 'descripcion', 'cliente', 'lider', 'fechaInicio'];
    let isValid = true;
    
    // Limpiar errores previos
    document.querySelectorAll('.field-error').forEach(error => error.remove());
    
    // Validar campos requeridos
    requiredFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field && !validateField(field)) {
            isValid = false;
        }
    });
    
    // Validar fechas
    if (!validateDates()) {
        isValid = false;
    }
    
    return isValid;
}

// Utilidades de UI
function showFieldError(field, message) {
    clearFieldError(field);
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error text-danger small mt-1';
    errorDiv.textContent = message;
    
    field.parentNode.appendChild(errorDiv);
    field.classList.add('is-invalid');
}

function clearFieldError(field) {
    const existingError = field.parentNode.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }
    field.classList.remove('is-invalid');
}

function showLoading(message = 'Cargando...') {
    const loadingDiv = document.createElement('div');
    loadingDiv.id = 'loading-overlay';
    loadingDiv.className = 'loading-overlay';
    loadingDiv.innerHTML = `
        <div class="loading-content">
            <div class="spinner-border text-primary" role="status"></div>
            <p class="mt-2">${message}</p>
        </div>
    `;
    document.body.appendChild(loadingDiv);
}

function hideLoading() {
    const loading = document.getElementById('loading-overlay');
    if (loading) {
        loading.remove();
    }
}

function showSuccess(message) {
    showNotification(message, 'success');
}

function showError(message) {
    showNotification(message, 'error');
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `alert alert-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'info'} alert-dismissible fade show position-fixed`;
    notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove después de 5 segundos
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// CSS adicional para loading y errores
const additionalStyles = `
<style>
.loading-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 9999;
}

.loading-content {
    background: white;
    padding: 2rem;
    border-radius: 8px;
    text-align: center;
}

.field-error {
    font-size: 0.875rem;
    color: #dc3545;
}

.is-invalid {
    border-color: #dc3545;
}
</style>
`;

document.head.insertAdjacentHTML('beforeend', additionalStyles);