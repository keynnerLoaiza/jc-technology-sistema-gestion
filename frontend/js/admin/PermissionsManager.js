// js/admin/PermissionsManager.js - Modular Permissions Management
class PermissionsManager {
    constructor() {
        this.users = [];
        this.permissions = [];
        this.filteredUsers = [];
        this.selectedUsers = new Set();
        this.container = null;
        this.isLoading = false;
    }
    
    async initialize() {
        this.container = document.getElementById('permissions-table-container');
        await this.loadPermissionDefinitions();
        await this.loadUsers();
        this.setupEventListeners();
        this.render();
    }
    
    async loadPermissionDefinitions() {
        this.permissions = [
            { key: 'projects.create', label: 'Crear proyectos', category: 'Proyectos' },
            { key: 'projects.edit', label: 'Editar proyectos', category: 'Proyectos' },
            { key: 'projects.delete', label: 'Eliminar proyectos', category: 'Proyectos' },
            { key: 'tasks.manage', label: 'Gestionar tareas', category: 'Tareas' },
            { key: 'users.view', label: 'Ver usuarios', category: 'Usuarios' },
            { key: 'users.manage', label: 'Gestionar usuarios', category: 'Usuarios' },
            { key: 'services.manage', label: 'Gestionar servicios', category: 'Servicios' },
            { key: 'reports.view', label: 'Ver reportes', category: 'Reportes' },
            { key: 'admin.panel', label: 'Panel de administración', category: 'Sistema' }
        ];
    }
    
