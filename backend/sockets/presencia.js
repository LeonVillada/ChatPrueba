function crearPresencia(io) {
    const usuariosConectados = new Map();

    function emitirUsuariosConectados() {
        const usuarios = Array.from(usuariosConectados.values()).map(
            ({ id, nombre }) => ({ id, nombre })
        );

        io.emit('usuarios:conectados', usuarios);
    }

    function conectar(socket, usuario) {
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
        emitirUsuariosConectados();
    }

    function desconectar(socket, usuario) {
        const presencia = usuariosConectados.get(usuario.id);

        if (!presencia) {
            return;
        }

        presencia.sockets.delete(socket.id);

        if (presencia.sockets.size === 0) {
            usuariosConectados.delete(usuario.id);
        }

        emitirUsuariosConectados();
    }

    function obtener(usuarioId) {
        return usuariosConectados.get(usuarioId) || null;
    }

    return {
        conectar,
        desconectar,
        obtener
    };
}

module.exports = crearPresencia;
