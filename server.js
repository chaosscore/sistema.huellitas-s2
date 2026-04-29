// server.js
const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware para procesar JSON y servir archivos estáticos
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Pool de conexiones a MySQL (Aiven)
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: '-06:00'
});

// --- ENRUTAMIENTO WEB (Sirve las vistas HTML) ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'InicioSesion.html'));
});

app.get('/recepcion', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'InterfazRecepcionista.html'));
});

app.get('/registro-mascotas', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'RegistroMascotas_Rec.html'));
});

app.get('/agendamiento', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'AgendamientoCitas_Rec.html'));
});

app.get('/check-in', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'CheckIn_Rec.html'));
});

app.get('/veterinario', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'InterfazVeterinario.html'));
});

app.get('/consulta', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'Consultas_Vet.html'));
});

app.get('/vacunacion', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'Vacunas_Vet.html'));
});

app.get('/cola-medica', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'views', 'ColaMedica_Vet.html'));
});

// --- API REST: RECEPCIÓN ---
// 1. OBTENER estadísticas de la pantalla de inicio
app.get('/api/stats/recepcion', async (req, res) => {
    try {

        const ahora = new Date();
        const anio = ahora.getFullYear();
        const mes = String(ahora.getMonth() + 1).padStart(2, '0');
        const dia = String(ahora.getDate()).padStart(2, '0');
        const hoy = `${anio}-${mes}-${dia}`; // Formato 'YYYY-MM-DD'

        // 1. Citas Hoy (Le pasamos nuestra variable 'hoy' en vez de usar CURDATE())
        const [citasHoy] = await pool.execute('SELECT COUNT(*) as total FROM citas WHERE DATE(fecha) = ?', [hoy]);
        
        // 2. En Sala de Espera
        const [enEspera] = await pool.execute('SELECT COUNT(*) as total FROM citas WHERE estado = ?', ['espera']);
        
        // 3. Mascotas Registradas
        const [mascotasTotal] = await pool.execute('SELECT COUNT(*) as total FROM pacientes');

        res.json({
            exito: true,
            stats: {
                citasHoy: citasHoy[0].total,
                enEspera: enEspera[0].total,
                mascotasRegistradas: mascotasTotal[0].total
            }
        });
    } catch (error) {
        console.error('Error obteniendo estadísticas:', error);
        res.status(500).json({ exito: false, error: 'Error al cargar estadísticas' });
    }
});

// 2. ELIMINAR paciente
app.delete('/api/pacientes/:id', async (req, res) => {
    const pacienteId = req.params.id;
    try {
        // Paso 1: Obtener el ID del propietario ANTES de borrar a la mascota
        const [paciente] = await pool.execute('SELECT id_propietario FROM pacientes WHERE id_paciente = ?', [pacienteId]);
        
        if (paciente.length === 0) {
            return res.status(404).json({ exito: false, error: 'Paciente no encontrado' });
        }
        
        const propietarioId = paciente[0].id_propietario;

        // Paso 2: Eliminar al paciente (Mascota)
        await pool.execute('DELETE FROM pacientes WHERE id_paciente = ?', [pacienteId]);

        // Paso 3: Contar cuántas mascotas le quedan a ese propietario
        const [mascotasRestantes] = await pool.execute('SELECT COUNT(*) as total FROM pacientes WHERE id_propietario = ?', [propietarioId]);

        // Paso 4: Si ya no le quedan mascotas, eliminamos también al propietario
        if (mascotasRestantes[0].total === 0) {
            await pool.execute('DELETE FROM propietarios WHERE id_propietario = ?', [propietarioId]);
        }

        res.json({ exito: true });
    } catch (error) {
        console.error('Error al eliminar paciente:', error);
        res.status(500).json({ exito: false, error: 'Es posible que este paciente tenga citas ligadas. No se puede eliminar.' });
    }
});

// --- API REST (Lógica de Base de Datos) ---
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;

    try {
        const query = 'SELECT rol FROM usuarios WHERE username = ? AND password_hash = ? LIMIT 1';
        const [rows] = await pool.execute(query, [username, password]);

        if (rows.length > 0) {
            res.json({ exito: true, rol: rows[0].rol });
        } else {
            res.status(401).json({ exito: false, error: 'Usuario o contraseña incorrectos.' });
        }
    } catch (error) {
        console.error('Error BD:', error);
        res.status(500).json({ exito: false, error: 'Error de conexión con el servidor.' });
    }
});

