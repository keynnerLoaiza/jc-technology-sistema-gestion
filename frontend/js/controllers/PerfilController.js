class PerfilController {
    constructor(usuarioModel) {
        this.usuarioModel = usuarioModel;
    }

    inicializar() {
        this.renderizar();
        this.configurarEventos();
    }

    renderizar() {
        const container = document.getElementById('perfil');
        container.innerHTML = `
            <h1>Mi Perfil</h1>
            
            <div class="perfil-header">
                <div class="perfil-avatar"></div>
                <div class="perfil-info">
                    <h2>Usuario Actual</h2>
                    <p>usuario@jctechnology.com</p>
                    <p>Desarrollador</p>
                </div>
            </div>

            <div class="perfil-section">
                <h3>Información Personal</h3>
                <div class="perfil-form">
                    <div class="form-row">
                        <div class="form-field">
                            <label>Nombre Completo</label>
                            <input type="text" value="Usuario Actual" id="nombreCompleto">
                        </div>
                        <div class="form-field">
                            <label>Teléfono</label>
                            <input type="text" value="300 1234567" id="telefono">
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-field">
                            <label>Correo electrónico</label>
                            <input type="email" value="usuario@jctechnology.com" id="email">
                        </div>
                        <div class="form-field">
                            <label>Ubicación</label>
                            <input type="text" value="Bucaramanga" readonly>
                        </div>
                    </div>
                </div>
            </div>

            <div class="perfil-section">
                <h3>Seguridad</h3>
                <button class="security-btn" onclick="abrirModalPassword()">Cambiar contraseña</button>
            </div>

            <div class="perfil-section">
                <h3>Estadísticas personales</h3>
                <div class="stats-grid">
                    <div class="stat-card">
                        <h4>Proyectos completados</h4>
                        <div class="stat-number">7</div>
                    </div>
                    <div class="stat-card">
                        <h4>Eventos asistidos</h4>
                        <div class="stat-number">13</div>
                    </div>
                    <div class="stat-card">
                        <h4>Contribuciones</h4>
                        <div class="stat-number">2</div>
                    </div>
                </div>
            </div>

            <!-- Modal Cambiar Contraseña -->
            <div id="modal-pass" class="modal" style="display:none;">
                <div class="modal-content">
                    <span class="close" onclick="cerrarModalPassword()">&times;</span>
                    <h2>Cambiar Contraseña</h2>
                    <div class="perfil-form">
                        <div class="form-field">
                            <label>Contraseña actual</label>
                            <input type="password" id="current-pass">
                        </div>
                        <div class="form-field">
                            <label>Nueva contraseña</label>
                            <input type="password" id="new-pass">
                        </div>
                        <div class="form-field">
                            <label>Confirmar nueva contraseña</label>
                            <input type="password" id="confirm-pass">
                        </div>
                        <button class="security-btn" onclick="cambiarContraseña()">Guardar cambios</button>
                    </div>
                </div>
            </div>
        `;
    }

    configurarEventos() {
        // Funciones globales para modales
        window.abrirModalPassword = () => {
            document.getElementById('modal-pass').style.display = 'flex';
        };

        window.cerrarModalPassword = () => {
            document.getElementById('modal-pass').style.display = 'none';
        };

        window.cambiarContraseña = () => {
            const current = document.getElementById('current-pass').value;
            const nuevo = document.getElementById('new-pass').value;
            const confirm = document.getElementById('confirm-pass').value;

            if (!current || !nuevo || !confirm) {
                alert('Por favor completa todos los campos.');
                return;
            }

            if (nuevo.length < 8) {
                alert('La nueva contraseña debe tener al menos 8 caracteres.');
                return;
            }

            if (nuevo !== confirm) {
                alert('La nueva contraseña y la confirmación no coinciden.');
                return;
            }

            if (nuevo === current) {
                alert('No puedes reutilizar tu contraseña actual.');
                return;
            }

            alert('Contraseña cambiada exitosamente!');
            window.cerrarModalPassword();
            
            // Limpiar campos
            document.getElementById('current-pass').value = '';
            document.getElementById('new-pass').value = '';
            document.getElementById('confirm-pass').value = '';
        };
    }
}