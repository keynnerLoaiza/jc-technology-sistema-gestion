// SecurityManager.js - Sistema de seguridad centralizado
class SecurityManager {
    constructor() {
        this.csrfToken = this.generateCSRFToken();
        this.setupCSRFProtection();
        this.setupXSSProtection();
    }

    // Protección CSRF
    generateCSRFToken() {
        return crypto.randomUUID ? crypto.randomUUID() : 
               'csrf-' + Math.random().toString(36).substr(2, 9);
    }

    setupCSRFProtection() {
        // Agregar token CSRF a todos los formularios
        document.addEventListener('DOMContentLoaded', () => {
            const forms = document.querySelectorAll('form');
            forms.forEach(form => {
                if (!form.querySelector('input[name="csrf_token"]')) {
                    const csrfInput = document.createElement('input');
                    csrfInput.type = 'hidden';
                    csrfInput.name = 'csrf_token';
                    csrfInput.value = this.csrfToken;
                    form.appendChild(csrfInput);
                }
            });
        });

        // Agregar token a headers de AJAX
        const originalFetch = window.fetch;
        window.fetch = (url, options = {}) => {
            if (options.method && options.method !== 'GET') {
                options.headers = {
                    ...options.headers,
                    'X-CSRF-Token': this.csrfToken
                };
            }
            return originalFetch(url, options);
        };
    }

    // Protección XSS
    setupXSSProtection() {
        // Sanitizar contenido dinámico
        this.sanitizeHTML = (html) => {
            const div = document.createElement('div');
            div.textContent = html;
            return div.innerHTML;
        };

        // Validar URLs
        this.isValidURL = (url) => {
            try {
                const urlObj = new URL(url);
                return ['http:', 'https:'].includes(urlObj.protocol);
            } catch {
                return false;
            }
        };
    }

    // Validación de entrada
    validateInput(input, type) {
        const validators = {
            email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            phone: /^\+?[\d\s\-\(\)]{10,}$/,
            alphanumeric: /^[a-zA-Z0-9\s]+$/,
            numeric: /^\d+$/,
            password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/
        };

        if (!validators[type]) {
            throw new Error(`Unknown validation type: ${type}`);
        }

        return validators[type].test(input);
    }

    // Sanitización de datos
    sanitizeData(data) {
        if (typeof data === 'string') {
            return this.sanitizeHTML(data);
        }
        
        if (Array.isArray(data)) {
            return data.map(item => this.sanitizeData(item));
        }
        
        if (typeof data === 'object' && data !== null) {
            const sanitized = {};
            for (const [key, value] of Object.entries(data)) {
                sanitized[key] = this.sanitizeData(value);
            }
            return sanitized;
        }
        
        return data;
    }

    // Verificación de permisos
    checkPermission(user, resource, action) {
        if (!user || !user.permissions) {
            return false;
        }

        const permission = `${action}_${resource}`;
        return user.permissions.includes(permission) || user.role === 'admin';
    }

    // Rate limiting básico
    createRateLimiter(maxRequests = 10, windowMs = 60000) {
        const requests = new Map();
        
        return (identifier) => {
            const now = Date.now();
            const windowStart = now - windowMs;
            
            if (!requests.has(identifier)) {
                requests.set(identifier, []);
            }
            
            const userRequests = requests.get(identifier);
            const validRequests = userRequests.filter(time => time > windowStart);
            
            if (validRequests.length >= maxRequests) {
                return false;
            }
            
            validRequests.push(now);
            requests.set(identifier, validRequests);
            return true;
        };
    }
}

// InputValidator.js - Validador de entrada robusto
class InputValidator {
    static rules = {
        required: (value) => value !== null && value !== undefined && value !== '',
        minLength: (value, min) => value && value.length >= min,
        maxLength: (value, max) => value && value.length <= max,
        email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
        numeric: (value) => /^\d+$/.test(value),
        alphanumeric: (value) => /^[a-zA-Z0-9]+$/.test(value),
        strongPassword: (value) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(value)
    };

    static validate(data, schema) {
        const errors = {};

        for (const [field, rules] of Object.entries(schema)) {
            const value = data[field];
            
            for (const rule of rules) {
                const [ruleName, ...params] = Array.isArray(rule) ? rule : [rule];
                
                if (!this.rules[ruleName]) {
                    throw new Error(`Unknown validation rule: ${ruleName}`);
                }
                
                if (!this.rules[ruleName](value, ...params)) {
                    if (!errors[field]) errors[field] = [];
                    errors[field].push(this.getErrorMessage(ruleName, params));
                }
            }
        }

        return {
            isValid: Object.keys(errors).length === 0,
            errors
        };
    }

    static getErrorMessage(rule, params) {
        const messages = {
            required: 'This field is required',
            minLength: `Minimum length is ${params[0]} characters`,
            maxLength: `Maximum length is ${params[0]} characters`,
            email: 'Please enter a valid email address',
            numeric: 'Only numbers are allowed',
            alphanumeric: 'Only letters and numbers are allowed',
            strongPassword: 'Password must contain at least 8 characters, including uppercase, lowercase, number and special character'
        };
        
        return messages[rule] || 'Invalid value';
    }
}

// SecureApiService.js - Servicio API con seguridad mejorada
class SecureApiService {
    constructor(baseURL, securityManager) {
        this.baseURL = baseURL;
        this.security = securityManager;
        this.rateLimiter = securityManager.createRateLimiter();
    }

    async request(endpoint, options = {}) {
        // Rate limiting
        const clientId = this.getClientId();
        if (!this.rateLimiter(clientId)) {
            throw new Error('Too many requests. Please try again later.');
        }

        // Sanitizar datos de entrada
        if (options.body) {
            options.body = JSON.stringify(
                this.security.sanitizeData(JSON.parse(options.body))
            );
        }

        // Headers de seguridad
        const secureHeaders = {
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-Token': this.security.csrfToken,
            ...options.headers
        };

        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                ...options,
                headers: secureHeaders,
                credentials: 'same-origin'
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return this.security.sanitizeData(data);
        } catch (error) {
            console.error('API Request failed:', error);
            throw error;
        }
    }

    getClientId() {
        // Generar ID único del cliente para rate limiting
        return sessionStorage.getItem('clientId') || 
               (() => {
                   const id = crypto.randomUUID ? crypto.randomUUID() : 
                             'client-' + Math.random().toString(36).substr(2, 9);
                   sessionStorage.setItem('clientId', id);
                   return id;
               })();
    }

    async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;
        return this.request(url, { method: 'GET' });
    }

    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
}

// Inicialización global de seguridad
const securityManager = new SecurityManager();
const secureApi = new SecureApiService('/api', securityManager);

// Exportar para uso global
window.SecurityManager = SecurityManager;
window.InputValidator = InputValidator;
window.securityManager = securityManager;
window.secureApi = secureApi;