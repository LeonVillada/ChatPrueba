CREATE DATABASE IF NOT EXISTS chat_prueba
    CHARACTER SET utf8mb4;

USE chat_prueba;

CREATE TABLE IF NOT EXISTS usuarios (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(30) NOT NULL,
    session_id VARCHAR(36) NOT NULL,
    fecha_ingreso DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ultima_conexion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_usuarios_session_id (session_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS mensajes (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(30) NULL,
    usuario_id INT NOT NULL,
    destinatario_id INT NULL,
    contenido VARCHAR(1000) NOT NULL,
    fecha_envio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_mensajes_fecha (fecha_envio),
    KEY idx_mensajes_usuario (usuario_id),
    KEY idx_mensajes_conversacion (usuario_id, destinatario_id, fecha_envio),
    KEY idx_mensajes_destinatario (destinatario_id),
    CONSTRAINT fk_mensajes_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id)
        ON UPDATE CASCADE,
    CONSTRAINT fk_mensajes_destinatario
        FOREIGN KEY (destinatario_id)
        REFERENCES usuarios (id)
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
