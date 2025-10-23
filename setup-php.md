# Configuración del Gateway PHP

## Pasos para configurar el gateway PHP:

### 1. Instalar servidor web local
Necesitas un servidor web que ejecute PHP. Opciones:

**XAMPP (Recomendado):**
- Descargar de: https://www.apachefriends.org/
- Instalar y iniciar Apache + MySQL
- Copiar `db_connection.php` a `C:\xampp\htdocs\integrador\`

**WAMP:**
- Descargar de: https://www.wampserver.com/
- Copiar archivo a `C:\wamp64\www\integrador\`

### 2. Configurar la URL en Node.js
Editar `backend/config/phpDataService.js` línea 6:

```javascript
// Para XAMPP:
this.phpUrl = 'http://localhost/integrador/db_connection.php';

// Para WAMP:
this.phpUrl = 'http://localhost/integrador/db_connection.php';

// Para servidor personalizado:
this.phpUrl = 'http://localhost:8080/integrador/db_connection.php';
```

### 3. Probar la conexión
```bash
# Iniciar el servidor Node.js
npm start

# En otra terminal, probar el endpoint PHP:
curl http://localhost/integrador/db_connection.php?action=test
```

### 4. Estructura de archivos
```
C:\xampp\htdocs\integrador\
└── db_connection.php

C:\tu-proyecto\integrador\
├── backend/config/phpDataService.js
└── backend/config/dataService.js (modificado)
```

## Ventajas de esta arquitectura:

1. **Centralización**: Todas las consultas pasan por un solo archivo PHP
2. **Seguridad**: Un solo punto de acceso a la base de datos
3. **Mantenimiento**: Fácil modificar consultas en un solo lugar
4. **Fallback**: Si PHP falla, usa conexión directa Node.js → MySQL
5. **Flexibilidad**: Puedes agregar validaciones, logs, cache en PHP

## Flujo de datos:
```
Frontend → Node.js → PHP Gateway → MySQL Universidad
                 ↓ (si falla)
                 → Conexión directa MySQL
                 ↓ (si falla)  
                 → Mock Data
```