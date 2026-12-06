
const MensajeModel = require('../models/mensajeModel');

class MensajeController {

    // Obtener el historial de mensajes
    static async obtenerHistorial(req, res) {
        try {

            const mensajes = await MensajeModel.obtenerHistorial(50);

            return res.status(200).json({
                mensaje: 'Historial obtenido correctamente',
                total: mensajes.length,
                mensajes: mensajes
            });

        } catch (error) {
            console.error('Error al obtener mensajes:', error);

            return res.status(500).json({
                mensaje: 'No fue posible obtener el historial'
            });
        }
    }

}

module.exports = MensajeController;
