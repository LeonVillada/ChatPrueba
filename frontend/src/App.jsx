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
  const [mensajesPrivados, setMensajesPrivados] = useState({})
  const [mensajesPrivadosNoLeidos, setMensajesPrivadosNoLeidos] = useState({})
  const [usuariosEnLinea, setUsuariosEnLinea] = useState([])
  const [conversacionPrivada, setConversacionPrivada] = useState(null)
  const [cargandoHistorial, setCargandoHistorial] = useState(true)
  const [cargandoConversacionPrivada, setCargandoConversacionPrivada] =
    useState(false)
  const [errorIngreso, setErrorIngreso] = useState('')
  const [errorChat, setErrorChat] = useState('')
  const [ingresando, setIngresando] = useState(false)
  const socketRef = useRef(null)
  const conversacionPrivadaRef = useRef(null)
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

    socket.on('usuarios:conectados', (usuarios) => {
      if (activo) {
        setUsuariosEnLinea(usuarios)
      }
    })

    socket.on('mensaje:privado:nuevo', (mensaje) => {
      if (!activo) {
        return
      }

      const otroUsuarioId =
        Number(mensaje.usuario_id) === Number(usuario.id)
          ? Number(mensaje.destinatario_id)
          : Number(mensaje.usuario_id)

      setMensajesPrivados((actuales) => ({
        ...actuales,
        [otroUsuarioId]: combinarMensajes(
          actuales[otroUsuarioId] || [],
          [mensaje],
        ),
      }))

      if (
        Number(conversacionPrivadaRef.current?.id) !== otroUsuarioId
      ) {
        setMensajesPrivadosNoLeidos((actuales) => ({
          ...actuales,
          [otroUsuarioId]: (actuales[otroUsuarioId] || 0) + 1,
        }))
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
  }, [
    mensajes,
    mensajesPrivados,
    conversacionPrivada,
  ])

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

  function mostrarSalaGeneral() {
    conversacionPrivadaRef.current = null
    setConversacionPrivada(null)
    setCargandoConversacionPrivada(false)
    setErrorChat('')
  }

  function abrirConversacionPrivada(destinatario) {
    const socket = socketRef.current

    if (!socket || !socket.connected) {
      setErrorChat('Espera a que el chat se conecte para abrir un privado.')
      return
    }

    conversacionPrivadaRef.current = destinatario
    setConversacionPrivada(destinatario)
    setCargandoConversacionPrivada(true)
    setErrorChat('')

    socket.emit(
      'mensaje:privado:historial',
      { destinatarioId: destinatario.id },
      (resultado) => {
        if (!resultado || !resultado.ok) {
          if (
            Number(conversacionPrivadaRef.current?.id) ===
            Number(destinatario.id)
          ) {
            setErrorChat(
              resultado?.mensaje ||
                'No fue posible cargar la conversación privada.',
            )
            setCargandoConversacionPrivada(false)
          }
          return
        }

        setMensajesPrivados((actuales) => ({
          ...actuales,
          [destinatario.id]: combinarMensajes(
            actuales[destinatario.id] || [],
            resultado.mensajes || [],
          ),
        }))
        setMensajesPrivadosNoLeidos((actuales) => ({
          ...actuales,
          [destinatario.id]: 0,
        }))

        if (
          Number(conversacionPrivadaRef.current?.id) ===
          Number(destinatario.id)
        ) {
          setCargandoConversacionPrivada(false)
        }
      },
    )
  }

  function salirDelChat() {
    socketRef.current?.disconnect()
    socketRef.current = null
    conversacionPrivadaRef.current = null
    localStorage.removeItem(SESSION_KEY)
    setUsuario(null)
    setEstadoConexion('disconnected')
    setBorrador('')
    setMensajes([])
    setMensajesPrivados({})
    setMensajesPrivadosNoLeidos({})
    setUsuariosEnLinea([])
    setConversacionPrivada(null)
    setCargandoHistorial(true)
    setErrorChat('')
  }

  function enviarMensaje(evento) {
    evento.preventDefault()
    setErrorChat('')

    const contenido = borrador.trim()
    const socket = socketRef.current

    if (!contenido || !socket || !socket.connected) {
      return
    }

    const eventoSocket = conversacionPrivada
      ? 'mensaje:privado:enviar'
      : 'mensaje:enviar'
    const datosSocket = conversacionPrivada
      ? { contenido, destinatarioId: conversacionPrivada.id }
      : { contenido }

    socket.emit(eventoSocket, datosSocket, (resultado) => {
      if (!resultado || !resultado.ok) {
        setErrorChat(
          resultado?.mensaje || 'No fue posible enviar el mensaje.',
        )
        return
      }

      setBorrador('')
    })
  }

  const conectado = estadoConexion === 'connected'
  const otrosUsuariosEnLinea = usuariosEnLinea.filter(
    (conectadoUsuario) => Number(conectadoUsuario.id) !== Number(usuario?.id),
  )
  const mensajesConversacion = conversacionPrivada
    ? mensajesPrivados[conversacionPrivada.id] || []
    : mensajes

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
          {usuario && (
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
                onClick={mostrarSalaGeneral}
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
              {otrosUsuariosEnLinea.length === 0 ? (
                <p className="no-contacts">
                  Cuando alguien más se conecte, podrás escribirle en privado.
                </p>
              ) : (
                <div className="contact-list">
                  {otrosUsuariosEnLinea.map((contacto) => (
                    <button
                      aria-pressed={
                        Number(conversacionPrivada?.id) ===
                        Number(contacto.id)
                      }
                      className={`contact-item ${
                        Number(conversacionPrivada?.id) ===
                        Number(contacto.id)
                          ? 'is-selected'
                          : ''
                      }`}
                      key={contacto.id}
                      onClick={() => abrirConversacionPrivada(contacto)}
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
          )}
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
          <section
            className="chat-panel"
            aria-label={
              conversacionPrivada ? 'Conversación privada' : 'Chat general'
            }
          >
            <header className="chat-header">
              <div className="room-icon" aria-hidden="true">#</div>
              <div className="room-heading">
                <h2>
                  {conversacionPrivada
                    ? conversacionPrivada.nombre
                    : 'Sala general'}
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
              <button
                className="logout-button"
                onClick={salirDelChat}
                type="button"
              >
                Salir
              </button>
            </header>

            <div className="message-list" aria-live="polite" role="log">
              <div className="conversation-note">
                <span>
                  {conversacionPrivada
                    ? 'MENSAJES PRIVADOS'
                    : 'MENSAJES RECIENTES'}
                </span>
                <p>
                  {conversacionPrivada
                    ? 'Estos mensajes no aparecen en la sala general.'
                    : 'Se muestran hasta los últimos 50 mensajes.'}
                </p>
              </div>

              {(conversacionPrivada
                ? cargandoConversacionPrivada
                : cargandoHistorial) &&
                mensajesConversacion.length === 0 && (
                  <p className="empty-state">Cargando la conversación…</p>
              )}

              {!(conversacionPrivada
                ? cargandoConversacionPrivada
                : cargandoHistorial) &&
                mensajesConversacion.length === 0 && (
                <div className="empty-state">
                  <span className="empty-icon" aria-hidden="true">✳</span>
                  <p>
                    {conversacionPrivada
                      ? 'Aún no hay mensajes. Puedes saludar primero.'
                      : 'Aún no hay mensajes. Puedes iniciar la conversación.'}
                  </p>
                </div>
              )}

              {mensajesConversacion.map((mensaje) => {
                const propio =
                  Number(mensaje.usuario_id) === Number(usuario.id)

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

            {errorChat && (
              <p className="chat-error" role="alert">
                {errorChat}
              </p>
            )}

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
