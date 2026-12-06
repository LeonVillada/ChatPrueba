
const { pool } = require('../config/database');

class MensajeModel {

    // Guardar un mensaje en la base de datos
    static async crear(usuarioId, contenido) {
        const [resultado] = await pool.query(
            `INSERT INTO mensajes (usuario_id, contenido)
             VALUES (?, ?)`,
            [usuarioId, contenido]
        );

        return resultado.insertId;
    }

    // Consultar un mensaje guardado junto con el nombre de su autor
    static async obtenerPorId(id) {
        const [mensajes] = await pool.query(
            `SELECT
                mensajes.id,
                mensajes.contenido,
                mensajes.fecha_envio,
                usuarios.id AS usuario_id,
                usuarios.nombre AS usuario_nombre
             FROM mensajes
             INNER JOIN usuarios
                ON mensajes.usuario_id = usuarios.id
             WHERE mensajes.id = ?
             LIMIT 1`,
            [id]
        );

        return mensajes[0] || null;
    }

    // Consultar el historial de mensajes
    static async obtenerHistorial(limite = 50) {
        const [mensajes] = await pool.query(
            `SELECT
                mensajes.id,
                mensajes.contenido,
                mensajes.fecha_envio,
                usuarios.id AS usuario_id,
                usuarios.nombre AS usuario_nombre
             FROM mensajes
             INNER JOIN usuarios
                ON mensajes.usuario_id = usuarios.id
             ORDER BY mensajes.fecha_envio DESC, mensajes.id DESC
             LIMIT ?`,
            [limite]
        );

        // Invertir para mostrar primero los mensajes más antiguos
        return mensajes.reverse();
    }

}

module.exports = MensajeModel;
