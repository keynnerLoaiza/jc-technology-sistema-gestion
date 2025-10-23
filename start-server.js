// start-server.js - Script de inicio simplificado para debugging
console.log('🚀 Iniciando servidor J&C Technology...');

try {
    // Cargar variables de entorno
    require('dotenv').config();
    console.log('✅ Variables de entorno cargadas');

    // Verificar dependencias críticas
    const express = require('express');
    const cors = require('cors');
    console.log('✅ Dependencias básicas cargadas');

    const app = express();
    const PORT = process.env.PORT || 3001;

    // Configuración básica
    app.use(cors({
        origin: ['http://localhost:5500', 'http://127.0.0.1:5500'],
        credentials: true
    }));
    app.use(express.json());
    console.log('✅ Middleware básico configurado');

    // Ruta de prueba
    app.get('/', (req, res) => {
        res.json({ 
            message: 'J&C Technology Backend funcionando',
            timestamp: new Date().toISOString(),
            status: 'OK'
        });
    });

    // Ruta de login básica para pruebas
    app.post('/api/auth/login', (req, res) => {
        const { username, password } = req.body;
        
        if ((username === 'admin' && password === 'admin123') || 
            (username === 'user' && password === 'user123')) {
            
            res.json({
                success: true,
                token: 'mock_token_' + Date.now(),
                user: {
                    id: 1,
                    username: username,
                    nombre: username === 'admin' ? 'Administrador' : 'Usuario',
                    email: `${username}@jctechnology.com`,
                    rol: username === 'admin' ? 'admin' : 'user'
                }
            });
        } else {
            res.status(401).json({
                success: false,
                msg: 'Credenciales incorrectas'
            });
        }
    });

    // Iniciar servidor
    const server = app.listen(PORT, () => {
        console.log(`✅ Servidor iniciado exitosamente en puerto ${PORT}`);
        console.log(`🌐 Accede en: http://localhost:${PORT}`);
        console.log('📝 Logs del servidor:');
        console.log('-------------------');
    });

    // Manejo de errores del servidor
    server.on('error', (error) => {
        console.error('❌ Error del servidor:', error.message);
        if (error.code === 'EADDRINUSE') {
            console.error(`💡 El puerto ${PORT} ya está en uso. Intenta con otro puerto.`);
        }
        process.exit(1);
    });

    // Manejo de cierre graceful
    process.on('SIGINT', () => {
        console.log('\n🛑 Cerrando servidor...');
        server.close(() => {
            console.log('✅ Servidor cerrado correctamente');
            process.exit(0);
        });
    });

} catch (error) {
    console.error('❌ Error crítico al iniciar servidor:');
    console.error('Mensaje:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
}