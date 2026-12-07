
const { pool } = require('../config/database');

class MensajeModel {

    // Guardar un mensaje en la base de datos
    static async crear(usuarioId, contenido, destinatarioId = null) {
        const [resultado] = await pool.query(
            `INSERT INTO mensajes (usuario_id, destinatario_id, contenido)
             VALUES (?, ?, ?)`,
            [usuarioId, destinatarioId, contenido]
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
                usuarios.nombre AS usuario_nombre,
                mensajes.destinatario_id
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
                usuarios.nombre AS usuario_nombre,
                mensajes.destinatario_id
             FROM mensajes
             INNER JOIN usuarios
                ON mensajes.usuario_id = usuarios.id
             WHERE mensajes.destinatario_id IS NULL
             ORDER BY mensajes.fecha_envio DESC, mensajes.id DESC
             LIMIT ?`,
            [limite]
        );

        // Invertir para mostrar primero los mensajes más antiguos
        return mensajes.reverse();
    }

    static async obtenerHistorialPrivado(usuarioId, destinatarioId, limite = 50) {
        const [mensajes] = await pool.query(
            `SELECT
                mensajes.id,
                mensajes.contenido,
                mensajes.fecha_envio,
                mensajes.usuario_id,
                remitentes.nombre AS usuario_nombre,
                mensajes.destinatario_id,
                destinatarios.nombre AS destinatario_nombre
             FROM mensajes
             INNER JOIN usuarios AS remitentes
                ON mensajes.usuario_id = remitentes.id
             INNER JOIN usuarios AS destinatarios
                ON mensajes.destinatario_id = destinatarios.id
             WHERE
                (mensajes.usuario_id = ? AND mensajes.destinatario_id = ?)
                OR (mensajes.usuario_id = ? AND mensajes.destinatario_id = ?)
             ORDER BY mensajes.fecha_envio DESC, mensajes.id DESC
             LIMIT ?`,
            [usuarioId, destinatarioId, destinatarioId, usuarioId, limite]
        );

        return mensajes.reverse();
    }

}

module.exports = MensajeModel;
