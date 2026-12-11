import { ChatPanel } from './components/ChatPanel'
import { JoinForm } from './components/JoinForm'
import { OnlineUsersPanel } from './components/OnlineUsersPanel'
import { useChatSession } from './hooks/useChatSession'
import { useTheme } from './hooks/useTheme'
import './App.css'

function App() {
  const chat = useChatSession()
  const { tema, alternarTema } = useTheme()
  const conectado = chat.estadoConexion === 'connected'

  return (
    <div className="app-shell" data-theme={tema}>
      <header className="topbar">
        <a className="brand" href="/" aria-label="ChatPrueba, inicio">
          <span className="brand-mark" aria-hidden="true">c</span>
          <span>ChatPrueba</span>
        </a>
        <div className="topbar-actions">
          <span className="topbar-caption">Un espacio para conversar</span>
          <button
            aria-label={
              tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
            }
            aria-pressed={tema === 'dark'}
            className="theme-toggle"
            onClick={alternarTema}
            title={tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            type="button"
          >
            {tema === 'dark' ? (
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="M20.2 15.6A8.5 8.5 0 0 1 8.4 3.8 8.5 8.5 0 1 0 20.2 15.6Z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <main className={`main-content ${chat.usuario ? 'main-content-chat' : ''}`}>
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
          {chat.usuario && (
            <OnlineUsersPanel
              conversacionPrivada={chat.conversacionPrivada}
              mensajesPrivadosNoLeidos={chat.mensajesPrivadosNoLeidos}
              onAbrirPrivado={chat.abrirConversacionPrivada}
              onMostrarGeneral={chat.mostrarSalaGeneral}
              usuario={chat.usuario}
              usuariosEnLinea={chat.usuariosEnLinea}
            />
          )}
        </section>

        {chat.usuario ? (
          <ChatPanel
            cargando={
              chat.conversacionPrivada
                ? chat.cargandoConversacionPrivada
                : chat.cargandoHistorial
            }
            conectado={conectado}
            conversacionPrivada={chat.conversacionPrivada}
            error={chat.errorChat}
            estadoConexion={chat.estadoConexion}
            mensajes={chat.mensajesConversacion}
            onEnviar={chat.enviarMensaje}
            onSalir={chat.salirDelChat}
            usuario={chat.usuario}
          />
        ) : (
          <JoinForm
            error={chat.errorIngreso}
            ingresando={chat.ingresando}
            onSubmit={chat.ingresar}
          />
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
