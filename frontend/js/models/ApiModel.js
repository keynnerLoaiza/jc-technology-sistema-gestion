// frontend/js/models/ApiModel.js
class ApiModel {
  constructor() {
    this.baseURL = CONFIG.API_URL;
    this.token = localStorage.getItem('token');
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    if (this.token && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, config);
      
      if (response.status === 401) {
        this.handleUnauthorized(response);
        throw new Error('Unauthorized');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.msg || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error (${endpoint}):`, error);
      throw error;
    }
  }

  async handleUnauthorized(response) {
    try {
      const body = await response.json();
      if (body && body.code) {
        if (body.code === 'SESSION_KILLED_DUPLICATE') {
          alert('Tu sesión fue cerrada porque se inició sesión en otro dispositivo.');
        } else if (body.code === 'SESSION_KILLED_PASSWORD_CHANGE') {
          alert('Tu sesión fue cerrada porque se cambió la contraseña.');
        } else if (body.code === 'SESSION_CLOSED') {
          alert(body.msg || 'La sesión fue cerrada.');
        }
      }
    } catch (e) {
      // Ignore parse errors
    }
    
    localStorage.removeItem('token');
    window.location.href = 'login.html';
  }

  async get(endpoint, headers = {}) {
    return this.request(endpoint, { method: 'GET', headers });
  }

  async post(endpoint, data, headers = {}) {
    return this.request(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(data)
    });
  }

  async put(endpoint, data, headers = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      headers,
      body: JSON.stringify(data)
    });
  }

  async delete(endpoint, headers = {}) {
    return this.request(endpoint, { method: 'DELETE', headers });
  }

  async uploadFile(endpoint, formData, headers = {}) {
    const config = {
      method: 'POST',
      headers: {
        ...headers
      },
      body: formData
    };

    // Don't set Content-Type for FormData, let browser set it
    delete config.headers['Content-Type'];

    if (this.token) {
      config.headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, config);
    
    if (response.status === 401) {
      this.handleUnauthorized(response);
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || errorData.msg || `HTTP ${response.status}`);
    }

    return await response.json();
  }
}

// Export singleton instance
const apiModel = new ApiModel();
window.apiModel = apiModel;