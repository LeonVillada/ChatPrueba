const MensajeModel = require('../models/mensajeModel');
const UserModel = require('../models/userModel');

const SALA_CHAT = 'chat:general';

function obtenerContenido(datos) {
    return datos && typeof datos.contenido === 'string'
        ? datos.contenido.trim()
        : '';
}

function configurarChatSocket(io) {
    const usuariosConectados = new Map();

    function emitirUsuariosConectados() {
        const usuarios = Array.from(usuariosConectados.values()).map(
            ({ id, nombre }) => ({ id, nombre })
        );

        io.emit('usuarios:conectados', usuarios);
    }

    io.use(async (socket, next) => {
        const auth = socket.handshake.auth || {};
        const { sessionId } = auth;

        if (typeof sessionId !== 'string' || sessionId.length !== 36) {
            return next(new Error('La sesión no es válida'));
        }

        try {
            const usuario = await UserModel.buscarPorSesion(sessionId);

            if (!usuario) {
                return next(new Error('No se encontró la sesión'));
            }

            socket.data.usuario = {
                id: Number(usuario.id),
                nombre: usuario.nombre
            };

            return next();
        } catch (error) {
            console.error('Error al validar la sesión del socket:', error);
            return next(new Error('No fue posible validar la sesión'));
        }
    });

    io.on('connection', (socket) => {
        const usuario = socket.data.usuario;
        let presencia = usuariosConectados.get(usuario.id);

        if (!presencia) {
            presencia = {
                id: usuario.id,
                nombre: usuario.nombre,
                sockets: new Set()
            };
            usuariosConectados.set(usuario.id, presencia);
        }

        presencia.sockets.add(socket.id);
        socket.join(SALA_CHAT);
        emitirUsuariosConectados();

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

            const destinatario = usuariosConectados.get(destinatarioId);

            if (!destinatario) {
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

                const remitenteEnLinea = usuariosConectados.get(usuario.id);
                const destinatarioEnLinea =
                    usuariosConectados.get(destinatarioId);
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

        socket.on('disconnect', () => {
            const usuarioEnLinea = usuariosConectados.get(usuario.id);

            if (!usuarioEnLinea) {
                return;
            }

            usuarioEnLinea.sockets.delete(socket.id);

            if (usuarioEnLinea.sockets.size === 0) {
                usuariosConectados.delete(usuario.id);
            }

            emitirUsuariosConectados();
        });
    });
}

module.exports = configurarChatSocket;
