const MensajeModel = require('../models/mensajeModel');
const UserModel = require('../models/userModel');
const { SALA_CHAT } = require('./salas');

function obtenerContenido(datos) {
    return datos && typeof datos.contenido === 'string'
        ? datos.contenido.trim()
        : '';
}

function configurarMensajesSocket(io, socket, presencia) {
    const usuario = socket.data.usuario;

    socket.on('mensaje:enviar', async (datos, confirmar) => {
        const contenido = obtenerContenido(datos);

        if (!contenido || contenido.length > 1000) {
            if (typeof confirmar === 'function') {
                confirmar({
                    ok: false,
                    mensaje: 'El mensaje debe tener entre 1 y 1000 caracteres'
                });
            }

            return;
        }

        try {
            const mensajeId = await MensajeModel.crear(
                usuario.id,
                contenido
            );
            const mensaje = await MensajeModel.obtenerPorId(mensajeId);

            if (!mensaje) {
                throw new Error('No se encontró el mensaje recién guardado');
            }

            io.to(SALA_CHAT).emit('mensaje:nuevo', mensaje);

            if (typeof confirmar === 'function') {
                confirmar({ ok: true, mensaje });
            }
        } catch (error) {
            console.error('Error al guardar y difundir el mensaje:', error);

            if (typeof confirmar === 'function') {
                confirmar({
                    ok: false,
                    mensaje: 'No fue posible enviar el mensaje'
                });
            }
        }
    });

    socket.on('mensaje:privado:historial', async (datos, confirmar) => {
        const destinatarioId = Number(datos && datos.destinatarioId);

        if (
            !Number.isInteger(destinatarioId) ||
            destinatarioId < 1 ||
            destinatarioId === usuario.id
        ) {
            if (typeof confirmar === 'function') {
                confirmar({ ok: false, mensaje: 'El usuario no es válido' });
            }

            return;
        }

        try {
            const destinatario = await UserModel.buscarPorId(destinatarioId);

            if (!destinatario) {
                if (typeof confirmar === 'function') {
                    confirmar({
                        ok: false,
                        mensaje: 'No se encontró ese usuario'
                    });
                }

                return;
            }

            const mensajes = await MensajeModel.obtenerHistorialPrivado(
                usuario.id,
                destinatarioId
            );

            if (typeof confirmar === 'function') {
                confirmar({ ok: true, mensajes });
            }
        } catch (error) {
            console.error('Error al obtener mensajes privados:', error);

            if (typeof confirmar === 'function') {
                confirmar({
                    ok: false,
                    mensaje: 'No fue posible cargar la conversación privada'
                });
            }
        }
    });

    socket.on('mensaje:privado:enviar', async (datos, confirmar) => {
        const contenido = obtenerContenido(datos);
        const destinatarioId = Number(datos && datos.destinatarioId);

        if (!contenido || contenido.length > 1000) {
            if (typeof confirmar === 'function') {
                confirmar({
                    ok: false,
                    mensaje: 'El mensaje debe tener entre 1 y 1000 caracteres'
                });
            }

            return;
        }

        if (
            !Number.isInteger(destinatarioId) ||
            destinatarioId < 1 ||
            destinatarioId === usuario.id
        ) {
            if (typeof confirmar === 'function') {
                confirmar({ ok: false, mensaje: 'El usuario no es válido' });
            }

            return;
        }

        if (!presencia.obtener(destinatarioId)) {
            if (typeof confirmar === 'function') {
                confirmar({
                    ok: false,
                    mensaje: 'Ese usuario ya no está conectado'
                });
            }

            return;
        }

        try {
            const mensajeId = await MensajeModel.crear(
                usuario.id,
                contenido,
                destinatarioId
            );
            const mensaje = await MensajeModel.obtenerPorId(mensajeId);

            if (!mensaje) {
                throw new Error('No se encontró el mensaje recién guardado');
            }

            const remitenteEnLinea = presencia.obtener(usuario.id);
            const destinatarioEnLinea = presencia.obtener(destinatarioId);
            const sockets = new Set();

            if (remitenteEnLinea) {
                remitenteEnLinea.sockets.forEach((socketId) => {
                    sockets.add(socketId);
                });
            }

            if (destinatarioEnLinea) {
                destinatarioEnLinea.sockets.forEach((socketId) => {
                    sockets.add(socketId);
                });
            }

            sockets.forEach((socketId) => {
                io.to(socketId).emit('mensaje:privado:nuevo', mensaje);
            });

            if (typeof confirmar === 'function') {
                confirmar({ ok: true, mensaje });
            }
        } catch (error) {
            console.error('Error al guardar y enviar el mensaje privado:', error);

            if (typeof confirmar === 'function') {
                confirmar({
                    ok: false,
                    mensaje: 'No fue posible enviar el mensaje privado'
                });
            }
        }
    });
}

module.exports = configurarMensajesSocket;
