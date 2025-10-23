// Event Bus - Sistema de comunicación entre componentes
class EventBus {
    constructor() {
        this.events = new Map();
        this.onceEvents = new Map();
        this.maxListeners = 50;
        this.debug = false;
    }

    init() {
        if (this.debug) {
            console.log('🚌 EventBus inicializado');
        }
    }

    // Suscribirse a un evento
    on(eventName, callback, context = null) {
        if (typeof callback !== 'function') {
            throw new Error('Callback debe ser una función');
        }

        if (!this.events.has(eventName)) {
            this.events.set(eventName, []);
        }

        const listeners = this.events.get(eventName);
        
        // Verificar límite de listeners
        if (listeners.length >= this.maxListeners) {
            console.warn(`⚠️ Máximo de listeners alcanzado para evento: ${eventName}`);
        }

        const listener = {
            callback,
            context,
            id: this.generateId()
        };

        listeners.push(listener);

        if (this.debug) {
            console.log(`📝 Listener agregado para evento: ${eventName}`);
        }

        // Retornar función para desuscribirse
        return () => this.off(eventName, listener.id);
    }

    // Suscribirse a un evento una sola vez
    once(eventName, callback, context = null) {
        if (!this.onceEvents.has(eventName)) {
            this.onceEvents.set(eventName, []);
        }

        const listener = {
            callback,
            context,
            id: this.generateId()
        };

        this.onceEvents.get(eventName).push(listener);

        if (this.debug) {
            console.log(`📝 Listener 'once' agregado para evento: ${eventName}`);
        }

        return () => this.offOnce(eventName, listener.id);
    }

    // Desuscribirse de un evento
    off(eventName, listenerId = null) {
        if (listenerId) {
            // Remover listener específico por ID
            const listeners = this.events.get(eventName);
            if (listeners) {
                const index = listeners.findIndex(l => l.id === listenerId);
                if (index !== -1) {
                    listeners.splice(index, 1);
                    if (this.debug) {
                        console.log(`🗑️ Listener removido para evento: ${eventName}`);
                    }
                }
            }
        } else {
            // Remover todos los listeners del evento
            this.events.delete(eventName);
            if (this.debug) {
                console.log(`🗑️ Todos los listeners removidos para evento: ${eventName}`);
            }
        }
    }

    // Desuscribirse de evento 'once'
    offOnce(eventName, listenerId) {
        const listeners = this.onceEvents.get(eventName);
        if (listeners) {
            const index = listeners.findIndex(l => l.id === listenerId);
            if (index !== -1) {
                listeners.splice(index, 1);
            }
        }
    }

    // Emitir un evento
    emit(eventName, ...args) {
        if (this.debug) {
            console.log(`📡 Emitiendo evento: ${eventName}`, args);
        }

        let listenersExecuted = 0;

        // Ejecutar listeners normales
        const listeners = this.events.get(eventName);
        if (listeners) {
            // Crear copia para evitar problemas si se modifican durante la ejecución
            const listenersCopy = [...listeners];
            
            for (const listener of listenersCopy) {
                try {
                    if (listener.context) {
                        listener.callback.apply(listener.context, args);
                    } else {
                        listener.callback(...args);
                    }
                    listenersExecuted++;
                } catch (error) {
                    console.error(`❌ Error ejecutando listener para evento ${eventName}:`, error);
                }
            }
        }

        // Ejecutar listeners 'once'
        const onceListeners = this.onceEvents.get(eventName);
        if (onceListeners) {
            const onceListenersCopy = [...onceListeners];
            
            for (const listener of onceListenersCopy) {
                try {
                    if (listener.context) {
                        listener.callback.apply(listener.context, args);
                    } else {
                        listener.callback(...args);
                    }
                    listenersExecuted++;
                } catch (error) {
                    console.error(`❌ Error ejecutando listener 'once' para evento ${eventName}:`, error);
                }
            }
            
            // Limpiar listeners 'once' después de ejecutarlos
            this.onceEvents.delete(eventName);
        }

        if (this.debug) {
            console.log(`✅ ${listenersExecuted} listeners ejecutados para evento: ${eventName}`);
        }

        return listenersExecuted;
    }

