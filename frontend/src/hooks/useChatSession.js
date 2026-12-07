import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'
import { combinarMensajes } from '../utils/chat'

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

export function useChatSession() {
  const [usuario, setUsuario] = useState(cargarUsuarioGuardado)
  const [estadoConexion, setEstadoConexion] = useState(
    usuario ? 'connecting' : 'disconnected',
  )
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
      if (!activo) {
        return
      }

      setEstadoConexion('disconnected')
      if (
        error.message === 'La sesión no es válida' ||
        error.message === 'No se encontró la sesión'
      ) {
        activo = false
        socket.disconnect()
        localStorage.removeItem(SESSION_KEY)
        setUsuario(null)
        setErrorIngreso('Tu sesión ya no es válida. Ingresa de nuevo.')
        setMensajes([])
        setMensajesPrivados({})
        setMensajesPrivadosNoLeidos({})
        setUsuariosEnLinea([])
        setConversacionPrivada(null)
        setCargandoHistorial(true)
        setCargandoConversacionPrivada(false)
        conversacionPrivadaRef.current = null
      } else {
        setErrorChat('No fue posible conectar con el chat.')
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

      if (Number(conversacionPrivadaRef.current?.id) !== otroUsuarioId) {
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

  async function ingresar(nombre) {
    setErrorIngreso('')
    const nombreLimpio = nombre.trim()

    if (nombreLimpio.length < 2 || nombreLimpio.length > 30) {
      setErrorIngreso('El nombre debe tener entre 2 y 30 caracteres.')
      return false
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
      return true
    } catch (error) {
      setErrorIngreso(error.message || 'No fue posible ingresar al chat.')
      return false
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
    setMensajes([])
    setMensajesPrivados({})
    setMensajesPrivadosNoLeidos({})
    setUsuariosEnLinea([])
    setConversacionPrivada(null)
    setCargandoHistorial(true)
    setCargandoConversacionPrivada(false)
    setErrorChat('')
  }

  function enviarMensaje(contenido) {
    const socket = socketRef.current
    const texto = contenido.trim()

    if (!texto || !socket || !socket.connected) {
      setErrorChat('Espera a que el chat se conecte antes de enviar.')
      return Promise.resolve(false)
    }

    setErrorChat('')
    const evento = conversacionPrivada
      ? 'mensaje:privado:enviar'
      : 'mensaje:enviar'
    const datos = conversacionPrivada
      ? { contenido: texto, destinatarioId: conversacionPrivada.id }
      : { contenido: texto }

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        setErrorChat('No se recibió confirmación del envío. Inténtalo de nuevo.')
        resolve(false)
      }, 15000)

      socket.emit(evento, datos, (resultado) => {
        clearTimeout(timeout)

        if (!resultado || !resultado.ok) {
          setErrorChat(
            resultado?.mensaje || 'No fue posible enviar el mensaje.',
          )
          resolve(false)
          return
        }

        resolve(true)
      })
    })
  }

  const mensajesConversacion = conversacionPrivada
    ? mensajesPrivados[conversacionPrivada.id] || []
    : mensajes

  return {
    usuario,
    estadoConexion,
    mensajesConversacion,
    mensajesPrivadosNoLeidos,
    usuariosEnLinea,
    conversacionPrivada,
    cargandoHistorial,
    cargandoConversacionPrivada,
    errorIngreso,
    errorChat,
    ingresando,
    ingresar,
    mostrarSalaGeneral,
    abrirConversacionPrivada,
    salirDelChat,
    enviarMensaje,
  }
}
