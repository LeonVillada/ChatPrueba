
const express = require('express');
const router = express.Router();

const MensajeController = require('../controllers/mensajeController');

// Consultar el historial de mensajes
router.get('/historial', MensajeController.obtenerHistorial);

module.exports = router;
