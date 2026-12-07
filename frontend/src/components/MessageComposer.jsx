import { useState } from 'react'
import './MessageComposer.css'

export function MessageComposer({
  conectado,
  conversacionPrivada,
  onEnviar,
}) {
  const [borrador, setBorrador] = useState('')

  async function enviar(evento) {
    evento.preventDefault()
    const enviado = await onEnviar(borrador)

    if (enviado) {
      setBorrador('')
    }
  }

  return (
    <form className="composer" onSubmit={enviar}>
      <label className="visually-hidden" htmlFor="mensaje">
        Escribe un mensaje
      </label>
      <input
        autoComplete="off"
        id="mensaje"
        maxLength={1000}
        onChange={(evento) => setBorrador(evento.target.value)}
        placeholder={
          !conectado
            ? 'Conectando con la sala…'
            : conversacionPrivada
              ? `Mensaje privado para ${conversacionPrivada.nombre}…`
              : 'Escribe un mensaje…'
        }
        value={borrador}
        disabled={!conectado}
      />
      <button
        aria-label="Enviar mensaje"
        className="send-button"
        disabled={!conectado || !borrador.trim()}
        type="submit"
      >
        <span aria-hidden="true">↑</span>
      </button>
    </form>
  )
}
