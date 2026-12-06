
const crypto = require('crypto');
const UserModel = require('../models/userModel');

class UsuarioController {

    // Permitir el ingreso de un usuario al chat
    static async ingresar(req, res) {
        try {
            const { nombre } = req.body;

            // Validar que se haya enviado un nombre
            if (!nombre || typeof nombre !== 'string') {
                return res.status(400).json({
                    mensaje: 'Debes proporcionar un nombre de usuario'
                });
            }

            const nombreLimpio = nombre.trim();

            // Validar longitud del nombre
            if (nombreLimpio.length < 2 || nombreLimpio.length > 30) {
                return res.status(400).json({
                    mensaje: 'El nombre debe tener entre 2 y 30 caracteres'
                });
            }

            // Generar un identificador único para la sesión
            const sessionId = crypto.randomUUID();

            // Registrar usuario en la base de datos
            const usuarioId = await UserModel.crear(
                nombreLimpio,
                sessionId
            );

            // Responder al frontend
            return res.status(201).json({
                mensaje: 'Usuario ingresado correctamente',
                usuario: {
                    id: usuarioId,
                    nombre: nombreLimpio,
                    sessionId: sessionId
                }
            });

        } catch (error) {
            console.error('Error al ingresar usuario:', error);

            return res.status(500).json({
                mensaje: 'No fue posible ingresar al chat'
            });
        }
    }

    // eliminar un usuario del chat mediante su identificador de sesión
    static async eliminar(req, res) {
        try {
            const { sessionId } = req.body;

            // Validar que se haya enviado un identificador de sesión
            if (!sessionId || typeof sessionId !== 'string') {
                return res.status(400).json({
                    mensaje: 'Debes proporcionar un identificador de sesión'
                });
            }

            // Eliminar usuario de la base de datos
            const eliminado = await UserModel.eliminarPorSesion(sessionId);

            if (!eliminado) {
                return res.status(404).json({
                    mensaje: 'No se encontró un usuario con ese identificador de sesión'
                });
            }

            // Responder al frontend
            return res.status(200).json({
                mensaje: 'Usuario eliminado correctamente'
            });
        } catch (error) {
            console.error('Error al eliminar usuario:', error); 


            return res.status(500).json({
                mensaje: 'No fue posible eliminar al usuario'
            });
        }
    }

            


}

module.exports = UsuarioController;
