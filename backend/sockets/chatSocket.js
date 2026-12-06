const MensajeModel = require('../models/mensajeModel');
const UserModel = require('../models/userModel');

const SALA_CHAT = 'chat:general';

function configurarChatSocket(io) {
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
                id: usuario.id,
                nombre: usuario.nombre
            };

            return next();
        } catch (error) {
            console.error('Error al validar la sesión del socket:', error);
            return next(new Error('No fue posible validar la sesión'));
        }
    });

    io.on('connection', (socket) => {
        socket.join(SALA_CHAT);

        socket.on('mensaje:enviar', async (datos, confirmar) => {
            const contenido = datos && typeof datos.contenido === 'string'
                ? datos.contenido.trim()
                : '';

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
                    socket.data.usuario.id,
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
    });
}

module.exports = configurarChatSocket;
