// Cache Manager - Gestión inteligente de caché
class CacheManager {
    constructor() {
        this.memoryCache = new Map();
        this.localStoragePrefix = 'jc_cache_';
        this.sessionStoragePrefix = 'jc_session_';
        this.defaultTTL = 300000; // 5 minutos
        this.maxMemoryItems = 100;
        this.compressionEnabled = true;
        
        this.init();
    }

    init() {
        // Limpiar caché expirado al inicializar
        this.cleanExpiredCache();
        
        // Configurar limpieza periódica
        setInterval(() => {
            this.cleanExpiredCache();
        }, 60000); // Cada minuto
        
        console.log('💾 CacheManager inicializado');
    }

    // ===== MEMORY CACHE =====
    
    setMemory(key, data, ttl = this.defaultTTL) {
        // Verificar límite de items en memoria
        if (this.memoryCache.size >= this.maxMemoryItems) {
            this.evictOldestMemoryItem();
        }

        const item = {
            data,
            timestamp: Date.now(),
            expiry: Date.now() + ttl,
            accessCount: 0,
            lastAccess: Date.now()
        };

        this.memoryCache.set(key, item);
        return true;
    }

    getMemory(key) {
        const item = this.memoryCache.get(key);
        
        if (!item) {
            return null;
        }

        // Verificar expiración
        if (Date.now() > item.expiry) {
            this.memoryCache.delete(key);
            return null;
        }

        // Actualizar estadísticas de acceso
        item.accessCount++;
        item.lastAccess = Date.now();

        return item.data;
    }

    deleteMemory(key) {
        return this.memoryCache.delete(key);
    }

    clearMemory() {
        this.memoryCache.clear();
    }

    evictOldestMemoryItem() {
        let oldestKey = null;
        let oldestTime = Date.now();

        for (const [key, item] of this.memoryCache) {
            if (item.lastAccess < oldestTime) {
                oldestTime = item.lastAccess;
                oldestKey = key;
            }
        }

        if (oldestKey) {
            this.memoryCache.delete(oldestKey);
        }
    }

    // ===== LOCAL STORAGE CACHE =====
    
    setLocal(key, data, ttl = this.defaultTTL) {
        try {
            const item = {
                data: this.compressionEnabled ? this.compress(data) : data,
                timestamp: Date.now(),
                expiry: Date.now() + ttl,
                compressed: this.compressionEnabled
            };

            const serialized = JSON.stringify(item);
            localStorage.setItem(this.localStoragePrefix + key, serialized);
            return true;
        } catch (error) {
            console.warn('Error guardando en localStorage:', error);
            
            // Si falla por espacio, limpiar caché antiguo
            if (error.name === 'QuotaExceededError') {
                this.cleanOldLocalStorage();
                // Intentar nuevamente
                try {
                    const item = {
                        data: this.compressionEnabled ? this.compress(data) : data,
                        timestamp: Date.now(),
                        expiry: Date.now() + ttl,
                        compressed: this.compressionEnabled
                    };
                    localStorage.setItem(this.localStoragePrefix + key, JSON.stringify(item));
                    return true;
                } catch (retryError) {
                    console.error('Error en segundo intento localStorage:', retryError);
                }
            }
            return false;
        }
    }

    getLocal(key) {
        try {
            const serialized = localStorage.getItem(this.localStoragePrefix + key);
            if (!serialized) {
                return null;
            }

            const item = JSON.parse(serialized);
            
            // Verificar expiración
            if (Date.now() > item.expiry) {
                localStorage.removeItem(this.localStoragePrefix + key);
                return null;
            }

            // Descomprimir si es necesario
            const data = item.compressed ? this.decompress(item.data) : item.data;
            return data;
        } catch (error) {
            console.warn('Error leyendo de localStorage:', error);
            localStorage.removeItem(this.localStoragePrefix + key);
            return null;
        }
    }

    deleteLocal(key) {
        localStorage.removeItem(this.localStoragePrefix + key);
    }

