-- Ejecutar sobre la base chat_prueba que ya existe.
-- Amplia el campo para aceptar el UUID de 36 caracteres generado por Node.js.
ALTER TABLE usuarios
    MODIFY COLUMN session_id VARCHAR(36) NOT NULL;

-- El backend obtiene el nombre desde usuarios y no lo duplica en mensajes.
-- Se permite NULL para conservar esta columna existente sin bloquear inserciones.
ALTER TABLE mensajes
    MODIFY COLUMN nombre VARCHAR(30) NULL;
