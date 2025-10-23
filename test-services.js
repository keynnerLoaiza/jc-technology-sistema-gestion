// test-services.js - Prueba rápida de servicios
const http = require('http');

function testServicesEndpoint() {
    const options = {
        hostname: 'localhost',
        port: 3001,
        path: '/api/services',
        method: 'GET',
        headers: {
            'Authorization': 'Bearer test-token'
        }
    };

    const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
            data += chunk;
        });
        res.on('end', () => {
            console.log('📋 Respuesta de /api/services:');
            console.log('Status:', res.statusCode);
            try {
                const parsed = JSON.parse(data);
                console.log('Data:', JSON.stringify(parsed, null, 2));
            } catch (error) {
                console.log('Raw:', data);
            }
        });
    });

    req.on('error', (error) => {
        console.error('❌ Error:', error.message);
    });

    req.end();
}

console.log('🧪 Probando endpoint de servicios...');
testServicesEndpoint();