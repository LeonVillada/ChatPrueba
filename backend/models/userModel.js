
const { pool } = require('../config/database');

class UserModel {

    // Buscar un usuario mediante su identificador de sesión
    static async buscarPorSesion(sessionId) {
        const [resultado] = await pool.query(
            'SELECT * FROM usuarios WHERE session_id = ?',
            [sessionId]
        );

        return resultado[0] || null;
    }

    static async buscarPorId(id) {
        const [resultado] = await pool.query(
            'SELECT id, nombre FROM usuarios WHERE id = ? LIMIT 1',
            [id]
        );

        return resultado[0] || null;
    }

    // Registrar un nuevo usuario
    static async crear(nombre, sessionId) {
        const [resultado] = await pool.query(
            `INSERT INTO usuarios (nombre, session_id)
             VALUES (?, ?)`,
            [nombre, sessionId]
        );

        return resultado.insertId;
    }

    // Eliminar un usuario mediante su identificador de sesión
    static async eliminarPorSesion(sessionId) {
        const [resultado] = await pool.query(
            'DELETE FROM usuarios WHERE session_id = ?',
            [sessionId]
        );

        return resultado.affectedRows > 0;
    }

}

module.exports = UserModel;
