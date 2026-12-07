import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const SESSION_KEY = 'chat-prueba-usuario'

function cargarUsuarioGuardado() {
  try {
    const usuario = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    return usuario && typeof usuario.sessionId === 'string' ? usuario : null
  } catch {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
}

function combinarMensajes(...grupos) {
  const mensajesPorId = new Map()

  grupos.flat().forEach((mensaje) => {
    mensajesPorId.set(mensaje.id, mensaje)
  })

  return Array.from(mensajesPorId.values()).sort(
    (primero, segundo) =>
      new Date(primero.fecha_envio).getTime() -
      new Date(segundo.fecha_envio).getTime(),
  )
}

function obtenerIniciales(nombre) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join('')
}

function formatearHora(fecha) {
  const valor = new Date(fecha)

  if (Number.isNaN(valor.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(valor)
}

function App() {
  const [usuario, setUsuario] = useState(cargarUsuarioGuardado)
  const [estadoConexion, setEstadoConexion] = useState(
    usuario ? 'connecting' : 'disconnected',
  )
  const [nombre, setNombre] = useState('')
  const [borrador, setBorrador] = useState('')
  const [mensajes, setMensajes] = useState([])
  const [cargandoHistorial, setCargandoHistorial] = useState(true)
  const [errorIngreso, setErrorIngreso] = useState('')
  const [errorChat, setErrorChat] = useState('')
  const [ingresando, setIngresando] = useState(false)
  const socketRef = useRef(null)
  const finalConversacionRef = useRef(null)

  useEffect(() => {
    if (!usuario) {
      return undefined
    }

    let activo = true
    const socket = io(API_URL, {
      auth: { sessionId: usuario.sessionId },
    })

    socketRef.current = socket

    socket.on('connect', () => {
      if (activo) {
        setEstadoConexion('connected')
      }
    })

    socket.on('disconnect', () => {
      if (activo) {
        setEstadoConexion('disconnected')
      }
    })

    socket.on('connect_error', (error) => {
      if (activo) {
        setEstadoConexion('disconnected')
        setErrorChat(
          error.message === 'La sesión no es válida' ||
            error.message === 'No se encontró la sesión'
            ? error.message
            : 'No fue posible conectar con el chat.',
        )
      }
    })

    socket.on('mensaje:nuevo', (mensaje) => {
      if (activo) {
        setMensajes((actuales) => combinarMensajes(actuales, [mensaje]))
      }
    })

    async function cargarHistorial() {
      try {
        const respuesta = await fetch(`${API_URL}/api/mensajes/historial`)
        const datos = await respuesta.json()

        if (!respuesta.ok) {
          throw new Error(datos.mensaje || 'No fue posible cargar el historial')
        }

        if (activo) {
          setMensajes((actuales) =>
            combinarMensajes(datos.mensajes || [], actuales),
          )
        }
      } catch (error) {
        if (activo) {
          setErrorChat(`No se pudo cargar el historial. ${error.message}`)
        }
      } finally {
        if (activo) {
          setCargandoHistorial(false)
        }
      }
    }

    cargarHistorial()

    return () => {
      activo = false
      socket.disconnect()

      if (socketRef.current === socket) {
        socketRef.current = null
      }
    }
  }, [usuario])

  useEffect(() => {
    finalConversacionRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes])

  async function ingresar(evento) {
    evento.preventDefault()
    setErrorIngreso('')

    const nombreLimpio = nombre.trim()

    if (nombreLimpio.length < 2 || nombreLimpio.length > 30) {
      setErrorIngreso('El nombre debe tener entre 2 y 30 caracteres.')
      return
    }

    setIngresando(true)

    try {
      const respuesta = await fetch(`${API_URL}/api/usuarios/ingresar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: nombreLimpio }),
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || 'No fue posible ingresar al chat.')
      }

      localStorage.setItem(SESSION_KEY, JSON.stringify(datos.usuario))
      setEstadoConexion('connecting')
      setUsuario(datos.usuario)
    } catch (error) {
      setErrorIngreso(error.message || 'No fue posible ingresar al chat.')
    } finally {
      setIngresando(false)
    }
  }

  function enviarMensaje(evento) {
    evento.preventDefault()
    setErrorChat('')

    const contenido = borrador.trim()
    const socket = socketRef.current

    if (!contenido || !socket || !socket.connected) {
      return
    }

    socket.emit('mensaje:enviar', { contenido }, (resultado) => {
      if (!resultado || !resultado.ok) {
        setErrorChat(
          (resultado && resultado.mensaje) || 'No fue posible enviar el mensaje.',
        )
        return
      }

      setBorrador('')
    })
  }

  const conectado = estadoConexion === 'connected'

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="ChatPrueba, inicio">
          <span className="brand-mark" aria-hidden="true">c</span>
          <span>ChatPrueba</span>
        </a>
        <span className="topbar-caption">Un espacio para conversar</span>
      </header>

      <main className={`main-content ${usuario ? 'main-content-chat' : ''}`}>
        <section className="intro">
          <p className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            CONVERSACIÓN ABIERTA
          </p>
          <h1>
            Las buenas ideas
            <br />
            empiezan hablando<span>.</span>
          </h1>
          <p className="intro-copy">
            Un chat sencillo para encontrarnos, compartir ideas y conversar en
            tiempo real.
          </p>
          <div className="intro-note">
            <span aria-hidden="true">01</span>
            <p>No necesitas correo ni contraseña. Elige un nombre y listo.</p>
          </div>
        </section>

        {!usuario ? (
          <section className="join-card" aria-labelledby="join-title">
            <div className="card-kicker">BIENVENIDO/A</div>
            <h2 id="join-title">Entra a la conversación</h2>
            <p className="card-copy">
              ¿Cómo quieres que te llamemos en la sala?
            </p>

            <form className="join-form" onSubmit={ingresar}>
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
              {errorIngreso && (
                <p className="form-error" role="alert">
                  {errorIngreso}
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
        ) : (
          <section className="chat-panel" aria-label="Chat general">
            <header className="chat-header">
              <div className="room-icon" aria-hidden="true">#</div>
              <div className="room-heading">
                <h2>Sala general</h2>
                <p>Una conversación para todos</p>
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
            </header>

            <div className="message-list" aria-live="polite" role="log">
              <div className="conversation-note">
                <span>MENSAJES RECIENTES</span>
                <p>Se muestran hasta los últimos 50 mensajes.</p>
              </div>

              {cargandoHistorial && mensajes.length === 0 && (
                <p className="empty-state">Cargando la conversación…</p>
              )}

              {!cargandoHistorial && mensajes.length === 0 && (
                <div className="empty-state">
                  <span className="empty-icon" aria-hidden="true">✳</span>
                  <p>Aún no hay mensajes. Puedes iniciar la conversación.</p>
                </div>
              )}

              {mensajes.map((mensaje) => {
                const propio = mensaje.usuario_id === usuario.id

                return (
                  <article
                    className={`message-row ${propio ? 'message-row-own' : ''}`}
                    key={mensaje.id}
                  >
                    <div className="message-avatar" aria-hidden="true">
                      {obtenerIniciales(mensaje.usuario_nombre || '?')}
                    </div>
                    <div className="message-content">
                      <div className="message-meta">
                        <strong>
                          {propio ? 'Tú' : mensaje.usuario_nombre}
                        </strong>
                        <time dateTime={mensaje.fecha_envio}>
                          {formatearHora(mensaje.fecha_envio)}
                        </time>
                      </div>
                      <p className="message-bubble">{mensaje.contenido}</p>
                    </div>
                  </article>
                )
              })}

              <div ref={finalConversacionRef} />
            </div>

            <form className="composer" onSubmit={enviarMensaje}>
              <label className="visually-hidden" htmlFor="mensaje">
                Escribe un mensaje
              </label>
              <input
                autoComplete="off"
                id="mensaje"
                maxLength={1000}
                onChange={(evento) => setBorrador(evento.target.value)}
                placeholder={
                  conectado ? 'Escribe tu mensaje…' : 'Conectando con la sala…'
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

            {errorChat && (
              <p className="chat-error" role="alert">
                {errorChat}
              </p>
            )}

            <footer className="chat-footer">
              <span>
                Conversando como <strong>{usuario.nombre}</strong>
              </span>
              <span>Respeto y buena onda.</span>
            </footer>
          </section>
        )}
      </main>

      <footer className="page-footer">
        <span>ChatPrueba</span>
        <span>Una conversación a la vez.</span>
      </footer>
    </div>
  )
}

export default App
