document.addEventListener('DOMContentLoaded', () => {
    const iconCheck = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.801 10A10 10 0 1 1 17 3.335"></path><path d="m9 11 3 3L22 4"></path></svg>`;
    const tbody = document.getElementById('patients-tbody');

    // --- 1. CARGAR CITAS DESDE LA BASE DE DATOS ---
    async function cargarCitasCheckIn() {
        try {
            // Usamos la misma ruta que creaste para el Agendamiento
            const respuesta = await fetch('/api/citas/hoy');
            const datos = await respuesta.json();

            if (datos.exito) {
                renderizarTabla(datos.citas);
            }
        } catch (error) {
            console.error('Error al cargar pacientes:', error);
        }
    }

    // --- 2. RENDERIZAR TABLA DE PACIENTES ---
    function renderizarTabla(citas) {
        tbody.innerHTML = ''; 
        
        citas.forEach(cita => {
            // Si el estado viene vacío de la BD, asumimos que apenas fue 'agendado'
            const estadoActual = cita.estado || 'agendado'; 
            const horaLimpia = cita.hora.substring(0, 5);

            const tr = document.createElement('tr');
            
            // Si el estado es finalizado, preparamos el atributo para bloquear el select
            const disabledAttr = estadoActual === 'finalizado' ? 'disabled' : '';

            tr.innerHTML = `
                <td>${cita.nombre_mascota}</td>
                <td>${cita.nombre_propietario}</td>
                <td>${horaLimpia}</td>
                <td>
                    <select class="dropdown-status" data-status="${estadoActual}" data-id="${cita.id_cita}" ${disabledAttr}>
                        <option value="agendado" ${estadoActual === 'agendado' ? 'selected' : ''}>Agendado</option>
                        <option value="espera" ${estadoActual === 'espera' ? 'selected' : ''}>En Sala de Espera</option>
                        <option value="consulta" ${estadoActual === 'consulta' ? 'selected' : ''}>En Consulta</option>
                        <option value="finalizado" ${estadoActual === 'finalizado' ? 'selected' : ''}>Finalizado</option>
                    </select>
                </td>
                <td class="action-cell"></td>
            `;
            
            tbody.appendChild(tr);

            const select = tr.querySelector('.dropdown-status');
            
            // Configurar diseño inicial de botones/badges
            actualizarUIFila(select, estadoActual);

            // Escuchar cambios cuando la recepcionista mueva el estado
            select.addEventListener('change', async (e) => {
                const nuevoEstado = e.target.value;
                const idCita = e.target.getAttribute('data-id');
                await cambiarEstadoBD(idCita, nuevoEstado, select);
            });
        });

        actualizarContadores();
    }

    // --- 3. ACTUALIZAR BASE DE DATOS (PUT) ---
    async function cambiarEstadoBD(idCita, nuevoEstado, selectElement) {
        try {
            const respuesta = await fetch(`/api/citas/${idCita}/estado`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ estado: nuevoEstado })
            });
            
            const datos = await respuesta.json();

            if (datos.exito) {
                // Si la BD dice OK, actualizamos los botones y colores
                actualizarUIFila(selectElement, nuevoEstado);
                actualizarContadores();
            } else {
                alert('Error al actualizar: ' + datos.error);
                cargarCitasCheckIn(); // Recargamos para deshacer el cambio visual erróneo
            }
        } catch (error) {
            console.error('Error BD:', error);
            alert('Error de conexión al servidor.');
        }
    }

    // --- 4. ACTUALIZAR INTERFAZ (BOTONES Y COLORES) ---
    function actualizarUIFila(select, estado) {
        const fila = select.closest('tr');
        const celdaAccion = fila.querySelector('.action-cell');

        select.setAttribute('data-status', estado);

        if (estado === 'agendado') {
            celdaAccion.innerHTML = `<button class="btn-arrival">${iconCheck} Marcar Llegada</button>`;
            
            // Si presionan el botón de marcar llegada, disparamos el cambio a 'espera'
            celdaAccion.querySelector('.btn-arrival').onclick = async () => {
                const idCita = select.getAttribute('data-id');
                select.value = 'espera'; 
                await cambiarEstadoBD(idCita, 'espera', select);
            };

        } else if (estado === 'espera') {
            celdaAccion.innerHTML = `<span class="badge badge-espera">En espera</span>`;
        } else if (estado === 'consulta') {
            celdaAccion.innerHTML = `<span class="badge badge-consulta">Atendiendo</span>`;
        } else if (estado === 'finalizado') {
            celdaAccion.innerHTML = `<span class="badge badge-finalizado">Completado</span>`;
            select.disabled = true; // Bloquea el selector para que no se pueda modificar
        }
    }

    // --- 5. ACTUALIZAR TARJETAS SUPERIORES ---
    function actualizarContadores() {
        const estados = { agendado: 0, espera: 0, consulta: 0, finalizado: 0 };
        
        document.querySelectorAll('.dropdown-status').forEach(s => {
            if (estados[s.value] !== undefined) {
                estados[s.value]++;
            }
        });

        document.getElementById('count-agendados').innerText = estados.agendado;
        document.getElementById('count-espera').innerText = estados.espera;
        document.getElementById('count-consulta').innerText = estados.consulta;
        document.getElementById('count-finalizados').innerText = estados.finalizado;
    }

    // Arrancar solicitando la información
    cargarCitasCheckIn();
});