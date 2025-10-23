// API Service - Servicio unificado para comunicación con backend
class ApiService {
    constructor() {
        this.baseURL = CONFIG?.API_URL || 'http://localhost:3001';
        this.timeout = 10000;
        this.retryAttempts = 3;
        this.cache = new Map();
        this.interceptors = {
            request: [],
            response: []
        };
        
        this.setupInterceptors();
    }

    async init() {
        // Configurar headers por defecto
        this.defaultHeaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        };

        // Agregar token si existe
        const token = localStorage.getItem('token');
        if (token) {
            this.defaultHeaders['Authorization'] = `Bearer ${token}`;
        }
    }

    setupInterceptors() {
        // Request interceptor para agregar token automáticamente
        this.addRequestInterceptor((config) => {
            const token = localStorage.getItem('token');
            if (token && !config.headers?.Authorization) {
                config.headers = config.headers || {};
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        });

        // Response interceptor para manejar errores globales
        this.addResponseInterceptor(
            (response) => response,
            (error) => {
                if (error.status === 401) {
                    // Token expirado, redirigir al login
                    localStorage.removeItem('token');
                    window.location.href = 'login.html';
                }
                return Promise.reject(error);
            }
        );
    }

    addRequestInterceptor(onFulfilled, onRejected) {
        this.interceptors.request.push({ onFulfilled, onRejected });
    }

    addResponseInterceptor(onFulfilled, onRejected) {
        this.interceptors.response.push({ onFulfilled, onRejected });
    }

    async request(method, endpoint, data = null, options = {}) {
        const config = {
            method: method.toUpperCase(),
            headers: { ...this.defaultHeaders, ...options.headers },
            ...options
        };

        // Aplicar interceptors de request
        for (const interceptor of this.interceptors.request) {
            if (interceptor.onFulfilled) {
                try {
                    Object.assign(config, interceptor.onFulfilled(config));
                } catch (error) {
                    if (interceptor.onRejected) {
                        interceptor.onRejected(error);
                    }
                }
            }
        }

        // Agregar body si hay data
        if (data && ['POST', 'PUT', 'PATCH'].includes(config.method)) {
            config.body = JSON.stringify(data);
        }

        const url = `${this.baseURL}${endpoint}`;
        
        // Verificar caché para GET requests
        if (method === 'GET' && options.cache !== false) {
            const cached = this.getFromCache(url);
            if (cached) {
                return cached;
            }
        }

        try {
            const response = await this.fetchWithTimeout(url, config);
            
            // Aplicar interceptors de response
            let processedResponse = response;
            for (const interceptor of this.interceptors.response) {
                if (interceptor.onFulfilled) {
                    try {
                        processedResponse = interceptor.onFulfilled(processedResponse);
                    } catch (error) {
                        if (interceptor.onRejected) {
                            processedResponse = interceptor.onRejected(error);
                        }
                    }
                }
            }

            const result = await this.handleResponse(processedResponse);
            
            // Cachear resultado para GET requests
            if (method === 'GET' && options.cache !== false) {
                this.setCache(url, result, options.cacheTime || 300000); // 5 min default
            }
            
            return result;
            
        } catch (error) {
            // Aplicar interceptors de error
            for (const interceptor of this.interceptors.response) {
                if (interceptor.onRejected) {
                    try {
                        return interceptor.onRejected(error);
                    } catch (interceptorError) {
                        // Continue to next interceptor
                    }
                }
            }
            
            throw this.handleError(error, endpoint);
        }
    }

    async fetchWithTimeout(url, config) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        
        try {
            const response = await fetch(url, {
                ...config,
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            return response;
        } catch (error) {
            clearTimeout(timeoutId);
            throw error;
        }
    }

    async handleResponse(response) {
        if (!response.ok) {
            const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
            error.status = response.status;
            error.statusText = response.statusText;
            
            try {
                const errorData = await response.json();
                error.data = errorData;
                error.message = errorData.message || error.message;
            } catch (e) {
                // Response no es JSON válido
            }
            
            throw error;
        }

        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        }
        
        return await response.text();
    }

    handleError(error, endpoint) {
        console.error(`API Error [${endpoint}]:`, error);
        
        if (error.name === 'AbortError') {
            error.message = 'Request timeout';
        } else if (!navigator.onLine) {
            error.message = 'No internet connection';
        }
        
        return error;
    }

    // HTTP Methods
    async get(endpoint, options = {}) {
        return this.request('GET', endpoint, null, options);
    }

    async post(endpoint, data, options = {}) {
        return this.request('POST', endpoint, data, options);
    }

    async put(endpoint, data, options = {}) {
        return this.request('PUT', endpoint, data, options);
    }

    async patch(endpoint, data, options = {}) {
        return this.request('PATCH', endpoint, data, options);
    }

    async delete(endpoint, options = {}) {
        return this.request('DELETE', endpoint, null, options);
    }

    // File upload
    async upload(endpoint, formData, options = {}) {
        const config = {
            method: 'POST',
            headers: {
                'Authorization': this.defaultHeaders.Authorization
            },
            body: formData,
            ...options
        };

        // No agregar Content-Type para FormData (el browser lo hace automáticamente)
        delete config.headers['Content-Type'];

        const url = `${this.baseURL}${endpoint}`;
        
        try {
            const response = await this.fetchWithTimeout(url, config);
            return await this.handleResponse(response);
        } catch (error) {
            throw this.handleError(error, endpoint);
        }
    }

    // Cache management
    getFromCache(key) {
        const cached = this.cache.get(key);
        if (cached && Date.now() < cached.expiry) {
            return cached.data;
        }
        this.cache.delete(key);
        return null;
    }

    setCache(key, data, ttl = 300000) {
        this.cache.set(key, {
            data,
            expiry: Date.now() + ttl
        });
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

    // Retry mechanism
    async retryRequest(method, endpoint, data, options, attempt = 1) {
        try {
            return await this.request(method, endpoint, data, options);
        } catch (error) {
            if (attempt < this.retryAttempts && this.shouldRetry(error)) {
                console.log(`Retry attempt ${attempt} for ${endpoint}`);
                await this.delay(1000 * attempt); // Exponential backoff
                return this.retryRequest(method, endpoint, data, options, attempt + 1);
            }
            throw error;
        }
    }

    shouldRetry(error) {
        // Retry en errores de red o timeouts
        return error.name === 'AbortError' || 
               error.message.includes('timeout') ||
               error.message.includes('network') ||
               (error.status >= 500 && error.status < 600);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Batch requests
    async batch(requests) {
        const promises = requests.map(req => 
            this.request(req.method, req.endpoint, req.data, req.options)
                .catch(error => ({ error, request: req }))
        );
        
        return await Promise.all(promises);
    }

    // Real-time updates (WebSocket simulation with polling)
    startPolling(endpoint, callback, interval = 30000) {
        const poll = async () => {
            try {
                const data = await this.get(endpoint, { cache: false });
                callback(data);
            } catch (error) {
                console.error('Polling error:', error);
            }
        };

        poll(); // Initial call
        const intervalId = setInterval(poll, interval);
        
        return () => clearInterval(intervalId); // Return cleanup function
    }

    // Health check
    async healthCheck() {
        try {
            await this.get('/health', { timeout: 5000 });
            return true;
        } catch (error) {
            return false;
        }
    }

    // API específicas del dominio
    
    // Proyectos
    async getProjects(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        return this.get(`/api/projects${params ? '?' + params : ''}`);
    }

    async createProject(projectData) {
        return this.post('/api/projects', projectData);
    }

    async updateProject(id, projectData) {
        return this.put(`/api/projects/${id}`, projectData);
    }

    async deleteProject(id) {
        return this.delete(`/api/projects/${id}`);
    }

    // Tareas
    async getTasks(projectId = null, filters = {}) {
        const params = new URLSearchParams(filters).toString();
        const endpoint = projectId 
            ? `/api/projects/${projectId}/tasks`
            : '/api/tasks';
        return this.get(`${endpoint}${params ? '?' + params : ''}`);
    }

    async createTask(taskData) {
        return this.post('/api/tasks', taskData);
    }

    async updateTask(id, taskData) {
        return this.put(`/api/tasks/${id}`, taskData);
    }

    async deleteTask(id) {
        return this.delete(`/api/tasks/${id}`);
    }

    // Usuarios
    async getUsers(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        return this.get(`/api/users${params ? '?' + params : ''}`);
    }

    async createUser(userData) {
        return this.post('/api/users', userData);
    }

    async updateUser(id, userData) {
        return this.put(`/api/users/${id}`, userData);
    }

    async deleteUser(id) {
        return this.delete(`/api/users/${id}`);
    }

    // Servicios
    async getServices(filters = {}) {
        const params = new URLSearchParams(filters).toString();
        return this.get(`/api/services${params ? '?' + params : ''}`);
    }

    async createService(serviceData) {
        return this.post('/api/services', serviceData);
    }

    async updateService(id, serviceData) {
        return this.put(`/api/services/${id}`, serviceData);
    }

    // Dashboard stats
    async getDashboardStats() {
        return this.get('/api/dashboard/stats');
    }

    async getRecentActivity() {
        return this.get('/api/dashboard/activity');
    }
}