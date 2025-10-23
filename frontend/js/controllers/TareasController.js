class TareasController {
    constructor(tareaModel, usuarioModel, proyectoModel, rolModel) {
        this.tareaModel = tareaModel;
        this.usuarioModel = usuarioModel;
        this.proyectoModel = proyectoModel;
        this.rolModel = rolModel;
    }

    inicializar() {
        this.renderizar();
        this.configurarEventos();
    }

    renderizar() {
        const container = document.getElementById('tareas');
        const tareas = this.tareaModel.obtenerTodas();
        
        container.innerHTML = `
            <h1>Gestión de Tareas</h1>
            
            <div class="perfil-section">
                <h3>Crear Nueva Tarea</h3>
                <form id="formCrearTarea">
                    <div class="form-row">
                        <div class="form-field">
                            <label>Nombre de la Tarea</label>
                            <input type="text" id="nombreTarea" required>
                        </div>
                        <div class="form-field">
                            <label>Proyecto</label>
                            <select id="proyectoTarea" required>
                                <option value="">Seleccionar proyecto...</option>
                                ${this.proyectoModel.obtenerTodos().map(p => 
                                    `<option value="${p.id}">${p.nombre}</option>`
                                ).join('')}
                            </select>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-field">
                            <label>Asignado a</label>
                            <select id="usuarioTarea" required>
                                <option value="">Seleccionar usuario...</option>
                                ${this.usuarioModel.obtenerTodos().map(u => 
                                    `<option value="${u.id}">${u.nombre}</option>`
                                ).join('')}
                            </select>
                        </div>
                        <div class="form-field">
                            <label>Prioridad</label>
                            <select id="prioridadTarea">
                                <option value="baja">Baja</option>
                                <option value="media" selected>Media</option>
                                <option value="alta">Alta</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-field">
                        <label>Descripción</label>
                        <textarea id="descripcionTarea" rows="3"></textarea>
                    </div>
                    <button type="submit" class="btn-agregar">Crear Tarea</button>
                </form>
            </div>

            <div class="perfil-section">
                <h3>Lista de Tareas</h3>
                <div id="listaTareas">
                    ${this.renderTareas(tareas)}
                </div>
            </div>
        `;
    }

    renderTareas(tareas) {
        if (tareas.length === 0) {
            return '<p>No hay tareas registradas.</p>';
        }

        return tareas.map(tarea => {
            const usuario = this.usuarioModel.obtenerPorId(tarea.asignadoA);
            const proyecto = this.proyectoModel.obtenerPorId(tarea.proyectoId);
            
            return `
                <div class="tarea-card" data-estado="${tarea.estado}">
                    <div class="tarea-header">
                        <h4>${tarea.nombre}</h4>
                        <span class="prioridad-badge" style="background-color: ${this.getColorPrioridad(tarea.prioridad)}">${tarea.prioridad || 'media'}</span>
                    </div>
                    <p>${tarea.descripcion || 'Sin descripción'}</p>
                    <div class="tarea-info">
                        <span><strong>Proyecto:</strong> ${proyecto ? proyecto.nombre : 'Sin proyecto'}</span>
                        <span><strong>Asignado a:</strong> ${usuario ? usuario.nombre : 'Sin asignar'}</span>
                        <span><strong>Creado:</strong> ${new Date(tarea.fechaCreacion).toLocaleDateString()}</span>
                    </div>
                    <div class="tarea-acciones">
                        <select class="tarea-estado-select" onchange="cambiarEstadoTarea(${tarea.id}, this.value)">
                            <option value="pendiente" ${tarea.estado === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                            <option value="en_progreso" ${tarea.estado === 'en_progreso' ? 'selected' : ''}>En Progreso</option>
                            <option value="completada" ${tarea.estado === 'completada' ? 'selected' : ''}>Completada</option>
                        </select>
                        <button class="btn-delete-tarea" onclick="eliminarTarea(${tarea.id})">Eliminar</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    getColorPrioridad(prioridad) {
        switch(prioridad) {
            case 'alta': return '#dc3545';
            case 'media': return '#ffc107';
            case 'baja': return '#28a745';
            default: return '#6c757d';
        }
    }

    configurarEventos() {
        const form = document.getElementById('formCrearTarea');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.crearTarea();
            });
        }

        // Funciones globales
        window.cambiarEstadoTarea = (id, nuevoEstado) => {
            this.tareaModel.actualizar(id, { estado: nuevoEstado });
            this.actualizarListaTareas();
        };

        window.eliminarTarea = (id) => {
            if (confirm('¿Estás seguro de eliminar esta tarea?')) {
                this.tareaModel.eliminar(id);
                this.actualizarListaTareas();
            }
        };
    }

    crearTarea() {
        const nombre = document.getElementById('nombreTarea').value;
        const proyectoId = parseInt(document.getElementById('proyectoTarea').value);
        const usuarioId = parseInt(document.getElementById('usuarioTarea').value);
        const prioridad = document.getElementById('prioridadTarea').value;
        const descripcion = document.getElementById('descripcionTarea').value;

        if (!nombre || !proyectoId || !usuarioId) {
            alert('Por favor completa todos los campos obligatorios');
            return;
        }

        const nuevaTarea = this.tareaModel.agregar({
            nombre,
            proyectoId,
            asignadoA: usuarioId,
            prioridad,
            descripcion
        });

        alert(`Tarea "${nuevaTarea.nombre}" creada exitosamente`);
        
        // Limpiar formulario
        document.getElementById('formCrearTarea').reset();
        
        // Actualizar lista
        this.actualizarListaTareas();
    }

    actualizarListaTareas() {
        const container = document.getElementById('listaTareas');
        const tareas = this.tareaModel.obtenerTodas();
        container.innerHTML = this.renderTareas(tareas);
    }
}