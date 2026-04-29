# Clínica Veterinaria Huellitas - Sistema Integral de Gestión

Este repositorio contiene la evidencia técnica y el código fuente del sistema de gestión "Huellitas", una aplicación web diseñada para optimizar los procesos de una clínica veterinaria, desde el registro inicial hasta la atención médica.

## Tecnologías Utilizadas
* **Backend:** Node.js y Express para la gestión de rutas y lógica de servidor.
* **Frontend:** HTML5, CSS3 y JavaScript (Vanilla) para una interfaz dinámica y responsiva.
* **Base de Datos:** MySQL (Aiven Cloud) conectada mediante un pool de conexiones con `mysql2`.
* **Seguridad:** Variables de entorno para protección de credenciales y validación de roles de usuario.

## Estructura del Proyecto
* **/public/views:** Interfaces HTML del sistema (Inicio de Sesión, Recepción, Agendamiento, Check-In y Paneles Médicos).
* **/public/js:** Lógica del cliente que gestiona las peticiones asíncronas (`fetch`) y la interactividad de la interfaz.
* **/public/css:** Estilos modulares que definen la estética visual y la adaptabilidad del sistema.
* **server.js:** Punto de entrada de la aplicación que configura el servidor, el acceso a la base de datos y los endpoints de la API.
* **.env:** Configuración de credenciales sensibles (Host, Puerto, Usuario, Contraseña).

## Funcionalidades Principales
1. **Control de Acceso:** Validación de credenciales y enrutamiento dinámico según el rol (Recepcionista o Veterinario).
2. **Gestión de Pacientes:** Registro integral de mascotas y propietarios, incluyendo la eliminación controlada en cascada.
3. **Agendamiento de Citas:** Módulo interactivo con calendario para la reserva y cancelación de turnos.
4. **Check-in y Monitoreo:** Seguimiento del flujo del paciente en tiempo real (Sala de espera, Consulta, Finalizado) con estadísticas dinámicas en el dashboard.

## Uso e Instalación
1. Clonar el repositorio.
2. Ejecutar `npm install` para instalar las dependencias necesarias.
3. Configurar el archivo `.env` con los datos de acceso a la base de datos MySQL.
4. Iniciar el servidor con el comando `node server.js`.
