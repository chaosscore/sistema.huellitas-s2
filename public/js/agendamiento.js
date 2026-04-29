document.addEventListener('DOMContentLoaded', () => {
    // --- VARIABLES Y ELEMENTOS DEL DOM ---
    let citasTotales = []; // Aquí guardaremos lo que venga de la base de datos
    
    const listaCitasUI = document.querySelector('.appointments-list');
    const formNuevaCita = document.getElementById('formNuevaCita');
    const btnAbrirModal = document.getElementById('btnNuevaCita');
    const modalNuevaCita = document.getElementById('modalNuevaCita');
    const btnCerrarModal = document.getElementById('btnCerrarModal');

    // Variables del calendario
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    let fechaActual = new Date();
    let mesMostrado = fechaActual.getMonth();
    let anioMostrado = fechaActual.getFullYear();
    const elMesAnio = document.getElementById('mesAnio');
    const gridCalendario = document.getElementById('gridCalendario');

    // --- 1. OBTENER Y RENDERIZAR CITAS (READ) ---
    async function cargarCitas() {
        try {
            const respuesta = await fetch('/api/citas');
            const datos = await respuesta.json();
            
            if (datos.exito) {
                citasTotales = datos.citas;
                renderizarListaCitas();
                renderizarCalendario(mesMostrado, anioMostrado);
            }
        } catch (error) {
            console.error('Error al cargar citas:', error);
        }
    }

    // --- OBTENER PACIENTES PARA EL SELECT ---
    async function cargarPacientes() {
        const selectPaciente = document.getElementById('selectPaciente');
        try {
            const respuesta = await fetch('/api/pacientes');
            const datos = await respuesta.json();
            
            if (datos.exito) {
                // Limpiamos el mensaje de "Cargando" y ponemos la opción por defecto
                selectPaciente.innerHTML = '<option value="" disabled selected>-- Selecciona un paciente --</option>';
                
                // Llenamos el select con los datos de la BD
                datos.pacientes.forEach(pac => {
                    const option = document.createElement('option');
                    option.value = pac.id_paciente; // Este es el ID real para la llave foránea
                    option.textContent = `${pac.nombre_mascota} (Dueño: ${pac.nombre_propietario})`;
                    selectPaciente.appendChild(option);
                });
            } else {
                selectPaciente.innerHTML = '<option value="" disabled>Error al cargar pacientes</option>';
            }
        } catch (error) {
            console.error('Error:', error);
            selectPaciente.innerHTML = '<option value="" disabled>Error de conexión</option>';
        }
    }

    function renderizarListaCitas() {
        listaCitasUI.innerHTML = ''; 

        if (citasTotales.length === 0) {
            listaCitasUI.innerHTML = '<p style="text-align:center; color:#6b7280; padding:20px;">No hay citas programadas.</p>';
            return;
        }

        citasTotales.forEach(cita => {
            const fechaLimpia = cita.fecha.split('T')[0]; 
            const horaLimpia = cita.hora.substring(0, 5);

            const article = document.createElement('article');
            article.className = 'appointment-item';
            
            article.innerHTML = `
                <div class="appointment-header">
                    <div class="pet-info">
                        <h3>${cita.nombre_mascota}</h3>
                        <p>${cita.nombre_propietario}</p>
                    </div>
                    <span class="time-badge">${horaLimpia}</span>
                </div>
                <div class="appointment-details">
                    <span>${fechaLimpia}</span>
                    <span class="reason">${cita.motivo || 'Consulta general'}</span>
                </div>
                <button class="btn-danger btn-cancelar" data-id="${cita.id_cita}">Cancelar Cita</button>
            `;
            listaCitasUI.appendChild(article);
        });

        document.querySelectorAll('.btn-cancelar').forEach(boton => {
            boton.addEventListener('click', async (e) => {
                const idCita = e.target.getAttribute('data-id');
                await cancelarCita(idCita);
            });
        });
    }

    // --- 2. CANCELAR CITA (DELETE) ---
    async function cancelarCita(id) {
        if (!confirm('¿Estás seguro de que deseas cancelar esta cita? Esta acción no se puede deshacer.')) return;

        try {
            const respuesta = await fetch(`/api/citas/${id}`, { method: 'DELETE' });
            const datos = await respuesta.json();

            if (datos.exito) {
                cargarCitas(); // Recargamos todo para actualizar lista y calendario
            } else {
                alert('Hubo un problema: ' + datos.error);
            }
        } catch (error) {
            alert('Error de conexión al intentar cancelar.');
        }
    }

    // --- 3. AGENDAR NUEVA CITA (POST) ---
    formNuevaCita.addEventListener('submit', async (e) => {
        e.preventDefault(); 
        
        // --- 1. OBTENER VALORES DEL FORMULARIO Y EL MOMENTO ACTUAL ---
        const fechaInput = document.getElementById('fechaCita').value;
        const horaInput = document.getElementById('horaCita').value;
        const idPaciente = document.getElementById('selectPaciente').value;
        
        // Obtenemos la fecha de hoy en formato YYYY-MM-DD considerando la zona horaria local
        const ahora = new Date();
        const anio = ahora.getFullYear();
        const mes = String(ahora.getMonth() + 1).padStart(2, '0');
        const dia = String(ahora.getDate()).padStart(2, '0');
        const hoy = `${anio}-${mes}-${dia}`;

        // --- 2. VALIDACIONES ---
        // A) Validar que haya un paciente seleccionado
        if (!idPaciente) {
            mostrarNotificacion("Por favor selecciona un paciente", true);
            return;
        }

        // B) Validar que la fecha no sea en el pasado
        if (fechaInput < hoy) {
            mostrarNotificacion("Ingrese una fecha válida", true);
            return;
        }

        // C) Validar que la hora no sea en el pasado (solo aplica si la cita es hoy)
        if (fechaInput === hoy) {
            const [horas, minutos] = horaInput.split(':');
            const tiempoSeleccionado = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), horas, minutos);

            if (tiempoSeleccionado < ahora) {
                mostrarNotificacion("Ingrese una hora válida", true);
                return;
            }
        }

        // D) Validación del horario laboral de la clínica (Ej. 09:00 a 18:00)
        if (horaInput < '09:00' || horaInput > '18:00') {
            mostrarNotificacion("Horario fuera de servicio (09:00 - 18:00)", true);
            return;
        }

        // --- 3. PREPARAR ENVÍO (Si pasa todas las validaciones) ---
        const btnConfirmar = formNuevaCita.querySelector('button[type="submit"]');
        btnConfirmar.disabled = true;
        btnConfirmar.textContent = 'Guardando...';

        const nuevaCitaInfo = {
            id_paciente: parseInt(idPaciente), 
            fecha: fechaInput,
            hora: horaInput,
            motivo: document.getElementById('motivoCita').value
        };

        // --- 4. ENVIAR A LA BASE DE DATOS ---
        try {
            const respuesta = await fetch('/api/citas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevaCitaInfo)
            });
            const datos = await respuesta.json();

            if (datos.exito) {
                modalNuevaCita.close(); 
                formNuevaCita.reset(); 
                mostrarNotificacion("Cita agendada exitosamente"); // Mensaje de éxito en verde
                cargarCitas();
            } else {
                mostrarNotificacion('Error al agendar: ' + datos.error, true);
            }
        } catch (error) {
            mostrarNotificacion('Error de conexión al guardar.', true);
        } finally {
            // Restaurar botón siempre, falle o tenga éxito
            btnConfirmar.disabled = false;
            btnConfirmar.textContent = 'Confirmar Cita';
        }
    });

    // --- 4. LÓGICA DEL CALENDARIO DINÁMICO ---
    function renderizarCalendario(mes, anio) {
        elMesAnio.textContent = `${meses[mes]} ${anio}`;

        // Limpiar días anteriores, dejando la cabecera (Dom, Lun...)
        const weekdays = Array.from(gridCalendario.querySelectorAll('.weekday'));
        gridCalendario.innerHTML = '';
        weekdays.forEach(wd => gridCalendario.appendChild(wd));

        const primerDia = new Date(anio, mes, 1).getDay();
        const totalDias = new Date(anio, mes + 1, 0).getDate();

        // Extraemos solo las fechas de las citas existentes para pintar el calendario
        // Ej: ['2026-04-10', '2026-04-15']
        const fechasOcupadas = citasTotales.map(cita => cita.fecha.split('T')[0]);

        // Espacios iniciales vacíos
        for (let i = 0; i < primerDia; i++) {
            gridCalendario.appendChild(document.createElement('div'));
        }

        // Crear los botones de cada día
        for (let dia = 1; dia <= totalDias; dia++) {
            const btn = document.createElement('button');
            btn.textContent = dia;
            
            // Generar string formato YYYY-MM-DD
            const fechaCiclo = `${anio}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
            
            // Validar si ese día tiene cita
            if (fechasOcupadas.includes(fechaCiclo)) {
                btn.className = 'calendar-day day-ocupado';
            } else {
                btn.className = 'calendar-day day-disponible';
            }

            // Resaltar el día de "Hoy"
            if (dia === fechaActual.getDate() && mes === fechaActual.getMonth() && anio === fechaActual.getFullYear()) {
                btn.classList.add('selected');
            }

            gridCalendario.appendChild(btn);
        }
    }

    // --- 5. EVENTOS DE INTERFAZ ---
    // Modal
    btnAbrirModal.addEventListener('click', () => modalNuevaCita.showModal());
    btnCerrarModal.addEventListener('click', () => modalNuevaCita.close());
    modalNuevaCita.addEventListener('click', (e) => {
        if (e.target === modalNuevaCita) modalNuevaCita.close();
    });

    // Flechas del calendario
    document.getElementById('btnMesAnterior').onclick = () => {
        mesMostrado--;
        if (mesMostrado < 0) { mesMostrado = 11; anioMostrado--; }
        renderizarCalendario(mesMostrado, anioMostrado);
    };

    document.getElementById('btnMesSiguiente').onclick = () => {
        mesMostrado++;
        if (mesMostrado > 11) { mesMostrado = 0; anioMostrado++; }
        renderizarCalendario(mesMostrado, anioMostrado);
    };

    // --- ARRANQUE INICIAL ---
    cargarCitas();
    cargarPacientes();
});

function mostrarNotificacion(mensaje, esError = false) {
    // 1. Buscamos si hay algún modal abierto en este momento
    const modalAbierto = document.querySelector('dialog[open]');
    let container = document.getElementById('toast-container');

    // 2. Si el modal está abierto, creamos un contenedor temporal ADENTRO del modal
    if (modalAbierto) {
        modalAbierto.style.position = 'relative'; // Aseguramos la posición
        container = modalAbierto.querySelector('.toast-modal-box');
        
        if (!container) {
            container = document.createElement('div');
            container.className = 'toast-modal-box';
            // Le damos estilo para que flote en la esquina del modal
            container.style.position = 'absolute';
            container.style.top = '16px';
            container.style.right = '16px';
            container.style.zIndex = '9999';
            container.style.display = 'flex';
            container.style.flexDirection = 'column';
            container.style.gap = '10px';
            modalAbierto.appendChild(container);
        }
    }

    if (!container) return;

    // 3. Crear la notificación (Toast)
    const toast = document.createElement('div');
    toast.className = 'toast';
    
    // Si es error, color rojo
    if (esError) {
        toast.style.backgroundColor = '#ef4444'; 
    }

    toast.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            ${esError ? '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>' 
                     : '<path d="M20 6L9 17l-5-5"/>'}
        </svg>
        <span>${mensaje}</span>
    `;

    // 4. Agregarla al contenedor y destruirla a los 3 segundos
    container.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3000);
}