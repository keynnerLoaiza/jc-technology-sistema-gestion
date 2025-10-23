# 🗄️ MODIFICACIONES REQUERIDAS EN BASE DE DATOS

## 📋 **INSTRUCCIONES PARA EL ADMINISTRADOR DE BD**

### **🆕 PASO 1: CREAR NUEVAS TABLAS**

#### **1.1 Tabla de Asesorías/Consultorías**
```sql
CREATE TABLE `mydb`.`advisory_request` (
  `idadvisory_request` INT NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NULL,
  `advisory_type` ENUM('asesoria', 'consultoria') NOT NULL,
  `requested_date` DATE NOT NULL,
  `requested_time` TIME NOT NULL,
  `duration_minutes` INT DEFAULT 60,
  `status` ENUM('pendiente', 'confirmada', 'en_progreso', 'completada', 'cancelada') DEFAULT 'pendiente',
  `priority` ENUM('baja', 'media', 'alta', 'urgente') DEFAULT 'media',
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `sysuser_idsysuser` INT NOT NULL,
  `assigned_to` INT NULL,
  PRIMARY KEY (`idadvisory_request`),
  CONSTRAINT `fk_advisory_request_sysuser1`
    FOREIGN KEY (`sysuser_idsysuser`) REFERENCES `mydb`.`sysuser` (`idsysuser`),
  CONSTRAINT `fk_advisory_request_assigned`
    FOREIGN KEY (`assigned_to`) REFERENCES `mydb`.`sysuser` (`idsysuser`)
) ENGINE = InnoDB;
```

#### **1.2 Tabla de Eventos de Calendario**
```sql
CREATE TABLE `mydb`.`calendar_events` (
  `idcalendar_events` INT NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NULL,
  `event_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `event_type` ENUM('tarea', 'asesoria', 'consultoria', 'reunion', 'otro') NOT NULL,
  `related_id` INT NULL,
  `status` ENUM('programado', 'en_progreso', 'completado', 'cancelado') DEFAULT 'programado',
  `reminder_minutes` INT DEFAULT 15,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `sysuser_idsysuser` INT NOT NULL,
  PRIMARY KEY (`idcalendar_events`),
  CONSTRAINT `fk_calendar_events_sysuser1`
    FOREIGN KEY (`sysuser_idsysuser`) REFERENCES `mydb`.`sysuser` (`idsysuser`)
) ENGINE = InnoDB;
```

#### **1.3 Tabla de Notificaciones**
```sql
CREATE TABLE `mydb`.`notifications` (
  `idnotifications` INT NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('info', 'warning', 'error', 'success') DEFAULT 'info',
  `related_type` ENUM('tarea', 'proyecto', 'asesoria', 'consultoria') NULL,
  `related_id` INT NULL,
  `is_read` BOOLEAN DEFAULT FALSE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `sysuser_idsysuser` INT NOT NULL,
  PRIMARY KEY (`idnotifications`),
  CONSTRAINT `fk_notifications_sysuser1`
    FOREIGN KEY (`sysuser_idsysuser`) REFERENCES `mydb`.`sysuser` (`idsysuser`)
) ENGINE = InnoDB;
```

### **🔧 PASO 2: MODIFICAR TABLAS EXISTENTES**

#### **2.1 Agregar campos a tabla `project`**
```sql
ALTER TABLE `mydb`.`project` 
ADD COLUMN `projectName` VARCHAR(255) NULL AFTER `idproject`,
ADD COLUMN `priority` ENUM('baja', 'media', 'alta', 'urgente') DEFAULT 'media' AFTER `endDate`,
ADD COLUMN `progress` INT DEFAULT 0 AFTER `priority`,
ADD COLUMN `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER `progress`,
ADD COLUMN `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER `created_at`;
```

#### **2.2 Agregar campos a tabla `task`**
```sql
ALTER TABLE `mydb`.`task` 
ADD COLUMN `title` VARCHAR(255) NULL AFTER `idtask`,
ADD COLUMN `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP AFTER `description`,
ADD COLUMN `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER `created_at`;
```

#### **2.3 Agregar campos a tabla `company`**
```sql
ALTER TABLE `mydb`.`company` 
ADD COLUMN `email` VARCHAR(100) NULL AFTER `companyName`,
ADD COLUMN `phone` VARCHAR(20) NULL AFTER `email`;
```

#### **2.4 Modificar tabla `taskStatus`**
```sql
ALTER TABLE `mydb`.`taskStatus` 
CHANGE COLUMN `description` `statusName` VARCHAR(45) NULL;
```

### **📊 PASO 3: INSERTAR DATOS INICIALES**

#### **3.1 Estados de Tareas**
```sql
INSERT INTO `mydb`.`taskStatus` (`statusName`) VALUES 
('pendiente'), 
('en_progreso'), 
('review'), 
('completada');
```

#### **3.2 Estados de Proyectos**
```sql
INSERT INTO `mydb`.`projectStatus` (`description`) VALUES 
('planning'), 
('active'), 
('on_hold'), 
('completed'), 
('cancelled');
```

#### **3.3 Roles de Usuario**
```sql
INSERT INTO `mydb`.`userRole` (`description`) VALUES 
('admin'), 
('user'), 
('viewer');
```

#### **3.4 Estados de Usuario**
```sql
INSERT INTO `mydb`.`userStatus` (`description`) VALUES 
('active'), 
('inactive'), 
('suspended');
```

#### **3.5 Tipos de Empresa**
```sql
INSERT INTO `mydb`.`companyType` (`descriptioon`) VALUES 
('privada'), 
('publica'), 
('mixta'), 
('ong');
```

#### **3.6 Tipos de Servicio**
```sql
INSERT INTO `mydb`.`serviceType` (`description`) VALUES 
('asesoria'), 
('consultoria'), 
('desarrollo'), 
('soporte');
```

### **🔍 PASO 4: VERIFICAR MODIFICACIONES**

#### **4.1 Verificar nuevas tablas**
```sql
SHOW TABLES LIKE '%advisory%';
SHOW TABLES LIKE '%calendar%';
SHOW TABLES LIKE '%notifications%';
```

#### **4.2 Verificar nuevos campos**
```sql
DESCRIBE `mydb`.`project`;
DESCRIBE `mydb`.`task`;
DESCRIBE `mydb`.`company`;
DESCRIBE `mydb`.`taskStatus`;
```

#### **4.3 Verificar datos iniciales**
```sql
SELECT * FROM `mydb`.`taskStatus`;
SELECT * FROM `mydb`.`projectStatus`;
SELECT * FROM `mydb`.`userRole`;
SELECT * FROM `mydb`.`userStatus`;
```

---

## ⚠️ **NOTAS IMPORTANTES**

1. **Ejecutar en orden**: Seguir el orden de los pasos para evitar errores de dependencias
2. **Backup**: Hacer respaldo de la base de datos antes de ejecutar
3. **Permisos**: Verificar que el usuario `automat` tenga permisos sobre las nuevas tablas
4. **Validación**: Probar cada paso antes de continuar al siguiente

---

## 📞 **CONTACTO**

Si hay algún error durante la ejecución, contactar al equipo de desarrollo con:
- El paso específico donde ocurrió el error
- El mensaje de error completo
- Captura de pantalla si es necesario

---

**Fecha:** Enero 2025  
**Versión:** 1.0  
**Estado:** Pendiente de ejecución