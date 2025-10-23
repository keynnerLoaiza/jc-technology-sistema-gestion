# J&C Technology - Sistema Integrado de Gestión

## Descripción

Sistema web integrado que fusiona dos proyectos de gestión empresarial, optimizando la estructura, funcionalidad y diseño. Implementa un patrón Modelo-Vista-Controlador tanto en backend como frontend, con autenticación robusta, control de acceso basado en roles (RBAC) y integración con API externa.

## Características Principales

### 🔐 Autenticación y Seguridad
- Sistema de autenticación JWT con sesiones únicas
- Control de acceso basado en roles (RBAC)
- Detección de inicios de sesión inusuales por geolocalización
- Notificaciones de seguridad por email
- Gestión segura de contraseñas con bcrypt

### 📊 Gestión de Proyectos
- CRUD completo de proyectos
- Sistema de tareas con seguimiento de progreso
- Gestión documental con carga de archivos
- Métricas y gráficos de avance
- Filtros y búsqueda avanzada

### 🛠️ Servicios
- Solicitud de asesorías y consultorías
- Sistema de seguimiento con números únicos
- Estados: pendiente, en proceso, resuelto
- Gestión de documentos adjuntos

### 👥 Gestión de Usuarios
- Registro y administración de usuarios
- Perfiles personalizables
- Estadísticas personales
- Historial de actividades

## Arquitectura

### Backend (Node.js + Express)
```
backend/
├── config/
│   ├── apiService.js      # Servicio para API externa
│   └── db.js             # Configuración MySQL local
├── models/               # Modelos de datos
│   ├── UserModel.js
│   ├── ProjectModel.js
│   ├── ServiceModel.js
│   └── PermissionModel.js
├── controllers/          # Lógica de negocio
│   ├── authController.js
│   ├── userController.js
│   ├── proyectController.js
│   ├── serviceController.js
│   └── permissionsController.js
├── routes/              # Definición de rutas
├── middleware/          # Middlewares personalizados
└── uploads/            # Archivos subidos
```

### Frontend (Vanilla JS + MVC)
```
frontend/
├── js/
│   ├── models/          # Modelos del frontend
│   │   ├── ApiModel.js
│   │   └── ProjectModel.js
│   ├── controllers/     # Controladores del frontend
│   │   └── ProjectController.js
│   ├── views/          # Vistas (futuro)
│   └── dashboard.js    # Funcionalidad legacy
├── css/
└── *.html             # Páginas principales
```

## Instalación y Configuración

### Prerrequisitos
- Node.js 16+
- Acceso a la base de datos Universidad: `10.154.12.186:3306`

### Instalación

1. **Clonar el repositorio**
```bash
git clone <repository-url>
cd integrador
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**
```bash
cp .env.example .env
# Editar .env con tus configuraciones
```

4. **Verificar conexión a universidad**
```bash
# La aplicación se conecta automáticamente a la universidad
# No requiere configuración local de MySQL
```

### Configuración del .env

```env
# Universidad Database - ÚNICA FUENTE DE DATOS
DB_HOST=10.154.12.186
DB_PORT=3306
DB_USER=automat
DB_PASS=oki31xdc!#automat
DB_NAME=mydb

# Seguridad
JWT_SECRET=tu_clave_secreta_muy_fuerte

# Servidor
PORT=3001
CORS_ORIGIN=http://localhost:5500,http://127.0.0.1:5500

# Sistema Universidad ÚNICAMENTE
USE_UNIVERSITY_DB=true
```

## Uso

### Iniciar el servidor
```bash
npm start
# o para desarrollo
npm run dev
```

### Acceder a la aplicación
1. Abrir `frontend/login.html` en un servidor web local
2. Usar credenciales de prueba o registrar nuevo usuario
3. Navegar por el dashboard

### Usuarios por defecto
- **Admin**: `admin` / `admin123`
- **Usuario**: `user` / `user123`

## API Endpoints

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/logout` - Cerrar sesión
- `POST /api/auth/change-password` - Cambiar contraseña

