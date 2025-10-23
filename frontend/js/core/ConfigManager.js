// frontend/js/core/ConfigManager.js - Gestión centralizada de configuración
class ConfigManager {
    constructor() {
        this.config = {
            API_BASE_URL: this.getApiBaseUrl(),
            ENVIRONMENT: this.getEnvironment(),
            CACHE_TIMEOUT: 5 * 60 * 1000, // 5 minutos
            MAX_RETRIES: 3,
            REQUEST_TIMEOUT: 10000,
            PAGINATION_SIZE: 10
        };
        
        this.validateConfig();
    }
    
    getApiBaseUrl() {
        // Detectar entorno automáticamente
        const hostname = window.location.hostname;
        
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            return 'http://localhost:3001/api';
        } else if (hostname === 'jyc.ptu.com') {
            return 'https://jyc.ptu.com/api';
        } else {
            // Fallback para otros entornos
            return `${window.location.protocol}//${window.location.host}/api`;
        }
    }
    
    getEnvironment() {
        const hostname = window.location.hostname;
        
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            return 'development';
        } else {
            return 'production';
        }
    }
    
    validateConfig() {
        if (!this.config.API_BASE_URL) {
            throw new Error('API_BASE_URL no configurada');
        }
        
        console.log('🔧 Configuración cargada:', {
            environment: this.config.ENVIRONMENT,
            apiUrl: this.config.API_BASE_URL
        });
    }
    
    get(key) {
        return this.config[key];
    }
    
    set(key, value) {
        this.config[key] = value;
    }
    
    isDevelopment() {
        return this.config.ENVIRONMENT === 'development';
    }
    
    isProduction() {
        return this.config.ENVIRONMENT === 'production';
    }
}

// Instancia singleton
window.ConfigManager = new ConfigManager();
export default window.ConfigManager;