document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');

    loginForm.addEventListener('submit', async function(event) {
        event.preventDefault(); 
        
        const form = event.target;
        const btnSubmit = form.querySelector('.btn-submit');
        const user = form.username.value;
        const pass = form.password.value;
        
        btnSubmit.textContent = "Validando...";
        btnSubmit.disabled = true;
        
        try {
            // Se envía la petición al backend en Node.js
            const respuesta = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username: user, password: pass })
            });

            const datos = await respuesta.json();
            const divError = document.getElementById('mensajeError');

            if (respuesta.ok && datos.exito) {
                btnSubmit.textContent = "¡Acceso concedido!";
                
                // Redirección manejada por las rutas de Express
                if (datos.rol.toLowerCase() === 'veterinario') {
                    window.location.href = '/veterinario';
                } else if (datos.rol.toLowerCase() === 'recepcionista') {
                    window.location.href = '../recepcion';
                } else {
                    divError.textContent = "Rol no reconocido por el sistema.";
                    divError.style.display = "block";
                    restaurarBoton(btnSubmit);
                }
            } else {
                divError.textContent = datos.error || "Usuario o contraseña incorrectos.";
                divError.style.display = "block"; // Lo hacemos visible
                restaurarBoton(btnSubmit);
            }
        } catch (error) {
            console.error("Error en la petición:", error);
            const divError = document.getElementById('mensajeError');
            divError.textContent = "Ocurrió un error de conexión con el servidor.";
            divError.style.display = "block";
            restaurarBoton(btnSubmit);
        }
    });

    function restaurarBoton(btn) {
        btn.textContent = "Iniciar Sesión";
        btn.disabled = false;
    }
});