const UserModel = require('../models/userModel');
const configurarMensajesSocket = require('./mensajesSocket');
const crearPresencia = require('./presencia');
const { SALA_CHAT } = require('./salas');

function configurarChatSocket(io) {
    const presencia = crearPresencia(io);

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

        socket.join(SALA_CHAT);
        presencia.conectar(socket, usuario);
        configurarMensajesSocket(io, socket, presencia);

        socket.on('disconnect', () => {
            presencia.desconectar(socket, usuario);
        });
    });
}

module.exports = configurarChatSocket;
