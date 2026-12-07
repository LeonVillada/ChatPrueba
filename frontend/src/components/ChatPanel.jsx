import { MessageComposer } from './MessageComposer'
import { MessageList } from './MessageList'
import './ChatPanel.css'

export function ChatPanel({
  cargando,
  conectado,
  conversacionPrivada,
  error,
  estadoConexion,
  mensajes,
  onEnviar,
  onSalir,
  usuario,
}) {
  return (
    <section
      className="chat-panel"
      aria-label={conversacionPrivada ? 'Conversación privada' : 'Chat general'}
    >
      <header className="chat-header">
        <div className="room-icon" aria-hidden="true">#</div>
        <div className="room-heading">
          <h2>
            {conversacionPrivada ? conversacionPrivada.nombre : 'Sala general'}
          </h2>
          <p>
            {conversacionPrivada
              ? 'Conversación privada'
              : 'Una conversación para todos'}
          </p>
        </div>
        <div
          className={`connection-status ${conectado ? 'is-connected' : ''}`}
          role="status"
        >
          <span className="status-dot" aria-hidden="true" />
          {conectado
            ? 'En línea'
            : estadoConexion === 'connecting'
              ? 'Conectando'
              : 'Desconectado'}
        </div>
        <button className="logout-button" onClick={onSalir} type="button">
          Salir
        </button>
      </header>

      <MessageList
        cargando={cargando}
        conversacionPrivada={conversacionPrivada}
        mensajes={mensajes}
        usuario={usuario}
      />

      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      <MessageComposer
        key={conversacionPrivada ? conversacionPrivada.id : 'general'}
        conectado={conectado}
        conversacionPrivada={conversacionPrivada}
        onEnviar={onEnviar}
      />

      <footer className="chat-footer">
        <span>
          Conversando como <strong>{usuario.nombre}</strong>
        </span>
        <span>
          {conversacionPrivada
            ? 'Mensaje solo para esta persona.'
            : 'Respeto y buena onda.'}
        </span>
      </footer>
    </section>
  )
}
