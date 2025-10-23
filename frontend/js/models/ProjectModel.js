// frontend/js/models/ProjectModel.js
class ProjectModel {
  constructor() {
    this.api = window.apiModel || window.secureApi;
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutos
  }

  async getAll(options = {}) {
    try {
      const cacheKey = 'projects_all';
      const cached = this.getFromCache(cacheKey);
      
      if (cached && !options.forceRefresh) {
        return cached;
      }
      
      const projects = await this.api.get('/api/projects');
      
      if (projects && Array.isArray(projects)) {
        this.setCache(cacheKey, projects);
        this.saveToLocal(projects);
        return projects;
      }
      
      throw new Error('Respuesta inválida del servidor');
    } catch (error) {
      console.warn('Error obteniendo proyectos de API, usando cache local:', error.message);
      return this.getFromLocal();
    }
  }

  async getById(id) {
    try {
      if (!id || (typeof id !== 'string' && typeof id !== 'number')) {
        throw new Error('ID de proyecto inválido');
      }
      
      const cacheKey = `project_${id}`;
      const cached = this.getFromCache(cacheKey);
      
      if (cached) {
        return cached;
      }
      
      const project = await this.api.get(`/api/projects/${id}`);
      
      if (project) {
        this.setCache(cacheKey, project);
        return project;
      }
      
      throw new Error('Proyecto no encontrado');
    } catch (error) {
      console.error('Error obteniendo proyecto:', error.message);
      
      // Buscar en cache local
      const localProjects = this.getFromLocal();
      const project = localProjects.find(p => p.id == id);
      
      if (project) {
        return project;
      }
      
      throw error;
    }
  }

  async create(projectData) {
    try {
      // Validar datos requeridos
      if (!projectData || typeof projectData !== 'object') {
        throw new Error('Datos de proyecto inválidos');
      }
      
      const { nombre, descripcion } = projectData;
      
      if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 3) {
        throw new Error('Nombre del proyecto es requerido (mínimo 3 caracteres)');
      }
      
      if (descripcion && typeof descripcion !== 'string') {
        throw new Error('Descripción debe ser texto');
      }
      
      // Sanitizar datos
      const sanitizedData = {
        ...projectData,
        nombre: nombre.trim(),
        descripcion: descripcion ? descripcion.trim() : '',
        fechaCreacion: new Date().toISOString()
      };
      
      const result = await this.api.post('/api/projects', sanitizedData);
      
      // Limpiar cache
      this.clearCache('projects_all');
      
      return result;
    } catch (error) {
      console.error('Error creando proyecto:', error.message);
      throw error;
    }
  }

  async update(id, projectData) {
    return await this.api.put(`/api/projects/${id}`, projectData);
  }

  async delete(id) {
    return await this.api.delete(`/api/projects/${id}`);
  }

  async getTasks(projectId) {
    return await this.api.get(`/api/projects/${projectId}/tasks`);
  }

  async createTask(projectId, taskData) {
    return await this.api.post(`/api/projects/${projectId}/tasks`, taskData);
  }

  async updateTask(projectId, taskId, taskData) {
    return await this.api.put(`/api/projects/${projectId}/tasks/${taskId}`, taskData);
  }

  async deleteTask(projectId, taskId) {
    return await this.api.delete(`/api/projects/${projectId}/tasks/${taskId}`);
  }

  async getDocuments(projectId, query = '') {
    const endpoint = query ? `/api/projects/${projectId}/documents?q=${encodeURIComponent(query)}` : `/api/projects/${projectId}/documents`;
    return await this.api.get(endpoint);
  }

  async uploadDocument(projectId, formData) {
    return await this.api.uploadFile(`/api/projects/${projectId}/documents`, formData);
  }

  async deleteDocument(projectId, docId) {
    return await this.api.delete(`/api/projects/${projectId}/documents/${docId}`);
  }

  // Cache methods
  setCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }
  
  getFromCache(key) {
    const cached = this.cache.get(key);
    if (cached && (Date.now() - cached.timestamp) < this.cacheTimeout) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }
  
  clearCache(pattern = null) {
    if (pattern) {
      for (const key of this.cache.keys()) {
        if (key.includes(pattern)) {
          this.cache.delete(key);
        }
      }
    } else {
      this.cache.clear();
    }
  }

  // Local storage methods for offline functionality
  saveToLocal(projects) {
    try {
      if (Array.isArray(projects)) {
        localStorage.setItem('projects', JSON.stringify(projects));
      }
    } catch (error) {
      console.warn('Error guardando proyectos localmente:', error.message);
    }
  }

  getFromLocal() {
    try {
      const stored = localStorage.getItem('projects');
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.warn('Error cargando proyectos locales:', error.message);
      return [];
    }
  }

  calculateMetrics(project) {
    const total = project.tasks ? project.tasks.length : 0;
    const completed = project.tasks ? project.tasks.filter(t => t.status === 'completada').length : 0;
    const pending = total - completed;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);
    
    return { total, completed, pending, percentage };
  }
}

// Export singleton instance
const projectModel = new ProjectModel();
window.projectModel = projectModel;