// --- API REST: CITAS ---
// 1. OBTENER todas las citas
app.get('/api/citas', async (req, res) => {
    try {
        const query = `
            SELECT 
                c.id_cita, c.fecha, c.hora, c.motivo, c.estado,
                p.nombre AS nombre_mascota, 
                pr.nombre AS nombre_propietario 
            FROM citas c
                JOIN pacientes p ON c.id_paciente = p.id_paciente
                JOIN propietarios pr ON p.id_propietario = pr.id_propietario
                ORDER BY c.fecha ASC, c.hora ASC
        `;
        const [rows] = await pool.execute(query);
        res.json({ exito: true, citas: rows });
    } catch (error) {
        console.error('Error al obtener citas:', error);
        res.status(500).json({ exito: false, error: 'Error al obtener las citas' });
    }
});

// 1.5 OBTENER SOLO las citas de HOY (Para el Check-in)
app.get('/api/citas/hoy', async (req, res) => {
    try {
        // Generamos la fecha exacta de hoy
        const ahora = new Date();
        const anio = ahora.getFullYear();
        const mes = String(ahora.getMonth() + 1).padStart(2, '0');
        const dia = String(ahora.getDate()).padStart(2, '0');
        const hoy = `${anio}-${mes}-${dia}`;

        const query = `
            SELECT 
                c.id_cita, c.fecha, c.hora, c.motivo, c.estado,
                p.nombre AS nombre_mascota, 
                pr.nombre AS nombre_propietario 
            FROM citas c
                JOIN pacientes p ON c.id_paciente = p.id_paciente
                JOIN propietarios pr ON p.id_propietario = pr.id_propietario
            WHERE DATE(c.fecha) = ?
            ORDER BY c.hora ASC
        `;
        // Pasamos la variable 'hoy' a la consulta SQL
        const [rows] = await pool.execute(query, [hoy]);
        res.json({ exito: true, citas: rows });
    } catch (error) {
        console.error('Error al obtener citas de hoy:', error);
        res.status(500).json({ exito: false, error: 'Error al obtener las citas del día' });
    }
});

// 2. CREAR una nueva cita (Con validación de 30 minutos)
app.post('/api/citas', async (req, res) => {
    const { id_paciente, fecha, hora, motivo } = req.body;
    
    try {
        // 1. Obtener todas las citas que ya existen para ESA FECHA específica
        const [citasExistentes] = await pool.execute('SELECT hora FROM citas WHERE fecha = ?', [fecha]);

        // 2. Convertir la hora que el usuario quiere agendar a minutos (para calcular más fácil)
        const [horasPropuestas, minsPropuestos] = hora.split(':').map(Number);
        const inicioPropuestoMin = (horasPropuestas * 60) + minsPropuestos;
        const finPropuestoMin = inicioPropuestoMin + 30; // La cita dura 30 mins

        // 3. Revisar si choca con alguna cita existente
        for (let cita of citasExistentes) {
            // La BD suele devolver la hora en formato "HH:MM:SS", extraemos horas y minutos
            const [horasExist, minsExist] = cita.hora.split(':').map(Number);
            const inicioExistenteMin = (horasExist * 60) + minsExist;
            const finExistenteMin = inicioExistenteMin + 30;

            // Lógica de colisión: Si el inicio propuesto es antes de que termine la otra, 
            // Y el fin propuesto es después de que inicie la otra, entonces CHOCAN.
            if (inicioPropuestoMin < finExistenteMin && finPropuestoMin > inicioExistenteMin) {
                
                // Formateamos la hora de inicio y fin de la cita que está estorbando para armar el mensaje
                const horaInicioStr = `${String(horasExist).padStart(2, '0')}:${String(minsExist).padStart(2, '0')}`;
                const horasFin = Math.floor(finExistenteMin / 60);
                const minsFin = finExistenteMin % 60;
                const horaFinStr = `${String(horasFin).padStart(2, '0')}:${String(minsFin).padStart(2, '0')}`;

                // Enviamos el error al frontend con el texto exacto
                return res.status(400).json({ 
                    exito: false, 
                    error: `Seleccione una hora anterior o posterior a las ${horaInicioStr}-${horaFinStr}` 
                });
            }
        }

        // 4. Si el bucle termina y no hubo colisiones, guardamos la cita normalmente
        const query = 'INSERT INTO citas (id_paciente, fecha, hora, motivo) VALUES (?, ?, ?, ?)';
        const [resultado] = await pool.execute(query, [id_paciente, fecha, hora, motivo]);
        res.json({ exito: true, id_cita: resultado.insertId });

    } catch (error) {
        console.error('Error al insertar cita:', error);
        res.status(500).json({ exito: false, error: 'Error al agendar la cita' });
    }
});

