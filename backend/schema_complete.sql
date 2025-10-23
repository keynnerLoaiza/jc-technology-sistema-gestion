-- Schema Completo para J&C Technology - Basado en Modelo ER Final
-- Ejecutar después del schema básico existente

USE integrador_mysql;

-- 1. TABLA COMPANY (CRÍTICA)
CREATE TABLE IF NOT EXISTS company (
  idcompany INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  address TEXT,
  status ENUM('active', 'inactive') DEFAULT 'active',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. TABLA TASKS COMPLETA (CRÍTICA)
CREATE TABLE IF NOT EXISTS tasks (
  idtask INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('pending', 'in_progress', 'completed') DEFAULT 'pending',
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  assignedTo INT,
  projectId INT,
  dueDate DATE,
  createdBy INT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (assignedTo) REFERENCES sysuser(idsysuser) ON DELETE SET NULL,
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (createdBy) REFERENCES sysuser(idsysuser) ON DELETE SET NULL
);

-- 3. TABLA ADVISORIES (CRÍTICA)
CREATE TABLE IF NOT EXISTS advisories (
  idadvisory INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  type ENUM('advisory', 'audit') NOT NULL,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES sysuser(idsysuser) ON DELETE CASCADE
);

-- 4. TABLA TASK_FILES (CRÍTICA - Para archivos 30MB)
CREATE TABLE IF NOT EXISTS task_files (
  idfile INT AUTO_INCREMENT PRIMARY KEY,
  taskId INT NOT NULL,
  filename VARCHAR(255) NOT NULL,
  originalName VARCHAR(255) NOT NULL,
  filePath VARCHAR(1024) NOT NULL,
  fileSize BIGINT NOT NULL,
  fileType ENUM('context', 'solution') DEFAULT 'context',
  uploadedBy INT,
  uploadedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (taskId) REFERENCES tasks(idtask) ON DELETE CASCADE,
  FOREIGN KEY (uploadedBy) REFERENCES sysuser(idsysuser) ON DELETE SET NULL
);

-- 5. TABLA PROJECT_MEMBERS (IMPORTANTE)
CREATE TABLE IF NOT EXISTS project_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  projectId INT NOT NULL,
  userId INT NOT NULL,
  role ENUM('leader', 'member') DEFAULT 'member',
  joinedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES sysuser(idsysuser) ON DELETE CASCADE,
  UNIQUE KEY unique_project_user (projectId, userId)
);

-- 6. TABLA PERMISSIONS (IMPORTANTE)
CREATE TABLE IF NOT EXISTS permissions (
  idpermission INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  permission VARCHAR(100) NOT NULL,
  granted BOOLEAN DEFAULT TRUE,
  grantedBy INT,
  grantedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES sysuser(idsysuser) ON DELETE CASCADE,
  FOREIGN KEY (grantedBy) REFERENCES sysuser(idsysuser) ON DELETE SET NULL,
  UNIQUE KEY unique_user_permission (userId, permission)
);

-- 7. TABLA NOTIFICATIONS (OPCIONAL)
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  type ENUM('info', 'warning', 'error', 'success') DEFAULT 'info',
  isRead BOOLEAN DEFAULT FALSE,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES sysuser(idsysuser) ON DELETE CASCADE
);

-- 8. TABLA AUDIT_LOG (OPCIONAL)
CREATE TABLE IF NOT EXISTS audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT,
  action VARCHAR(100) NOT NULL,
  tableName VARCHAR(100),
  recordId INT,
  oldValues JSON,
  newValues JSON,
  ipAddress VARCHAR(45),
  userAgent TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES sysuser(idsysuser) ON DELETE SET NULL,
  INDEX idx_user_action (userId, action),
  INDEX idx_table_record (tableName, recordId),
  INDEX idx_created_at (createdAt)
);

-- MODIFICACIONES A TABLAS EXISTENTES

-- Mejorar tabla PROJECTS
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS clientId INT,
ADD COLUMN IF NOT EXISTS leaderId INT,
ADD COLUMN IF NOT EXISTS budget DECIMAL(15,2),
ADD COLUMN IF NOT EXISTS priority ENUM('low', 'medium', 'high', 'critical') DEFAULT 'medium',
ADD COLUMN IF NOT EXISTS createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN IF NOT EXISTS updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Agregar foreign keys a projects (solo si las columnas no tienen FK)
ALTER TABLE projects 
ADD CONSTRAINT fk_projects_client 
FOREIGN KEY (clientId) REFERENCES company(idcompany) ON DELETE SET NULL;

ALTER TABLE projects 
ADD CONSTRAINT fk_projects_leader 
FOREIGN KEY (leaderId) REFERENCES sysuser(idsysuser) ON DELETE SET NULL;

-- Mejorar tabla SYSUSER
ALTER TABLE sysuser 
ADD COLUMN IF NOT EXISTS firstName VARCHAR(100),
ADD COLUMN IF NOT EXISTS lastName VARCHAR(100),
ADD COLUMN IF NOT EXISTS phone VARCHAR(50),
ADD COLUMN IF NOT EXISTS isActive BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- DATOS INICIALES

-- Insertar roles básicos
INSERT IGNORE INTO userRole (iduserRole, description) VALUES 
(1, 'Administrador'),
(2, 'Líder de Proyecto'),
(3, 'Usuario');

-- Insertar estados de usuario
INSERT IGNORE INTO userStatus (iduserStatus, description) VALUES 
(1, 'Activo'),
(2, 'Inactivo'),
(3, 'Suspendido');

-- Insertar empresas de ejemplo
INSERT IGNORE INTO company (idcompany, name, email, phone, address) VALUES 
(1, 'Empresa ABC S.A.S', 'contacto@abc.com', '123-456-7890', 'Calle 123 #45-67'),
(2, 'Corporación XYZ', 'info@xyz.com', '098-765-4321', 'Avenida 456 #78-90'),
(3, 'Startup Innovadora', 'hello@startup.com', '555-123-4567', 'Carrera 789 #12-34'),
(4, 'Gobierno Municipal', 'alcaldia@gobierno.gov', '111-222-3333', 'Plaza Principal'),
(5, 'Universidad Nacional', 'admin@universidad.edu', '444-555-6666', 'Campus Universitario');

-- Insertar usuario administrador si no existe
INSERT IGNORE INTO sysuser (idsysuser, username, email, password, firstName, lastName, userRole_iduserRole, userStatus_iduserStatus) 
VALUES (1, 'admin', 'admin@jctechnology.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj6hsxq9w5KS', 'Administrador', 'Sistema', 1, 1);

-- Insertar permisos básicos para admin
INSERT IGNORE INTO permissions (userId, permission, grantedBy) VALUES 
(1, 'view_all_services', 1),
(1, 'manage_services', 1),
(1, 'create_projects', 1),
(1, 'edit_projects', 1),
(1, 'delete_projects', 1),
(1, 'manage_tasks', 1),
(1, 'manage_documents', 1),
(1, 'admin_panel', 1);

-- Crear índices para optimización
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(projectId);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assignedTo);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_advisories_user ON advisories(userId);
CREATE INDEX IF NOT EXISTS idx_advisories_date ON advisories(date);
CREATE INDEX IF NOT EXISTS idx_task_files_task ON task_files(taskId);
CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(projectId);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(userId);
CREATE INDEX IF NOT EXISTS idx_permissions_user ON permissions(userId);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(userId);

COMMIT;