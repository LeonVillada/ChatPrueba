
const express = require('express');
const cors = require('cors');

// Importar conexión a la base de datos
const { probarConexion } = require('./config/database');

// Importar rutas
const usuarioRoutes = require('./routes/usuarioRoutes');
const mensajeRoutes = require('./routes/mensajeRoutes');

// Crear aplicación Express
const app = express();

// Configuraciones generales
app.use(cors());
app.use(express.json());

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
app.listen(PORT, async () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);

    await probarConexion();
});
