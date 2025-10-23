// test-local.js - Script para probar funcionalidad local
const http = require('http');

async function testEndpoint(path, description) {
    return new Promise((resolve) => {
        const options = {
            hostname: 'localhost',
            port: 3001,
            path: path,
            method: 'GET'
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    console.log(`✅ ${description}: OK`);
                    console.log(`   Status: ${parsed.status || 'OK'}`);
                    if (parsed.database) console.log(`   Database: ${parsed.database}`);
                    resolve(true);
                } catch (error) {
                    console.log(`❌ ${description}: Error parsing response`);
                    console.log(`   Raw: ${data}`);
                    resolve(false);
                }
            });
        });

        req.on('error', (error) => {
            console.log(`❌ ${description}: ${error.message}`);
            resolve(false);
        });

        req.setTimeout(5000, () => {
            console.log(`⏰ ${description}: Timeout`);
            req.destroy();
            resolve(false);
        });

        req.end();
    });
}

async function runTests() {
    console.log('🧪 Probando funcionalidad local de J&C Technology...\n');

    const tests = [
        ['/test', 'Test endpoint'],
        ['/api/projects', 'Projects API'],
        ['/api/users', 'Users API'],
        ['/api/tasks', 'Tasks API'],
        ['/api/companies', 'Companies API']
    ];

    let passed = 0;
    for (const [path, description] of tests) {
        const result = await testEndpoint(path, description);
        if (result) passed++;
        await new Promise(resolve => setTimeout(resolve, 100)); // Small delay
    }

    console.log(`\n📊 Resultados: ${passed}/${tests.length} tests pasaron`);
    
    if (passed === tests.length) {
        console.log('🎉 ¡Todos los tests pasaron! La aplicación está funcionando correctamente.');
        console.log('🌐 Puedes abrir frontend/dashboard.html en tu navegador');
    } else {
        console.log('⚠️  Algunos tests fallaron. Revisa la configuración del servidor.');
    }
}

// Verificar si el servidor está corriendo
console.log('🔍 Verificando servidor en http://localhost:3001...');
runTests().catch(console.error);