### Usuarios
- `GET /api/users` - Listar usuarios
- `POST /api/users` - Crear usuario
- `GET /api/users/profile` - Perfil del usuario actual
- `PUT /api/users/:id` - Actualizar usuario

### Proyectos
- `GET /api/projects` - Listar proyectos
- `POST /api/projects` - Crear proyecto
- `GET /api/projects/:id` - Obtener proyecto
- `PUT /api/projects/:id` - Actualizar proyecto
- `DELETE /api/projects/:id` - Eliminar proyecto

### Servicios
- `GET /api/services` - Listar servicios
- `POST /api/services` - Crear servicio
- `POST /api/services/consultancy` - Solicitar consultoría
- `POST /api/services/advising` - Solicitar asesoría

### Permisos
- `GET /api/permissions/:userId` - Obtener permisos de usuario
- `POST /api/permissions/:userId` - Establecer permiso de usuario

## Características de Seguridad

### Autenticación
- Tokens JWT con expiración
- Sesiones únicas (un dispositivo por usuario)
- Invalidación automática al cambiar contraseña

### Autorización
- Sistema RBAC con permisos granulares
- Middleware de verificación de permisos
- Fallback a permisos locales si API falla

### Seguridad Adicional
- Detección de ubicación inusual
- Alertas por email en eventos de seguridad
- Validación de entrada en backend
- Protección CORS configurada

## Desarrollo

### Estructura de Permisos
```javascript
// Permisos disponibles
const permissions = {
  'view_all_services': 'Ver todos los servicios',
  'manage_services': 'Gestionar servicios',
  'create_projects': 'Crear proyectos',
  'edit_projects': 'Editar proyectos',
  'delete_projects': 'Eliminar proyectos',
  'manage_tasks': 'Gestionar tareas',
  'manage_documents': 'Gestionar documentos',
  'admin_panel': 'Acceso al panel de administración'
};
```

### Agregar Nuevas Funcionalidades

1. **Backend**: Crear modelo, controlador y rutas
2. **Frontend**: Crear modelo y controlador MVC
3. **Permisos**: Definir permisos necesarios
4. **Documentación**: Actualizar README y API docs

### Testing
```bash
# Ejecutar tests (cuando estén implementados)
npm test

# Linting
npm run lint
```

## Migración desde Proyectos Anteriores

### Datos
- Todos los datos se almacenan en la base de datos universidad
- No hay dependencias de bases de datos locales
- Los permisos tienen fallback a archivo JSON local

### Funcionalidades Preservadas
- ✅ Autenticación con base de datos universidad
- ✅ Gestión de proyectos completa
- ✅ Sistema de servicios integrado
- ✅ Interfaz de usuario optimizada
- ✅ Control de permisos con fallback local

## Troubleshooting

### Problemas Comunes

1. **Error de conexión a universidad**
   - Verificar que `DB_HOST` esté correcta (10.154.12.186)
   - Comprobar conectividad de red
   - Verificar credenciales de usuario 'automat'

2. **Problemas de autenticación**
   - Verificar `JWT_SECRET` en .env
   - Limpiar localStorage del navegador
   - Revisar logs del servidor

3. **Permisos no funcionan**
   - Verificar que el usuario tenga rol asignado
   - Comprobar archivo `data/permissions.json`
   - Revisar middleware de permisos

### Logs
Los logs se muestran en consola del servidor. Para debugging:
```bash
DEBUG=* npm start
```

## Contribución

1. Fork del repositorio
2. Crear rama feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit cambios (`git commit -am 'Agregar nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

## Licencia

Este proyecto es privado y pertenece a J&C Technology.

## Contacto

- **Desarrollador**: [Tu nombre]
- **Email**: [tu-email@ejemplo.com]
- **Proyecto**: Integrador - Quinto Semestre

---

**Versión**: 2.0.0  
**Última actualización**: Enero 2025