// 3. ELIMINAR (Cancelar) una cita
app.delete('/api/citas/:id', async (req, res) => {
    const citaId = req.params.id;
    try {
        // Usamos id_cita de acuerdo a tu esquema
        await pool.execute('DELETE FROM citas WHERE id_cita = ?', [citaId]);
        res.json({ exito: true });
    } catch (error) {
        console.error('Error al eliminar cita:', error);
        res.status(500).json({ exito: false, error: 'Error al cancelar la cita' });
    }
});

// 4. ACTUALIZAR ESTADO de una cita (Para el Check-In)
app.put('/api/citas/:id/estado', async (req, res) => {
    const citaId = req.params.id;
    const { estado } = req.body;
    
    try {
        await pool.execute('UPDATE citas SET estado = ? WHERE id_cita = ?', [estado, citaId]);
        res.json({ exito: true });
    } catch (error) {
        console.error('Error al actualizar estado:', error);
        res.status(500).json({ exito: false, error: 'Error al actualizar el estado de la cita' });
    }
});

// --- API REST: PACIENTES ---
// 1. OBTENER lista de pacientes y propietarios para el select
app.get('/api/pacientes', async (req, res) => {
    try {
        const query = `
            SELECT p.id_paciente, p.nombre AS nombre_mascota, pr.nombre AS nombre_propietario 
            FROM pacientes p
            JOIN propietarios pr ON p.id_propietario = pr.id_propietario
            ORDER BY p.nombre ASC
        `;
        const [rows] = await pool.execute(query);
        res.json({ exito: true, pacientes: rows });
    } catch (error) {
        console.error('Error al obtener pacientes:', error);
        res.status(500).json({ exito: false, error: 'Error al obtener la lista de pacientes' });
    }
});

// 2. CREAR un nuevo paciente y su propietario
app.post('/api/pacientes', async (req, res) => {
    // Extraemos todos los datos que manda el frontend
    const { nombre, apellidos, telefono, email, direccion, nombre_mascota, especie, raza, sexo, fecha_nacimiento, alergias } = req.body;

    const connection = await pool.getConnection();
    try {
        // Iniciamos transacción: si falla la mascota, no se guarda el dueño
        await connection.beginTransaction(); 

        // 1. Guardamos al Propietario
        const queryPropietario = 'INSERT INTO propietarios (nombre, apellidos, telefono, correo_electronico, direccion) VALUES (?, ?, ?, ?, ?)';
        const [resultProp] = await connection.execute(queryPropietario, [nombre, apellidos, telefono, email, direccion]);
        const idPropietario = resultProp.insertId;

        // 2. Guardamos a la Mascota ligada a ese Propietario
        const queryMascota = 'INSERT INTO pacientes (id_propietario, nombre, especie, raza, sexo, fecha_nacimiento, alergias) VALUES (?, ?, ?, ?, ?, ?, ?)';
        await connection.execute(queryMascota, [idPropietario, nombre_mascota, especie, raza, sexo, fecha_nacimiento, alergias]);

        await connection.commit();
        res.json({ exito: true });
    } catch (error) {
        await connection.rollback();
        console.error('Error al registrar paciente:', error);
        res.status(500).json({ exito: false, error: 'Error al registrar en la base de datos' });
    } finally {
        connection.release();
    }
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor de Huellitas corriendo en http://localhost:${PORT}`);
});