// frontend/js/models/BaseModel.js - Base model with common functionality
class BaseModel {
  constructor(apiEndpoint) {
    this.apiEndpoint = apiEndpoint;
    this.baseURL = CONFIG.API_URL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const token = localStorage.getItem('token');
    
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` })
      }
    };

    try {
      const response = await fetch(url, { ...defaultOptions, ...options });
      
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          window.location.href = 'login.html';
          return;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`API Error (${endpoint}):`, error);
      throw error;
    }
  }

  async getAll() {
    return this.request(`/api/${this.apiEndpoint}`);
  }

  async getById(id) {
    return this.request(`/api/${this.apiEndpoint}/${id}`);
  }

  async create(data) {
    return this.request(`/api/${this.apiEndpoint}`, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async update(id, data) {
    return this.request(`/api/${this.apiEndpoint}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  async delete(id) {
    return this.request(`/api/${this.apiEndpoint}/${id}`, {
      method: 'DELETE'
    });
  }
}

// Unified models
class ProjectModel extends BaseModel {
  constructor() {
    super('projects');
  }

  async addTask(projectId, taskData) {
    return this.request(`/api/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(taskData)
    });
  }

  async updateTask(projectId, taskId, taskData) {
    return this.request(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(taskData)
    });
  }

  async deleteTask(projectId, taskId) {
    return this.request(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: 'DELETE'
    });
  }
}

class ServiceModel extends BaseModel {
  constructor() {
    super('services');
  }

  async createConsultancy(data) {
    return this.request('/api/services/consultancy', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async createAdvising(data) {
    return this.request('/api/services/advising', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async updateStatus(id, status) {
    return this.request(`/api/services/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }
}

class UserModel extends BaseModel {
  constructor() {
    super('users');
  }

  async getProfile() {
    return this.request('/api/users/profile');
  }

  async register(userData) {
    return this.request('/api/users', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }
}

class DashboardModel extends BaseModel {
  constructor() {
    super('dashboard');
  }

  async getStats() {
    return this.request('/api/dashboard');
  }
}