import { ChatPanel } from './components/ChatPanel'
import { JoinForm } from './components/JoinForm'
import { OnlineUsersPanel } from './components/OnlineUsersPanel'
import { useChatSession } from './hooks/useChatSession'
import './App.css'

function App() {
  const chat = useChatSession()
  const conectado = chat.estadoConexion === 'connected'

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="ChatPrueba, inicio">
          <span className="brand-mark" aria-hidden="true">c</span>
          <span>ChatPrueba</span>
        </a>
        <span className="topbar-caption">Un espacio para conversar</span>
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
