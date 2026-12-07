import { obtenerIniciales } from '../utils/chat'
import './OnlineUsersPanel.css'

export function OnlineUsersPanel({
  conversacionPrivada,
  mensajesPrivadosNoLeidos,
  onAbrirPrivado,
  onMostrarGeneral,
  usuario,
  usuariosEnLinea,
}) {
  const otrosUsuarios = usuariosEnLinea.filter(
    (conectado) => Number(conectado.id) !== Number(usuario.id),
  )

  return (
    <section className="online-panel" aria-label="Usuarios conectados">
      <header className="online-panel-heading">
        <h2>Conectados ahora</h2>
        <span>{usuariosEnLinea.length}</span>
      </header>
      <button
        aria-pressed={!conversacionPrivada}
        className={`contact-item general-contact ${
          !conversacionPrivada ? 'is-selected' : ''
        }`}
        onClick={onMostrarGeneral}
        type="button"
      >
        <span className="contact-avatar general-avatar">#</span>
        <span className="contact-details">
          <strong>Sala general</strong>
          <span>Hablar con todos</span>
        </span>
      </button>
      <div className="online-user-self">
        <span className="contact-avatar">
          {obtenerIniciales(usuario.nombre)}
        </span>
        <span className="contact-details">
          <strong>{usuario.nombre} (tú)</strong>
          <span>En línea</span>
        </span>
        <span className="online-dot" aria-label="En línea" />
      </div>
      {otrosUsuarios.length === 0 ? (
        <p className="no-contacts">
          Cuando alguien más se conecte, podrás escribirle en privado.
        </p>
      ) : (
        <div className="contact-list">
          {otrosUsuarios.map((contacto) => (
            <button
              aria-pressed={
                Number(conversacionPrivada?.id) === Number(contacto.id)
              }
              className={`contact-item ${
                Number(conversacionPrivada?.id) === Number(contacto.id)
                  ? 'is-selected'
                  : ''
              }`}
              key={contacto.id}
              onClick={() => onAbrirPrivado(contacto)}
              type="button"
            >
              <span className="contact-avatar">
                {obtenerIniciales(contacto.nombre)}
              </span>
              <span className="contact-details">
                <strong>{contacto.nombre}</strong>
                <span>En línea · mensaje privado</span>
              </span>
              {(mensajesPrivadosNoLeidos[contacto.id] || 0) > 0 && (
                <span className="unread-badge">
                  {mensajesPrivadosNoLeidos[contacto.id]}
                </span>
              )}
              <span className="online-dot" aria-label="En línea" />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
