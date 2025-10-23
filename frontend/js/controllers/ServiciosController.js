class ServiciosController {
    constructor(servicioModel) {
        this.servicioModel = servicioModel;
    }

    inicializar() {
        this.renderizar();
        this.configurarEventos();
    }

    renderizar() {
        const container = document.getElementById('servicios');
        container.innerHTML = `
            <h1>Gestión de Servicios</h1>

            <div class="table-container">
                <table id="tablaSolicitudes">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Tipo</th>
                            <th>Fecha</th>
                            <th>Hora</th>
                            <th>Estado</th>
                            <th>Registrado el</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${this.renderSolicitudes()}
                    </tbody>
                </table>
            </div>

            <div class="servicio-card">
                <h3>Solicitar Asesoría</h3>
                <p>Selecciona fecha, hora y tema de tu asesoría. Adjunta una descripción breve de tu necesidad.</p>
                <button onclick="abrirModalAsesoria()">Solicitar</button>
            </div>

            <div class="servicio-card">
                <h3>Solicitar Consultoría</h3>
                <p>Adjunta documentos necesarios y genera un número de seguimiento automático para tu solicitud.</p>
                <button onclick="abrirModalConsultoria()">Solicitar</button>
            </div>

            <!-- Modal Solicitar Asesoría -->
            <div id="modal-asesoria" class="modal">
                <div class="modal-content">
                    <span class="close" onclick="cerrarModalAsesoria()">&times;</span>
                    <h2>Solicitar Asesoría</h2>
                    <form id="formAsesoria">
                        <input type="date" id="fechaAsesoria" required>
                        <input type="time" id="horaAsesoria" required>
                        <input type="text" id="temaAsesoria" placeholder="Tema" required>
                        <textarea id="descripcionAsesoria" placeholder="Descripción" required></textarea>
                        <button type="submit">Enviar</button>
                    </form>
                </div>
            </div>

            <!-- Modal Solicitar Consultoría -->
            <div id="modal-consultoria" class="modal">
                <div class="modal-content">
                    <span class="close" onclick="cerrarModalConsultoria()">&times;</span>
                    <h2>Solicitar Consultoría</h2>
                    <form id="formConsultoria">
                        <input type="date" id="fechaConsultoria" required>
                        <input type="time" id="horaConsultoria" required>
                        <input type="text" id="documentosConsultoria" placeholder="Documentos necesarios" required>
                        <button type="submit">Enviar</button>
                    </form>
                </div>
            </div>
        `;
    }

    renderSolicitudes() {
        const solicitudes = this.servicioModel.obtenerTodas();
        if (solicitudes.length === 0) {
            return '<tr><td colspan="6" style="text-align:center;">No hay solicitudes registradas</td></tr>';
        }
        
        return solicitudes.map(s => `
            <tr>
                <td>${s.id}</td>
                <td>${s.tipo}</td>
                <td>${s.fecha}</td>
                <td>${s.hora}</td>
                <td>${s.estado}</td>
                <td>${s.registradoEl}</td>
            </tr>
        `).join('');
    }

    configurarEventos() {
        // Formulario de asesoría
        const formAsesoria = document.getElementById('formAsesoria');
        if (formAsesoria) {
            formAsesoria.addEventListener('submit', (e) => {
                e.preventDefault();
                this.crearAsesoria();
            });
        }

        // Formulario de consultoría
        const formConsultoria = document.getElementById('formConsultoria');
        if (formConsultoria) {
            formConsultoria.addEventListener('submit', (e) => {
                e.preventDefault();
                this.crearConsultoria();
            });
        }

        // Funciones globales para modales
        window.abrirModalAsesoria = () => {
            document.getElementById('modal-asesoria').style.display = 'flex';
        };

        window.cerrarModalAsesoria = () => {
            document.getElementById('modal-asesoria').style.display = 'none';
        };

        window.abrirModalConsultoria = () => {
            document.getElementById('modal-consultoria').style.display = 'flex';
        };

        window.cerrarModalConsultoria = () => {
            document.getElementById('modal-consultoria').style.display = 'none';
        };
    }

    crearAsesoria() {
        const fecha = document.getElementById('fechaAsesoria').value;
        const hora = document.getElementById('horaAsesoria').value;
        const tema = document.getElementById('temaAsesoria').value;
        const descripcion = document.getElementById('descripcionAsesoria').value;

        const nuevaSolicitud = this.servicioModel.agregar({
            tipo: 'Asesoría',
            fecha,
            hora,
            tema,
            descripcion
        });

        this.actualizarTabla();
        document.getElementById('formAsesoria').reset();
        window.cerrarModalAsesoria();
        alert(`Asesoría solicitada exitosamente. ID: ${nuevaSolicitud.id}`);
    }

    crearConsultoria() {
        const fecha = document.getElementById('fechaConsultoria').value;
        const hora = document.getElementById('horaConsultoria').value;
        const documentos = document.getElementById('documentosConsultoria').value;

        const nuevaSolicitud = this.servicioModel.agregar({
            tipo: 'Consultoría',
            fecha,
            hora,
            documentos
        });

        this.actualizarTabla();
        document.getElementById('formConsultoria').reset();
        window.cerrarModalConsultoria();
        alert(`Consultoría solicitada exitosamente. ID: ${nuevaSolicitud.id}`);
    }

    actualizarTabla() {
        const tbody = document.querySelector('#tablaSolicitudes tbody');
        if (tbody) {
            tbody.innerHTML = this.renderSolicitudes();
        }
    }
}