    // Emitir evento de forma asíncrona
    async emitAsync(eventName, ...args) {
        if (this.debug) {
            console.log(`📡 Emitiendo evento async: ${eventName}`, args);
        }

        const promises = [];

        // Listeners normales
        const listeners = this.events.get(eventName);
        if (listeners) {
            for (const listener of listeners) {
                const promise = new Promise(async (resolve) => {
                    try {
                        let result;
                        if (listener.context) {
                            result = listener.callback.apply(listener.context, args);
                        } else {
                            result = listener.callback(...args);
                        }
                        
                        // Si el callback retorna una promesa, esperarla
                        if (result instanceof Promise) {
                            await result;
                        }
                        
                        resolve();
                    } catch (error) {
                        console.error(`❌ Error ejecutando listener async para evento ${eventName}:`, error);
                        resolve();
                    }
                });
                promises.push(promise);
            }
        }

        // Listeners 'once'
        const onceListeners = this.onceEvents.get(eventName);
        if (onceListeners) {
            for (const listener of onceListeners) {
                const promise = new Promise(async (resolve) => {
                    try {
                        let result;
                        if (listener.context) {
                            result = listener.callback.apply(listener.context, args);
                        } else {
                            result = listener.callback(...args);
                        }
                        
                        if (result instanceof Promise) {
                            await result;
                        }
                        
                        resolve();
                    } catch (error) {
                        console.error(`❌ Error ejecutando listener 'once' async para evento ${eventName}:`, error);
                        resolve();
                    }
                });
                promises.push(promise);
            }
            
            this.onceEvents.delete(eventName);
        }

        await Promise.all(promises);
        
        if (this.debug) {
            console.log(`✅ ${promises.length} listeners async ejecutados para evento: ${eventName}`);
        }
    }

    // Obtener información sobre eventos
    getEventInfo(eventName = null) {
        if (eventName) {
            return {
                listeners: this.events.get(eventName)?.length || 0,
                onceListeners: this.onceEvents.get(eventName)?.length || 0
            };
        }

        const info = {};
        for (const [event, listeners] of this.events) {
            info[event] = {
                listeners: listeners.length,
                onceListeners: this.onceEvents.get(event)?.length || 0
            };
        }
        return info;
    }

    // Limpiar todos los eventos
    clear() {
        this.events.clear();
        this.onceEvents.clear();
        
        if (this.debug) {
            console.log('🧹 EventBus limpiado');
        }
    }

    // Verificar si hay listeners para un evento
    hasListeners(eventName) {
        const normalListeners = this.events.get(eventName)?.length || 0;
        const onceListeners = this.onceEvents.get(eventName)?.length || 0;
        return normalListeners + onceListeners > 0;
    }

    // Generar ID único para listeners
    generateId() {
        return Math.random().toString(36).substr(2, 9);
    }

    // Configurar debug
    setDebug(enabled) {
        this.debug = enabled;
    }

    // Configurar límite máximo de listeners
    setMaxListeners(max) {
        this.maxListeners = max;
    }

    // Métodos de conveniencia para eventos comunes del dashboard

    // Navegación
    onNavigationChanged(callback) {
        return this.on('navigation:changed', callback);
    }

    emitNavigationChanged(moduleName) {
        this.emit('navigation:changed', moduleName);
    }

    // Datos actualizados
    onDataUpdated(callback) {
        return this.on('data:updated', callback);
    }

    emitDataUpdated(data) {
        this.emit('data:updated', data);
    }

    // Errores
    onError(callback) {
        return this.on('error:occurred', callback);
    }

    emitError(error) {
        this.emit('error:occurred', error);
    }

    // Módulos
    onModuleLoaded(callback) {
        return this.on('module:loaded', callback);
    }

    emitModuleLoaded(moduleName) {
        this.emit('module:loaded', moduleName);
    }

    // Notificaciones
    onNotification(callback) {
        return this.on('notification:show', callback);
    }

    emitNotification(message, type = 'info') {
        this.emit('notification:show', { message, type });
    }

    // Tema
    onThemeChanged(callback) {
        return this.on('theme:changed', callback);
    }

    emitThemeChanged(theme) {
        this.emit('theme:changed', theme);
    }

    // Usuario
    onUserUpdated(callback) {
        return this.on('user:updated', callback);
    }

    emitUserUpdated(user) {
        this.emit('user:updated', user);
    }

    // Proyectos
    onProjectCreated(callback) {
        return this.on('project:created', callback);
    }

    onProjectUpdated(callback) {
        return this.on('project:updated', callback);
    }

    onProjectDeleted(callback) {
        return this.on('project:deleted', callback);
    }

    emitProjectCreated(project) {
        this.emit('project:created', project);
    }

    emitProjectUpdated(project) {
        this.emit('project:updated', project);
    }

    emitProjectDeleted(projectId) {
        this.emit('project:deleted', projectId);
    }

    // Tareas
    onTaskCreated(callback) {
        return this.on('task:created', callback);
    }

    onTaskUpdated(callback) {
        return this.on('task:updated', callback);
    }

    onTaskDeleted(callback) {
        return this.on('task:deleted', callback);
    }

    emitTaskCreated(task) {
        this.emit('task:created', task);
    }

    emitTaskUpdated(task) {
        this.emit('task:updated', task);
    }

    emitTaskDeleted(taskId) {
        this.emit('task:deleted', taskId);
    }
}