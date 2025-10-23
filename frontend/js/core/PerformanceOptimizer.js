// PerformanceOptimizer.js - Optimizador de rendimiento
class PerformanceOptimizer {
    constructor() {
        this.observers = new Map();
        this.lazyImages = new Set();
        this.deferredTasks = [];
        this.setupPerformanceMonitoring();
    }

    // Lazy Loading de imágenes
    setupLazyLoading() {
        const imageObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.classList.remove('lazy');
                    imageObserver.unobserve(img);
                    this.lazyImages.delete(img);
                }
            });
        }, { rootMargin: '50px' });

        document.querySelectorAll('img[data-src]').forEach(img => {
            imageObserver.observe(img);
            this.lazyImages.add(img);
        });

        this.observers.set('images', imageObserver);
    }

    // Debounce para eventos frecuentes
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Throttle para scroll y resize
    throttle(func, limit) {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }

    // Carga diferida de módulos
    async loadModule(modulePath) {
        try {
            const module = await import(modulePath);
            return module.default || module;
        } catch (error) {
            console.error(`Failed to load module: ${modulePath}`, error);
            throw error;
        }
    }

    // Optimización de DOM
    batchDOMUpdates(updates) {
        return new Promise(resolve => {
            requestAnimationFrame(() => {
                updates.forEach(update => update());
                resolve();
            });
        });
    }

    // Virtual Scrolling mejorado
    createVirtualScroller(container, items, itemHeight, renderItem) {
        let startIndex = 0;
        let endIndex = 0;
        const visibleCount = Math.ceil(container.clientHeight / itemHeight);
        const buffer = 5;

        const updateVisibleItems = this.throttle(() => {
            const scrollTop = container.scrollTop;
            startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
            endIndex = Math.min(items.length, startIndex + visibleCount + buffer * 2);

            this.renderVirtualItems(container, items, startIndex, endIndex, itemHeight, renderItem);
        }, 16);

        container.addEventListener('scroll', updateVisibleItems);
        updateVisibleItems(); // Initial render

        return () => container.removeEventListener('scroll', updateVisibleItems);
    }

    renderVirtualItems(container, items, startIndex, endIndex, itemHeight, renderItem) {
        const totalHeight = items.length * itemHeight;
        const offsetY = startIndex * itemHeight;
        const visibleItems = items.slice(startIndex, endIndex);

        container.innerHTML = `
            <div style="height: ${totalHeight}px; position: relative;">
                <div style="transform: translateY(${offsetY}px);">
                    ${visibleItems.map(renderItem).join('')}
                </div>
            </div>
        `;
    }

    // Monitoreo de rendimiento
    setupPerformanceMonitoring() {
        // Web Vitals básicos
        this.measureLCP();
        this.measureFID();
        this.measureCLS();
    }

    measureLCP() {
        new PerformanceObserver((entryList) => {
            const entries = entryList.getEntries();
            const lastEntry = entries[entries.length - 1];
            console.log('LCP:', lastEntry.startTime);
        }).observe({ entryTypes: ['largest-contentful-paint'] });
    }

    measureFID() {
        new PerformanceObserver((entryList) => {
            const entries = entryList.getEntries();
            entries.forEach(entry => {
                console.log('FID:', entry.processingStart - entry.startTime);
            });
        }).observe({ entryTypes: ['first-input'] });
    }

    measureCLS() {
        let clsValue = 0;
        new PerformanceObserver((entryList) => {
            for (const entry of entryList.getEntries()) {
                if (!entry.hadRecentInput) {
                    clsValue += entry.value;
                }
            }
            console.log('CLS:', clsValue);
        }).observe({ entryTypes: ['layout-shift'] });
    }

    // Preload crítico
    preloadCriticalResources() {
        const criticalResources = [
            '/css/dashboard.css',
            '/js/core/App.js',
            '/js/core/ApiService.js'
        ];

        criticalResources.forEach(resource => {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.href = resource;
            link.as = resource.endsWith('.css') ? 'style' : 'script';
            document.head.appendChild(link);
        });
    }

    // Optimización de memoria
    cleanupUnusedResources() {
        // Limpiar observadores no utilizados
        this.observers.forEach((observer, key) => {
            if (key !== 'images') {
                observer.disconnect();
                this.observers.delete(key);
            }
        });

        // Limpiar event listeners huérfanos
        this.deferredTasks = this.deferredTasks.filter(task => task.active);
    }
}

