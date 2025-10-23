// Service Worker para caché offline y mejoras de rendimiento
const CACHE_NAME = 'jc-technology-v1.0.0';
const STATIC_CACHE = 'static-v1';
const DYNAMIC_CACHE = 'dynamic-v1';

// Recursos estáticos para cachear
const STATIC_ASSETS = [
    '/',
    '/dashboard.html',
    '/login.html',
    '/css/dashboard.css',
    '/js/core/App.js',
    '/js/core/ApiService.js',
    '/config.js'
];

// Patrones de API dinámicos
const DYNAMIC_PATTERNS = [
    /^\/api\/projects/,
    /^\/api\/users/,
    /^\/api\/tasks/,
    /^\/api\/services/
];

// Instalación del Service Worker
self.addEventListener('install', event => {
    console.log('Service Worker: Installing...');
    
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then(cache => {
                console.log('Service Worker: Caching static assets');
                return cache.addAll(STATIC_ASSETS);
            })
            .then(() => {
                console.log('Service Worker: Static assets cached');
                return self.skipWaiting();
            })
            .catch(error => {
                console.error('Service Worker: Error caching static assets', error);
            })
    );
});

// Activación del Service Worker
self.addEventListener('activate', event => {
    console.log('Service Worker: Activating...');
    
    event.waitUntil(
        caches.keys()
            .then(cacheNames => {
                return Promise.all(
                    cacheNames.map(cacheName => {
                        if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
                            console.log('Service Worker: Deleting old cache', cacheName);
                            return caches.delete(cacheName);
                        }
                        return Promise.resolve();
                    })
                );
            })
            .then(() => {
                console.log('Service Worker: Activated');
                return self.clients.claim();
            })
    );
});

// Interceptar requests
self.addEventListener('fetch', event => {
    const { request } = event;
    
    // Solo manejar requests HTTP/HTTPS
    if (!request.url.startsWith('http')) {
        return;
    }
    
    // Validar URL para prevenir SSRF
    if (!isValidUrl(request.url)) {
        event.respondWith(new Response('Forbidden', { status: 403 }));
        return;
    }
    
    // Estrategia Cache First para recursos estáticos
    if (isStaticAsset(request.url)) {
        event.respondWith(cacheFirst(request));
        return;
    }
    
    // Estrategia Network First para API calls
    if (isApiCall(request.url)) {
        event.respondWith(networkFirst(request));
        return;
    }
    
    // Estrategia Stale While Revalidate para otros recursos
    event.respondWith(staleWhileRevalidate(request));
});

// Verificar si es un recurso estático
function isStaticAsset(url) {
    return STATIC_ASSETS.some(asset => url.includes(asset)) ||
           url.includes('.css') ||
           url.includes('.js') ||
           url.includes('.png') ||
           url.includes('.jpg') ||
           url.includes('.svg');
}

// Verificar si es una llamada a la API
function isApiCall(url) {
    return url.includes('/api/') || 
           DYNAMIC_PATTERNS.some(pattern => pattern.test(url));
}

// Validar URL para prevenir SSRF
function isValidUrl(url) {
    try {
        const parsedUrl = new URL(url);
        const allowedProtocols = ['http:', 'https:'];
        const allowedHosts = [
            'localhost',
            '127.0.0.1',
            'tgi-ptu.bucaramanga.upb.edu.co'
        ];
        
        // Permitir URLs del mismo origen
        if (self.location && self.location.hostname) {
            allowedHosts.push(self.location.hostname);
        }
        
        return allowedProtocols.includes(parsedUrl.protocol) &&
               allowedHosts.includes(parsedUrl.hostname);
    } catch (error) {
        console.error('Invalid URL:', url, error);
        return false;
    }
}

// Estrategia Cache First
async function cacheFirst(request) {
    try {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const cache = await caches.open(STATIC_CACHE);
            await cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.error('Cache First failed:', error);
        return new Response('Offline', { 
            status: 503,
            headers: { 'Content-Type': 'text/plain' }
        });
    }
}

// Estrategia Network First
async function networkFirst(request) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok && request.method === 'GET') {
            const cache = await caches.open(DYNAMIC_CACHE);
            await cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
    } catch (error) {
        console.log('Network failed, trying cache:', error);
        
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        return new Response(JSON.stringify({
            error: 'Offline',
            message: 'No network connection available'
        }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}

// Estrategia Stale While Revalidate
async function staleWhileRevalidate(request) {
    try {
        const cache = await caches.open(DYNAMIC_CACHE);
        const cachedResponse = await cache.match(request);
        
        const networkResponsePromise = fetch(request)
            .then(async response => {
                if (response.ok) {
                    await cache.put(request, response.clone());
                }
                return response;
            })
            .catch(error => {
                console.log('Network failed in stale-while-revalidate:', error);
                return null;
            });
        
        return cachedResponse || await networkResponsePromise || 
               new Response('Offline', { status: 503 });
    } catch (error) {
        console.error('Stale while revalidate failed:', error);
        return new Response('Error', { status: 500 });
    }
}

// Manejar mensajes del cliente
self.addEventListener('message', event => {
    if (!event.data || typeof event.data !== 'object') {
        return;
    }
    
    const { type, payload } = event.data;
    
    switch (type) {
        case 'SKIP_WAITING':
            self.skipWaiting();
            break;
            
        case 'CLEAR_CACHE':
            if (payload && typeof payload.cacheName === 'string') {
                clearCache(payload.cacheName);
            }
            break;
            
        case 'GET_CACHE_STATUS':
            getCacheStatus().then(status => {
                if (event.ports && event.ports[0]) {
                    event.ports[0].postMessage(status);
                }
            }).catch(error => {
                console.error('Error getting cache status:', error);
            });
            break;
    }
});

// Limpiar caché específico
async function clearCache(cacheName) {
    try {
        const deleted = await caches.delete(cacheName || DYNAMIC_CACHE);
        console.log(`Cache ${cacheName} deleted:`, deleted);
        return deleted;
    } catch (error) {
        console.error('Error clearing cache:', error);
        return false;
    }
}

// Obtener estado del caché
async function getCacheStatus() {
    try {
        const cacheNames = await caches.keys();
        const status = {};
        
        for (const cacheName of cacheNames) {
            const cache = await caches.open(cacheName);
            const keys = await cache.keys();
            status[cacheName] = {
                size: keys.length,
                urls: keys.map(request => request.url)
            };
        }
        
        return status;
    } catch (error) {
        console.error('Error getting cache status:', error);
        return {};
    }
}

// Sincronización en background
self.addEventListener('sync', event => {
    console.log('Background sync:', event.tag);
    
    if (event.tag === 'background-sync') {
        event.waitUntil(doBackgroundSync());
    }
});

// Sincronización en background
async function doBackgroundSync() {
    try {
        console.log('Background sync completed');
        // Aquí se pueden agregar tareas de sincronización específicas
    } catch (error) {
        console.error('Background sync failed:', error);
    }
}

// Notificaciones push
self.addEventListener('push', event => {
    if (event.data) {
        try {
            const data = event.data.json();
            
            const options = {
                body: data.body || '',
                icon: '/icon-192x192.png',
                badge: '/badge-72x72.png',
                data: data.data || {}
            };
            
            event.waitUntil(
                self.registration.showNotification(data.title || 'Notificación', options)
            );
        } catch (error) {
            console.error('Error processing push notification:', error);
        }
    }
});

// Manejar clicks en notificaciones
self.addEventListener('notificationclick', event => {
    event.notification.close();
    
    event.waitUntil(
        clients.openWindow('/dashboard.html')
    );
});