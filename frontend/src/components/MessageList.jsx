import { Fragment, useEffect, useRef } from 'react'
import {
  formatearFechaCompleta,
  formatearHora,
  obtenerClaveDia,
  obtenerIniciales,
} from '../utils/chat'
import './MessageList.css'

export function MessageList({ cargando, conversacionPrivada, mensajes, usuario }) {
  const finalConversacionRef = useRef(null)

  useEffect(() => {
    finalConversacionRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes])

  return (
    <div className="message-list" aria-live="polite" role="log">
      <div className="conversation-note">
        <span>
          {conversacionPrivada ? 'MENSAJES PRIVADOS' : 'MENSAJES RECIENTES'}
        </span>
        <p>
          {conversacionPrivada
            ? 'Estos mensajes no aparecen en la sala general.'
            : 'Se muestran hasta los últimos 50 mensajes.'}
        </p>
      </div>

      {cargando && mensajes.length === 0 && (
        <p className="empty-state">Cargando la conversación…</p>
      )}

      {!cargando && mensajes.length === 0 && (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">✳</span>
          <p>
            {conversacionPrivada
              ? 'Aún no hay mensajes. Puedes saludar primero.'
              : 'Aún no hay mensajes. Puedes iniciar la conversación.'}
          </p>
        </div>
      )}

      {mensajes.map((mensaje, index) => {
        const propio = Number(mensaje.usuario_id) === Number(usuario.id)
        const claveDia = obtenerClaveDia(mensaje.fecha_envio)
        const claveDiaAnterior =
          index > 0
            ? obtenerClaveDia(mensajes[index - 1].fecha_envio)
            : null

        return (
          <Fragment key={mensaje.id}>
            {claveDia && claveDia !== claveDiaAnterior && (
              <div className="message-date-divider">
                <time dateTime={mensaje.fecha_envio}>
                  {formatearFechaCompleta(mensaje.fecha_envio)}
                </time>
              </div>
            )}
            <article
              className={`message-row ${propio ? 'message-row-own' : ''}`}
            >
              <div className="message-avatar" aria-hidden="true">
                {obtenerIniciales(mensaje.usuario_nombre || '?')}
              </div>
              <div className="message-content">
                <div className="message-meta">
                  <strong>{propio ? 'Tú' : mensaje.usuario_nombre}</strong>
                  <time dateTime={mensaje.fecha_envio}>
                    {formatearHora(mensaje.fecha_envio)}
                  </time>
                </div>
                <p className="message-bubble">{mensaje.contenido}</p>
              </div>
            </article>
          </Fragment>
        )
      })}

      <div ref={finalConversacionRef} />
    </div>
  )
}