// ResourceManager.js - Gestor de recursos
class ResourceManager {
    constructor() {
        this.cache = new Map();
        this.loading = new Set();
        this.maxCacheSize = 50;
    }

    async loadResource(url, type = 'json') {
        if (this.cache.has(url)) {
            return this.cache.get(url);
        }

        if (this.loading.has(url)) {
            return new Promise(resolve => {
                const checkLoading = () => {
                    if (!this.loading.has(url)) {
                        resolve(this.cache.get(url));
                    } else {
                        setTimeout(checkLoading, 10);
                    }
                };
                checkLoading();
            });
        }

        this.loading.add(url);

        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            let data;
            switch (type) {
                case 'json':
                    data = await response.json();
                    break;
                case 'text':
                    data = await response.text();
                    break;
                case 'blob':
                    data = await response.blob();
                    break;
                default:
                    data = response;
            }

            this.setCache(url, data);
            return data;
        } finally {
            this.loading.delete(url);
        }
    }

    setCache(key, value) {
        if (this.cache.size >= this.maxCacheSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        this.cache.set(key, value);
    }

    clearCache() {
        this.cache.clear();
    }

    preloadResources(urls) {
        return Promise.all(urls.map(url => this.loadResource(url)));
    }
}

// EventOptimizer.js - Optimizador de eventos
class EventOptimizer {
    constructor() {
        this.eventPool = new Map();
        this.delegatedEvents = new Map();
    }

    // Event delegation optimizado
    delegate(container, selector, event, handler) {
        const key = `${event}-${selector}`;
        
        if (!this.delegatedEvents.has(key)) {
            const delegatedHandler = (e) => {
                const target = e.target.closest(selector);
                if (target && container.contains(target)) {
                    handler.call(target, e);
                }
            };

            container.addEventListener(event, delegatedHandler);
            this.delegatedEvents.set(key, { container, event, handler: delegatedHandler });
        }
    }

    // Pool de eventos reutilizables
    createEventPool(eventType, poolSize = 10) {
        if (!this.eventPool.has(eventType)) {
            const pool = [];
            for (let i = 0; i < poolSize; i++) {
                pool.push(new CustomEvent(eventType, { bubbles: true, cancelable: true }));
            }
            this.eventPool.set(eventType, pool);
        }
    }

    getPooledEvent(eventType, detail = {}) {
        const pool = this.eventPool.get(eventType);
        if (pool && pool.length > 0) {
            const event = pool.pop();
            Object.assign(event, { detail });
            return event;
        }
        return new CustomEvent(eventType, { detail, bubbles: true, cancelable: true });
    }

    returnEventToPool(eventType, event) {
        const pool = this.eventPool.get(eventType);
        if (pool && pool.length < 10) {
            event.detail = {};
            pool.push(event);
        }
    }

    cleanup() {
        this.delegatedEvents.forEach(({ container, event, handler }) => {
            container.removeEventListener(event, handler);
        });
        this.delegatedEvents.clear();
        this.eventPool.clear();
    }
}

// Inicialización global
const performanceOptimizer = new PerformanceOptimizer();
const resourceManager = new ResourceManager();
const eventOptimizer = new EventOptimizer();

// Auto-inicialización
document.addEventListener('DOMContentLoaded', () => {
    performanceOptimizer.setupLazyLoading();
    performanceOptimizer.preloadCriticalResources();
});

// Cleanup al cerrar
window.addEventListener('beforeunload', () => {
    performanceOptimizer.cleanupUnusedResources();
    eventOptimizer.cleanup();
});

// Exportar para uso global
window.PerformanceOptimizer = PerformanceOptimizer;
window.ResourceManager = ResourceManager;
window.EventOptimizer = EventOptimizer;
window.performanceOptimizer = performanceOptimizer;
window.resourceManager = resourceManager;
window.eventOptimizer = eventOptimizer;