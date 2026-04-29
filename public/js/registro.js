document.addEventListener('DOMContentLoaded', () => {
    
    const formRegistro = document.getElementById('formRegistro');
    const btnCancelar = document.getElementById('btnCancelar');
    const btnGuardar = document.getElementById('btnGuardar');

    // Funcionalidad del botón Cancelar (Limpia el formulario)
    btnCancelar.addEventListener('click', () => {
        const overlay = document.getElementById('overlayConfirm');
        const btnConfirmSi = document.getElementById('btnConfirmSi');
        const btnConfirmNo = document.getElementById('btnConfirmNo');

        // Cambiar el evento del botón cancelar original
        btnCancelar.addEventListener('click', () => {
            overlay.style.display = 'flex'; // Mostramos nuestro modal en lugar del confirm()
        });

        // Lógica de los botones del modal
        btnConfirmSi.onclick = () => {
            formRegistro.reset();
            overlay.style.display = 'none';
        };

        btnConfirmNo.onclick = () => {
            overlay.style.display = 'none';
        };
    });

    // Funcionalidad de Guardar Registro
    formRegistro.addEventListener('submit', async (e) => {
        e.preventDefault(); // Evitamos recargar la página
        if (btnGuardar.disabled) return;
        // Cambiar estado del botón
        btnGuardar.disabled = true;
        btnGuardar.innerHTML = 'Guardando...';

        // Recolectar datos
        const pacienteData = {
            nombre: document.getElementById('nombrePropietario').value,
            apellidos: document.getElementById('apellidosPropietario').value,
            telefono: document.getElementById('telefonoPropietario').value,
            email: document.getElementById('emailPropietario').value,
            direccion: document.getElementById('direccionPropietario').value,
            // Mascota
            nombre_mascota: document.getElementById('nombreMascota').value,
            especie: document.getElementById('especieMascota').value,
            raza: document.getElementById('razaMascota').value,
            sexo: document.getElementById('sexoMascota').value,
            fecha_nacimiento: document.getElementById('fechaNacimientoMascota').value || null,
            alergias: document.getElementById('alergiasMascota').value || 'Ninguna'
        };

        try {
            // Enviar datos al backend
            const respuesta = await fetch('/api/pacientes', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(pacienteData)
            });

            const datos = await respuesta.json();

            if (datos.exito) {
                mostrarNotificacion('¡Mascota registrada exitosamente!');
                formRegistro.reset(); // Limpiar formulario tras éxito
                btnGuardar.disabled = false;
                btnGuardar.innerHTML = 'Guardar Registro Completo';
            } else {
                alert('Error al registrar: ' + datos.error);
                btnGuardar.disabled = false;
                btnGuardar.innerHTML = 'Guardar Registro Completo';
            }
        } catch (error) {
            console.error('Error de red:', error);
            alert('Ocurrió un error de conexión.');
            btnGuardar.disabled = false;
            btnGuardar.innerHTML = 'Guardar Registro Completo';
        }
    });

    function mostrarNotificacion(mensaje) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    
    // Agregamos un icono de check para que se vea más profesional
    toast.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
        <span>${mensaje}</span>
    `;

    container.appendChild(toast);

    // Lo eliminamos del HTML automáticamente después de 3 segundos
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// --- LÓGICA DEL MODAL DE ELIMINAR ---
    const btnAbrirModalEliminar = document.getElementById('btnAbrirModalEliminar');
    const modalEliminar = document.getElementById('modalEliminar');
    const btnCerrarModalEliminar = document.getElementById('btnCerrarModalEliminar');
    const selectEliminarPaciente = document.getElementById('selectEliminarPaciente');
    const formEliminar = document.getElementById('formEliminar');

    // Función para obtener los pacientes de la BD (Reutiliza la ruta que hicimos en agendamiento)
    async function cargarPacientesEliminar() {
        try {
            selectEliminarPaciente.innerHTML = '<option value="" disabled selected>Cargando lista...</option>';
            const respuesta = await fetch('/api/pacientes');
            const datos = await respuesta.json();
            
            if (datos.exito) {
                selectEliminarPaciente.innerHTML = '<option value="" disabled selected>-- Selecciona un paciente --</option>';
                datos.pacientes.forEach(pac => {
                    const option = document.createElement('option');
                    option.value = pac.id_paciente;
                    option.textContent = `${pac.nombre_mascota} (Dueño: ${pac.nombre_propietario})`;
                    selectEliminarPaciente.appendChild(option);
                });
            } else {
                selectEliminarPaciente.innerHTML = '<option value="" disabled>Error al cargar pacientes</option>';
            }
        } catch (error) {
            selectEliminarPaciente.innerHTML = '<option value="" disabled>Error de conexión</option>';
        }
    }

    // Abrir y cerrar modal
    btnAbrirModalEliminar.addEventListener('click', () => {
        cargarPacientesEliminar(); // Carga la lista fresca cada vez que se abre
        modalEliminar.showModal();
    });

    btnCerrarModalEliminar.addEventListener('click', () => modalEliminar.close());

    // Evento al darle Confirmar Eliminación
    formEliminar.addEventListener('submit', async (e) => {
        e.preventDefault();
        const idPaciente = selectEliminarPaciente.value;
        if (!idPaciente) return;

        const btnSubmit = formEliminar.querySelector('button[type="submit"]');
        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Eliminando...';

        try {
            const respuesta = await fetch(`/api/pacientes/${idPaciente}`, { method: 'DELETE' });
            const datos = await respuesta.json();

            if (datos.exito) {
                mostrarNotificacion('Registro eliminado exitosamente');
                modalEliminar.close();
            } else {
                alert('Aviso: ' + datos.error);
            }
        } catch (error) {
            alert('Error de conexión al intentar eliminar.');
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.textContent = 'Confirmar Eliminación';
        }
    });
});