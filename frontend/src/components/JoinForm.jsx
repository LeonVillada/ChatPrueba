import { useState } from 'react'
import './JoinForm.css'

export function JoinForm({ error, ingresando, onSubmit }) {
  const [nombre, setNombre] = useState('')

  function enviarFormulario(evento) {
    evento.preventDefault()
    onSubmit(nombre)
  }

  return (
    <section className="join-card" aria-labelledby="join-title">
      <div className="card-kicker">BIENVENIDO/A</div>
      <h2 id="join-title">Entra a la conversación</h2>
      <p className="card-copy">¿Cómo quieres que te llamemos en la sala?</p>

      <form className="join-form" onSubmit={enviarFormulario}>
        <label htmlFor="nombre">Tu nombre</label>
        <input
          autoComplete="nickname"
          id="nombre"
          maxLength={30}
          minLength={2}
          onChange={(evento) => setNombre(evento.target.value)}
          placeholder="Por ejemplo, Alex"
          value={nombre}
          required
        />
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="primary-button" disabled={ingresando} type="submit">
          {ingresando ? 'Ingresando…' : 'Entrar a la sala'}
          <span aria-hidden="true">→</span>
        </button>
      </form>

      <p className="privacy-note">
        Tu nombre solo se usa para identificar tus mensajes.
      </p>
    </section>
  )
}
