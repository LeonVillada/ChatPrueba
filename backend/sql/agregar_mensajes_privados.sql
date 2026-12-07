USE chat_prueba;

ALTER TABLE mensajes
    ADD COLUMN destinatario_id INT NULL AFTER usuario_id;

ALTER TABLE mensajes
    ADD KEY idx_mensajes_conversacion (usuario_id, destinatario_id, fecha_envio);

ALTER TABLE mensajes
    ADD KEY idx_mensajes_destinatario (destinatario_id);

ALTER TABLE mensajes
    ADD CONSTRAINT fk_mensajes_destinatario
        FOREIGN KEY (destinatario_id)
        REFERENCES usuarios (id)
        ON UPDATE CASCADE;
