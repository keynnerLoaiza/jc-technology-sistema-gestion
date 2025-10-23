// js/core/security.js - Advanced Security Manager
class SecurityManager {
    static instance = null;
    
    constructor() {
        this.permissions = new Map();
        this.sessionTimeout = 30 * 60 * 1000; // 30 minutes
        this.lastActivity = Date.now();
        this.securityEvents = [];
    }
    
    static getInstance() {
        if (!SecurityManager.instance) {
            SecurityManager.instance = new SecurityManager();
        }
        return SecurityManager.instance;
    }
    
    static async initialize() {
        const manager = SecurityManager.getInstance();
        await manager.loadPermissions();
        manager.startSessionMonitoring();
        manager.setupCSRFProtection();
        return manager;
    }
    
    async loadPermissions() {
        try {
            const token = localStorage.getItem('token');
            if (!token) throw new Error('No token found');
            
            const response = await fetch(`${CONFIG.API_URL}/api/users/profile`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) throw new Error('Failed to load user profile');
            
            const user = await response.json();
            this.currentUser = user;
            
            // Load user permissions
            const permResponse = await fetch(`${CONFIG.API_URL}/api/permissions/${user.id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (permResponse.ok) {
                const permissions = await permResponse.json();
                this.permissions = new Map(Object.entries(permissions));
            }
            
            this.logSecurityEvent('permissions_loaded', { userId: user.id });
            
        } catch (error) {
            this.logSecurityEvent('permission_load_failed', { error: error.message });
            this.redirectToLogin();
        }
    }
    
    hasPermission(permission) {
        return this.permissions.get(permission) === true;
    }
    
    requirePermission(permission) {
        if (!this.hasPermission(permission)) {
            this.logSecurityEvent('unauthorized_access_attempt', { 
                permission, 
                userId: this.currentUser?.id 
            });
            throw new Error(`Access denied: ${permission} permission required`);
        }
    }
    
    startSessionMonitoring() {
        // Activity tracking
        ['click', 'keypress', 'mousemove', 'scroll'].forEach(event => {
            document.addEventListener(event, () => {
                this.lastActivity = Date.now();
            }, { passive: true });
        });
        
        // Session timeout check
        setInterval(() => {
            const inactive = Date.now() - this.lastActivity;
            if (inactive > this.sessionTimeout) {
                this.handleSessionTimeout();
            }
        }, 60000); // Check every minute
    }
    
    handleSessionTimeout() {
        this.logSecurityEvent('session_timeout', { userId: this.currentUser?.id });
        alert('Su sesión ha expirado por inactividad. Será redirigido al login.');
        this.logout();
    }
    
    setupCSRFProtection() {
        this.csrfToken = this.generateToken();
        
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
    
    generateToken() {
        return Array.from(crypto.getRandomValues(new Uint8Array(32)))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }
    
    logSecurityEvent(event, data = {}) {
        const securityEvent = {
            timestamp: new Date().toISOString(),
            event,
            data,
            userAgent: navigator.userAgent,
            sessionId: this.getSessionId()
        };
        
        this.securityEvents.push(securityEvent);
        
        if (window.AuditManager) {
            AuditManager.logEvent('security', securityEvent);
        }
        
        if (this.securityEvents.length > 100) {
            this.securityEvents = this.securityEvents.slice(-100);
        }
    }
    
    getSessionId() {
        let sessionId = sessionStorage.getItem('sessionId');
        if (!sessionId) {
            sessionId = this.generateToken();
            sessionStorage.setItem('sessionId', sessionId);
        }
        return sessionId;
    }
    
    logout() {
        this.logSecurityEvent('user_logout', { userId: this.currentUser?.id });
        localStorage.removeItem('token');
        sessionStorage.clear();
        this.redirectToLogin();
    }
    
    redirectToLogin() {
        window.location.href = 'login.html';
    }
}