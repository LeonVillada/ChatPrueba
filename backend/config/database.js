const mysql =  require('mysql2/promise');
require('dotenv').config();

// crear un grupo de conexiones a MariaDB
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
})

const probarConexion = async () => {
    try {
        const conexion = await pool.getConnection();

        console.log('Conexión con MariaDB establecida conrrectamente');

        conexion.release();

    } catch (error) {
        console.log('Error al conectar con MariaDB: ' + error.message);
    }
};

module.exports = {
    pool, 
    probarConexion
}