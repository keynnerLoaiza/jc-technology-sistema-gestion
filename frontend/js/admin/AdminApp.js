// js/admin/AdminApp.js - Main Admin Application
class AdminApp {
    constructor() {
        this.permissionsManager = null;
        this.currentSection = 'permissions';
    }
    
    async initialize() {
        try {
            // Initialize permissions manager
            this.permissionsManager = new PermissionsManager();
            await this.permissionsManager.initialize();
            
            // Setup navigation
            this.setupNavigation();
            
            console.log('Admin app initialized successfully');
            
        } catch (error) {
            console.error('Error initializing admin app:', error);
            // Fallback to basic functionality
            this.initializeFallback();
        }
    }
    
    setupNavigation() {
        const navLinks = document.querySelectorAll('.nav-link[data-section]');
        
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.dataset.section;
                this.navigateToSection(section);
            });
        });
    }
    
    navigateToSection(section) {
        // Hide all sections
        document.querySelectorAll('.admin-section').forEach(el => {
            el.style.display = 'none';
        });
        
        // Show target section
        const sectionElement = document.getElementById(section);
        if (sectionElement) {
            sectionElement.style.display = 'block';
        }
        
        // Update breadcrumb
        const breadcrumb = document.getElementById('current-section');
        if (breadcrumb) {
            const titles = {
                permissions: 'Permisos',
                audit: 'Auditoría',
                system: 'Sistema'
            };
            breadcrumb.textContent = titles[section] || section;
        }
        
        this.currentSection = section;
    }
    
    initializeFallback() {
        // Basic fallback functionality
        const container = document.getElementById('permissions-table-container');
        if (container) {
            container.innerHTML = `
                <div class="error-row">
                    <p>Error cargando el sistema de permisos.</p>
                    <button onclick="window.location.reload()" class="btn-primary">
                        Recargar Página
                    </button>
                </div>
            `;
        }
    }
}