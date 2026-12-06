
const express = require('express');
const router = express.Router();

const UsuarioController = require('../controllers/usuarioController');

// Ingresar un usuario al chat
router.post('/ingresar', UsuarioController.ingresar);

// Eliminar un usuario del chat
router.delete('/eliminar', UsuarioController.eliminar);

module.exports = router;