    async loadUsers() {
        this.setLoading(true);
        
        try {
            const response = await fetch(`${CONFIG.API_URL}/api/users`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            
            if (!response.ok) throw new Error('Error cargando usuarios');
            
            const users = await response.json();
            
            // Load permissions for each user
            for (const user of users) {
                user.permissions = await this.loadUserPermissions(user.id || user.idsysuser);
            }
            
            this.users = users;
            this.filteredUsers = [...users];
            
            AuditManager.getInstance().logEvent('admin', 'users_loaded', {
                count: users.length
            });
            
        } catch (error) {
            console.error('Error loading users:', error);
            NotificationManager.getInstance().error('Error cargando usuarios');
            this.users = [];
            this.filteredUsers = [];
        } finally {
            this.setLoading(false);
        }
    }
    
    async loadUserPermissions(userId) {
        try {
            const response = await fetch(`${CONFIG.API_URL}/api/permissions/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            
            if (response.ok) {
                return await response.json();
            }
            
            return {};
        } catch (error) {
            console.warn(`Error loading permissions for user ${userId}:`, error);
            return {};
        }
    }
    
    async updateUserPermission(userId, permission, enabled) {
        try {
            const response = await fetch(`${CONFIG.API_URL}/api/permissions/${userId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({ feature: permission, enabled })
            });
            
            if (!response.ok) {
                throw new Error('Error actualizando permiso');
            }
            
            // Update local data
            const user = this.users.find(u => (u.id || u.idsysuser) === userId);
            if (user) {
                user.permissions[permission] = enabled;
            }
            
            // Log the change
            AuditManager.getInstance().logEvent('admin', 'permission_changed', {
                userId,
                permission,
                enabled,
                changedBy: SecurityManager.getInstance().currentUser?.id
            });
            
            NotificationManager.getInstance().success(
                `Permiso ${enabled ? 'habilitado' : 'deshabilitado'} correctamente`
            );
            
            return true;
            
        } catch (error) {
            console.error('Error updating permission:', error);
            NotificationManager.getInstance().error('Error actualizando permiso');
            return false;
        }
    }
    
    setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('user-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterUsers(e.target.value);
            });
        }
        
        // Role filter
        const roleFilter = document.getElementById('role-filter');
        if (roleFilter) {
            roleFilter.addEventListener('change', (e) => {
                this.filterByRole(e.target.value);
            });
        }
        
        // Bulk actions
        const selectAllBtn = document.getElementById('select-all');
        const bulkEnableBtn = document.getElementById('bulk-enable');
        const bulkDisableBtn = document.getElementById('bulk-disable');
        
        if (selectAllBtn) {
            selectAllBtn.addEventListener('click', () => this.toggleSelectAll());
        }
        
        if (bulkEnableBtn) {
            bulkEnableBtn.addEventListener('click', () => this.bulkUpdatePermissions(true));
        }
        
        if (bulkDisableBtn) {
            bulkDisableBtn.addEventListener('click', () => this.bulkUpdatePermissions(false));
        }
        
        // Refresh button
        const refreshBtn = document.getElementById('refresh-btn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => this.refresh());
        }
        
        // Export button
        const exportBtn = document.getElementById('export-btn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportData());
        }
    }
    
    filterUsers(searchTerm) {
        const term = searchTerm.toLowerCase();
        this.filteredUsers = this.users.filter(user => 
            user.username?.toLowerCase().includes(term) ||
            user.email?.toLowerCase().includes(term) ||
            user.nombre?.toLowerCase().includes(term)
        );
        this.render();
    }
    
    filterByRole(role) {
        if (!role) {
            this.filteredUsers = [...this.users];
        } else {
            this.filteredUsers = this.users.filter(user => user.rol === role);
        }
        this.render();
    }
    
    toggleSelectAll() {
        if (this.selectedUsers.size === this.filteredUsers.length) {
            this.selectedUsers.clear();
        } else {
            this.filteredUsers.forEach(user => {
                this.selectedUsers.add(user.id || user.idsysuser);
            });
        }
        this.updateBulkButtons();
        this.render();
    }
    
    async bulkUpdatePermissions(enabled) {
        if (this.selectedUsers.size === 0) return;
        
        const permission = prompt('Ingrese el permiso a modificar (ej: projects.create):');
        if (!permission) return;
        
        const confirmMsg = `¿${enabled ? 'Habilitar' : 'Deshabilitar'} el permiso "${permission}" para ${this.selectedUsers.size} usuarios?`;
        if (!confirm(confirmMsg)) return;
        
        this.setLoading(true);
        
        let successCount = 0;
        for (const userId of this.selectedUsers) {
            const success = await this.updateUserPermission(userId, permission, enabled);
            if (success) successCount++;
        }
        
        this.setLoading(false);
        this.selectedUsers.clear();
        this.updateBulkButtons();
        this.render();
        
        NotificationManager.getInstance().success(
            `${successCount} permisos actualizados correctamente`
        );
    }
    
    updateBulkButtons() {
        const bulkEnableBtn = document.getElementById('bulk-enable');
        const bulkDisableBtn = document.getElementById('bulk-disable');
        const hasSelection = this.selectedUsers.size > 0;
        
        if (bulkEnableBtn) bulkEnableBtn.disabled = !hasSelection;
        if (bulkDisableBtn) bulkDisableBtn.disabled = !hasSelection;
    }
    
    async refresh() {
        await this.loadUsers();
        this.render();
        NotificationManager.getInstance().success('Datos actualizados');
    }
    
    exportData() {
        const data = this.users.map(user => ({
            username: user.username,
            email: user.email,
            role: user.rol,
            permissions: user.permissions
        }));
        
        const csv = this.convertToCSV(data);
        this.downloadCSV(csv, 'permissions-export.csv');
        
        AuditManager.getInstance().logEvent('admin', 'permissions_exported', {
            userCount: this.users.length
        });
    }
    
    convertToCSV(data) {
        const headers = ['Username', 'Email', 'Role', ...this.permissions.map(p => p.label)];
        const rows = data.map(user => [
            user.username,
            user.email,
            user.role,
            ...this.permissions.map(p => user.permissions[p.key] ? 'Sí' : 'No')
        ]);
        
        return [headers, ...rows].map(row => 
            row.map(cell => `"${cell || ''}"`).join(',')
        ).join('\n');
    }
    
    downloadCSV(csv, filename) {
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        window.URL.revokeObjectURL(url);
    }
    
    setLoading(loading) {
        this.isLoading = loading;
        if (loading) {
            this.container.innerHTML = `
                <div class="loading-row">
                    <div class="loading-spinner-small"></div>
                    Cargando usuarios...
                </div>
            `;
        }
    }
    
    render() {
        if (this.isLoading) return;
        
        if (this.filteredUsers.length === 0) {
            this.container.innerHTML = `
                <div class="error-row">
                    No se encontraron usuarios
                </div>
            `;
            return;
        }
        
        const table = this.createTable();
        this.container.innerHTML = '';
        this.container.appendChild(table);
    }
    
    createTable() {
        const table = document.createElement('table');
        table.className = 'permissions-table';
        table.setAttribute('role', 'table');
        
        // Create header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        
        headerRow.innerHTML = `
            <th><input type="checkbox" id="select-all-checkbox" aria-label="Seleccionar todos"></th>
            <th>Usuario</th>
            <th>Rol</th>
            ${this.permissions.map(p => `<th title="${p.category}">${p.label}</th>`).join('')}
        `;
        
        thead.appendChild(headerRow);
        table.appendChild(thead);
        
        // Create body
        const tbody = document.createElement('tbody');
        
        this.filteredUsers.forEach(user => {
            const row = this.createUserRow(user);
            tbody.appendChild(row);
        });
        
        table.appendChild(tbody);
        
        // Setup select all checkbox
        const selectAllCheckbox = table.querySelector('#select-all-checkbox');
        if (selectAllCheckbox) {
            selectAllCheckbox.addEventListener('change', () => this.toggleSelectAll());
        }
        
        return table;
    }
    
    createUserRow(user) {
        const userId = user.id || user.idsysuser;
        const row = document.createElement('tr');
        
        if (this.selectedUsers.has(userId)) {
            row.classList.add('selected');
        }
        
        row.innerHTML = `
            <td>
                <input type="checkbox" ${this.selectedUsers.has(userId) ? 'checked' : ''} 
                       data-user-id="${userId}" aria-label="Seleccionar usuario">
            </td>
            <td>
                <div class="user-info">
                    <div class="user-avatar">${(user.username || user.nombre || 'U').charAt(0).toUpperCase()}</div>
                    <div class="user-details">
                        <div class="user-name">${user.username || user.nombre || 'Sin nombre'}</div>
                        <div class="user-email">${user.email || 'Sin email'}</div>
                    </div>
                </div>
            </td>
            <td>
                <span class="role-badge role-${(user.rol || 'user').toLowerCase()}">
                    ${user.rol || 'Usuario'}
                </span>
            </td>
            ${this.permissions.map(permission => `
                <td>
                    <label class="permission-toggle">
                        <input type="checkbox" 
                               ${user.permissions[permission.key] ? 'checked' : ''}
                               data-user-id="${userId}"
                               data-permission="${permission.key}"
                               aria-label="${permission.label} para ${user.username}">
                        <span class="toggle-slider"></span>
                    </label>
                </td>
            `).join('')}
        `;
        
        // Setup event listeners for this row
        const userCheckbox = row.querySelector('input[data-user-id]');
        if (userCheckbox && !userCheckbox.dataset.permission) {
            userCheckbox.addEventListener('change', (e) => {
                if (e.target.checked) {
                    this.selectedUsers.add(userId);
                } else {
                    this.selectedUsers.delete(userId);
                }
                this.updateBulkButtons();
                row.classList.toggle('selected', e.target.checked);
            });
        }
        
        // Setup permission toggles
        const permissionToggles = row.querySelectorAll('input[data-permission]');
        permissionToggles.forEach(toggle => {
            toggle.addEventListener('change', async (e) => {
                const permission = e.target.dataset.permission;
                const enabled = e.target.checked;
                
                e.target.disabled = true;
                const success = await this.updateUserPermission(userId, permission, enabled);
                
                if (!success) {
                    e.target.checked = !enabled; // Revert on failure
                }
                
                e.target.disabled = false;
            });
        });
        
        return row;
    }
}