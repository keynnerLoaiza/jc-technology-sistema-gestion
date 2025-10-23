// js/core/audit.js - Comprehensive Audit System
class AuditManager {
    static instance = null;
    
    constructor() {
        this.auditLog = [];
        this.maxLogSize = 1000;
        this.batchSize = 50;
        this.syncInterval = 30000; // 30 seconds
        this.pendingEvents = [];
    }
    
    static getInstance() {
        if (!AuditManager.instance) {
            AuditManager.instance = new AuditManager();
        }
        return AuditManager.instance;
    }
    
    static initialize() {
        const manager = AuditManager.getInstance();
        manager.loadStoredEvents();
        manager.startPeriodicSync();
        manager.setupEventListeners();
        return manager;
    }
    
    logEvent(category, action, details = {}) {
        const event = {
            id: this.generateEventId(),
            timestamp: new Date().toISOString(),
            category,
            action,
            details,
            userId: SecurityManager.getInstance().currentUser?.id,
            sessionId: SecurityManager.getInstance().getSessionId(),
            url: window.location.href,
            userAgent: navigator.userAgent
        };
        
        this.auditLog.push(event);
        this.pendingEvents.push(event);
        
        // Store locally
        this.storeEvents();
        
        // Trigger immediate sync for critical events
        if (this.isCriticalEvent(category, action)) {
            this.syncToServer();
        }
        
        // Maintain log size
        if (this.auditLog.length > this.maxLogSize) {
            this.auditLog = this.auditLog.slice(-this.maxLogSize);
        }
        
        return event.id;
    }
    
    generateEventId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    
    isCriticalEvent(category, action) {
        const criticalEvents = [
            'security.unauthorized_access_attempt',
            'security.permission_escalation',
            'data.delete',
            'user.role_change',
            'system.configuration_change'
        ];
        return criticalEvents.includes(`${category}.${action}`);
    }
    
    setupEventListeners() {
        // Track navigation
        window.addEventListener('beforeunload', () => {
            this.logEvent('navigation', 'page_unload', { url: window.location.href });
            this.syncToServer();
        });
        
        // Track errors
        window.addEventListener('error', (event) => {
            this.logEvent('error', 'javascript_error', {
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno
            });
        });
        
        // Track form submissions
        document.addEventListener('submit', (event) => {
            const form = event.target;
            this.logEvent('form', 'submit', {
                formId: form.id,
                formClass: form.className,
                action: form.action
            });
        });
    }
    
    startPeriodicSync() {
        setInterval(() => {
            if (this.pendingEvents.length > 0) {
                this.syncToServer();
            }
        }, this.syncInterval);
    }
    
    async syncToServer() {
        if (this.pendingEvents.length === 0) return;
        
        const eventsToSync = this.pendingEvents.splice(0, this.batchSize);
        
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${CONFIG.API_URL}/api/audit/events`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ events: eventsToSync })
            });
            
            if (!response.ok) {
                // Re-add events to pending if sync failed
                this.pendingEvents.unshift(...eventsToSync);
                throw new Error('Failed to sync audit events');
            }
            
            console.log(`Synced ${eventsToSync.length} audit events`);
            
        } catch (error) {
            console.error('Audit sync failed:', error);
            // Re-add events to pending for retry
            this.pendingEvents.unshift(...eventsToSync);
        }
    }
    
    storeEvents() {
        try {
            const recentEvents = this.auditLog.slice(-100); // Store last 100 events
            localStorage.setItem('auditLog', JSON.stringify(recentEvents));
            localStorage.setItem('pendingAuditEvents', JSON.stringify(this.pendingEvents));
        } catch (error) {
            console.warn('Failed to store audit events locally:', error);
        }
    }
    
    loadStoredEvents() {
        try {
            const storedLog = localStorage.getItem('auditLog');
            if (storedLog) {
                this.auditLog = JSON.parse(storedLog);
            }
            
            const storedPending = localStorage.getItem('pendingAuditEvents');
            if (storedPending) {
                this.pendingEvents = JSON.parse(storedPending);
            }
        } catch (error) {
            console.warn('Failed to load stored audit events:', error);
        }
    }
    
    getAuditTrail(filters = {}) {
        let filteredEvents = [...this.auditLog];
        
        if (filters.category) {
            filteredEvents = filteredEvents.filter(e => e.category === filters.category);
        }
        
        if (filters.userId) {
            filteredEvents = filteredEvents.filter(e => e.userId === filters.userId);
        }
        
        if (filters.startDate) {
            filteredEvents = filteredEvents.filter(e => new Date(e.timestamp) >= new Date(filters.startDate));
        }
        
        if (filters.endDate) {
            filteredEvents = filteredEvents.filter(e => new Date(e.timestamp) <= new Date(filters.endDate));
        }
        
        return filteredEvents.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }
    
    exportAuditLog(format = 'json') {
        const data = this.getAuditTrail();
        
        if (format === 'csv') {
            return this.convertToCSV(data);
        }
        
        return JSON.stringify(data, null, 2);
    }
    
    convertToCSV(data) {
        if (data.length === 0) return '';
        
        const headers = Object.keys(data[0]);
        const csvContent = [
            headers.join(','),
            ...data.map(row => 
                headers.map(header => 
                    JSON.stringify(row[header] || '')
                ).join(',')
            )
        ].join('\n');
        
        return csvContent;
    }
}