    clearLocal() {
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
            if (key.startsWith(this.localStoragePrefix)) {
                localStorage.removeItem(key);
            }
        });
    }

    // ===== SESSION STORAGE CACHE =====
    
    setSession(key, data, ttl = this.defaultTTL) {
        try {
            const item = {
                data,
                timestamp: Date.now(),
                expiry: Date.now() + ttl
            };

            sessionStorage.setItem(this.sessionStoragePrefix + key, JSON.stringify(item));
            return true;
        } catch (error) {
            console.warn('Error guardando en sessionStorage:', error);
            return false;
        }
    }

    getSession(key) {
        try {
            const serialized = sessionStorage.getItem(this.sessionStoragePrefix + key);
            if (!serialized) {
                return null;
            }

            const item = JSON.parse(serialized);
            
            // Verificar expiración
            if (Date.now() > item.expiry) {
                sessionStorage.removeItem(this.sessionStoragePrefix + key);
                return null;
            }

            return item.data;
        } catch (error) {
            console.warn('Error leyendo de sessionStorage:', error);
            sessionStorage.removeItem(this.sessionStoragePrefix + key);
            return null;
        }
    }

    deleteSession(key) {
        sessionStorage.removeItem(this.sessionStoragePrefix + key);
    }

    clearSession() {
        const keys = Object.keys(sessionStorage);
        keys.forEach(key => {
            if (key.startsWith(this.sessionStoragePrefix)) {
                sessionStorage.removeItem(key);
            }
        });
    }

    // ===== UNIFIED CACHE INTERFACE =====
    
    set(key, data, options = {}) {
        const {
            ttl = this.defaultTTL,
            storage = 'memory', // 'memory', 'local', 'session'
            priority = 'normal' // 'low', 'normal', 'high'
        } = options;

        switch (storage) {
            case 'local':
                return this.setLocal(key, data, ttl);
            case 'session':
                return this.setSession(key, data, ttl);
            case 'memory':
            default:
                return this.setMemory(key, data, ttl);
        }
    }

    get(key, storage = 'memory') {
        switch (storage) {
            case 'local':
                return this.getLocal(key);
            case 'session':
                return this.getSession(key);
            case 'memory':
            default:
                return this.getMemory(key);
        }
    }

    delete(key, storage = 'all') {
        if (storage === 'all') {
            this.deleteMemory(key);
            this.deleteLocal(key);
            this.deleteSession(key);
        } else {
            switch (storage) {
                case 'local':
                    this.deleteLocal(key);
                    break;
                case 'session':
                    this.deleteSession(key);
                    break;
                case 'memory':
                    this.deleteMemory(key);
                    break;
            }
        }
    }

    // ===== SMART CACHING =====
    
    // Caché inteligente que decide dónde almacenar basado en el tamaño y uso
    smartSet(key, data, ttl = this.defaultTTL) {
        const dataSize = this.getDataSize(data);
        
        // Datos pequeños y frecuentes -> memoria
        if (dataSize < 1024) { // < 1KB
            return this.setMemory(key, data, ttl);
        }
        
        // Datos medianos -> localStorage
        if (dataSize < 50000) { // < 50KB
            return this.setLocal(key, data, ttl);
        }
        
        // Datos grandes -> sessionStorage (se pierde al cerrar pestaña)
        return this.setSession(key, data, ttl);
    }

    smartGet(key) {
        // Buscar en orden de velocidad: memoria -> session -> local
        let data = this.getMemory(key);
        if (data !== null) return data;
        
        data = this.getSession(key);
        if (data !== null) {
            // Promover a memoria si se accede frecuentemente
            this.setMemory(key, data);
            return data;
        }
        
        data = this.getLocal(key);
        if (data !== null) {
            // Promover a memoria para acceso rápido
            this.setMemory(key, data);
            return data;
        }
        
        return null;
    }

    // ===== CACHE STRATEGIES =====
    
    // Cache-aside pattern
    async getOrFetch(key, fetchFunction, options = {}) {
        const cached = this.smartGet(key);
        if (cached !== null) {
            return cached;
        }

        try {
            const data = await fetchFunction();
            this.smartSet(key, data, options.ttl);
            return data;
        } catch (error) {
            console.error('Error fetching data for cache:', error);
            throw error;
        }
    }

    // Write-through pattern
    async setAndPersist(key, data, persistFunction, options = {}) {
        try {
            // Persistir primero
            await persistFunction(data);
            
            // Luego cachear
            this.smartSet(key, data, options.ttl);
            return true;
        } catch (error) {
            console.error('Error in write-through cache:', error);
            throw error;
        }
    }

    // ===== UTILITIES =====
    
    getDataSize(data) {
        return new Blob([JSON.stringify(data)]).size;
    }

    compress(data) {
        // Compresión simple usando JSON.stringify optimizado
        try {
            return JSON.stringify(data);
        } catch (error) {
            return data;
        }
    }

    decompress(data) {
        try {
            return JSON.parse(data);
        } catch (error) {
            return data;
        }
    }

    cleanExpiredCache() {
        // Limpiar memoria
        for (const [key, item] of this.memoryCache) {
            if (Date.now() > item.expiry) {
                this.memoryCache.delete(key);
            }
        }

        // Limpiar localStorage
        this.cleanExpiredStorage(localStorage, this.localStoragePrefix);
        
        // Limpiar sessionStorage
        this.cleanExpiredStorage(sessionStorage, this.sessionStoragePrefix);
    }

    cleanExpiredStorage(storage, prefix) {
        const keys = Object.keys(storage);
        keys.forEach(key => {
            if (key.startsWith(prefix)) {
                try {
                    const item = JSON.parse(storage.getItem(key));
                    if (item && Date.now() > item.expiry) {
                        storage.removeItem(key);
                    }
                } catch (error) {
                    // Item corrupto, eliminarlo
                    storage.removeItem(key);
                }
            }
        });
    }

    cleanOldLocalStorage() {
        const items = [];
        const keys = Object.keys(localStorage);
        
        keys.forEach(key => {
            if (key.startsWith(this.localStoragePrefix)) {
                try {
                    const item = JSON.parse(localStorage.getItem(key));
                    items.push({ key, timestamp: item.timestamp });
                } catch (error) {
                    localStorage.removeItem(key);
                }
            }
        });

        // Ordenar por timestamp y eliminar los más antiguos
        items.sort((a, b) => a.timestamp - b.timestamp);
        const toRemove = items.slice(0, Math.floor(items.length * 0.3)); // Eliminar 30%
        
        toRemove.forEach(item => {
            localStorage.removeItem(item.key);
        });
    }

    // ===== STATISTICS =====
    
    getStats() {
        return {
            memory: {
                items: this.memoryCache.size,
                maxItems: this.maxMemoryItems
            },
            localStorage: {
                items: this.getStorageItemCount(localStorage, this.localStoragePrefix),
                size: this.getStorageSize(localStorage, this.localStoragePrefix)
            },
            sessionStorage: {
                items: this.getStorageItemCount(sessionStorage, this.sessionStoragePrefix),
                size: this.getStorageSize(sessionStorage, this.sessionStoragePrefix)
            }
        };
    }

    getStorageItemCount(storage, prefix) {
        return Object.keys(storage).filter(key => key.startsWith(prefix)).length;
    }

    getStorageSize(storage, prefix) {
        let size = 0;
        Object.keys(storage).forEach(key => {
            if (key.startsWith(prefix)) {
                size += storage.getItem(key).length;
            }
        });
        return size;
    }

    // ===== CLEAR ALL =====
    
    clearAll() {
        this.clearMemory();
        this.clearLocal();
        this.clearSession();
        console.log('🧹 Caché completamente limpiado');
    }
}