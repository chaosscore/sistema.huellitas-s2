document.addEventListener('DOMContentLoaded', () => {
    
    // Configuración de botones y sus rutas
    const navegacion = [
        { id: 'btn-registro', url: '/registro-mascotas' },
        { id: 'btn-agendamiento', url: '/agendamiento' },
        { id: 'btn-checkin', url: '/check-in' }
    ];

    // Asignar eventos de clic dinámicamente
    navegacion.forEach(item => {
        const elemento = document.getElementById(item.id);
        if (elemento) {
            elemento.addEventListener('click', () => {
                window.location.href = item.url;
            });
        }
    });

    // --- CARGAR ESTADÍSTICAS DINÁMICAS ---
    async function cargarEstadisticas() {
        try {
            const respuesta = await fetch('/api/stats/recepcion');
            const datos = await respuesta.json();

            if (datos.exito) {
                document.getElementById('stat-citas-hoy').textContent = datos.stats.citasHoy;
                document.getElementById('stat-espera').textContent = datos.stats.enEspera;
                document.getElementById('stat-mascotas').textContent = datos.stats.mascotasRegistradas;
            }
        } catch (error) {
            console.error('Error al cargar estadísticas:', error);
        }
    }

    // Ejecutar al abrir el panel
    cargarEstadisticas();
});