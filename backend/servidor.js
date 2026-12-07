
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
const allowedOrigins = [
    'http://localhost:5173',
    'https://chatprueba-frontend.onrender.com',
    process.env.FRONTEND_URL
].filter(Boolean);
const corsOptions = {
    origin: allowedOrigins
};
const io = new Server(servidor, {
    cors: corsOptions
});

// Configuraciones generales
app.use(cors(corsOptions));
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

async function iniciarServidor() {
    await probarConexion();
    servidor.listen(PORT, '0.0.0.0', () => {
        console.log(`Servidor ejecutándose en el puerto ${PORT}`);
    });
}

iniciarServidor().catch((error) => {
    console.error('No fue posible iniciar el servidor:', error.message);
    process.exitCode = 1;
});
