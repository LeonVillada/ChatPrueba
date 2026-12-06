
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

// Importar conexión a la base de datos
const { probarConexion } = require('./config/database');

// Importar rutas
const usuarioRoutes = require('./routes/usuarioRoutes');
const mensajeRoutes = require('./routes/mensajeRoutes');
const configurarChatSocket = require('./sockets/chatSocket');

// Crear aplicación Express
const app = express();
const servidor = http.createServer(app);
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
const io = new Server(servidor, {
    cors: {
        origin: frontendUrl
    }
});

// Configuraciones generales
app.use(cors({ origin: frontendUrl }));
app.use(express.json());

configurarChatSocket(io);

// Ruta principal
app.get('/', (req, res) => {
    res.json({
        mensaje: 'Servidor del Chat funcionando correctamente',
        estado: 'OK'
    });
});

// Registrar rutas de la aplicación
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/mensajes', mensajeRoutes);

// Puerto del servidor
const PORT = process.env.PORT || 3000;

// Iniciar servidor
servidor.listen(PORT, async () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);

    await probarConexion();
});
