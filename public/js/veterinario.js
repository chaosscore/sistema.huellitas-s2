document.addEventListener('DOMContentLoaded', () => {
    
    // Configuración de rutas para el veterinario
    const rutasMedicas = [
        { id: 'btn-consulta', url: '/consulta' },
        { id: 'btn-vacunacion', url: '/vacunacion' },
        { id: 'btn-cola', url: '/cola-medica' }
    ];

    rutasMedicas.forEach(item => {
        const card = document.getElementById(item.id);
        if (card) {
            card.addEventListener('click', () => {
                window.location.href = item.url;
            });
        }
    });

});