# ChatPrueba

Desarrollé ChatPrueba como un espacio de conversación en tiempo real en el que
cualquier persona puede ingresar con un nombre, participar en una sala general
y escribir mensajes privados a otros usuarios conectados. Construí la interfaz
con React y el servidor con Node.js, Express y Socket.IO; para persistir sesiones
y mensajes uso una base de datos compatible con MySQL.

## Qué implementé

- Ingreso al chat con un nombre, sin correo ni contraseña.
- Sala general con un historial de hasta 50 mensajes públicos.
- Conversaciones privadas entre usuarios conectados.
- Fechas completas agrupadas por día en el historial de mensajes.
- Alternancia entre modo claro y oscuro, con preferencia guardada en el navegador.
- Persistencia de usuarios de sesión y mensajes en la base de datos.
- Interfaz adaptable a escritorio y móvil, con componentes separados por
  responsabilidad.

## Tecnologías y requisitos

- Node.js 20.19 o superior, o 22.12 o superior; npm.
- MySQL/MariaDB para desarrollo local.
- TiDB Cloud Starter como base MySQL-compatible para el despliegue actual.
- React 19 y Vite 8 en el frontend.
- Node.js, Express 5, Socket.IO y `mysql2` en el backend.

## Cómo organicé el código

```text
ChatPrueba/
├── .gitignore
├── backend/
│   ├── config/
│   │   └── database.js             # Pool MySQL y comprobación de conexión
│   ├── controllers/                # Lógica de las solicitudes HTTP
│   ├── models/                     # Consultas a usuarios y mensajes
│   ├── routes/                     # Rutas REST
│   ├── sockets/
│   │   ├── chatSocket.js            # Autenticación y ciclo de conexión
│   │   ├── mensajesSocket.js        # Eventos de mensajes públicos y privados
│   │   ├── presencia.js             # Usuarios conectados en esta instancia
│   │   └── salas.js                 # Identificadores de salas
│   ├── sql/                        # Esquema inicial y migraciones
│   ├── .env.example                # Plantilla de configuración local
│   ├── package.json
│   ├── package-lock.json
│   └── servidor.js                 # Inicio de Express y Socket.IO
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatPanel.jsx/.css
│   │   │   ├── JoinForm.jsx/.css
│   │   │   ├── MessageComposer.jsx/.css
│   │   │   ├── MessageList.jsx/.css
│   │   │   └── OnlineUsersPanel.jsx/.css
│   │   ├── hooks/
│   │   │   ├── useChatSession.js   # Estado de sesión y conexión en tiempo real
│   │   │   └── useTheme.js         # Tema visual y preferencia guardada
│   │   ├── utils/chat.js           # Formato, fechas y utilidades de mensajes
│   │   ├── App.jsx                 # Composición de la página
│   │   ├── App.css                 # Estilos del layout principal
│   │   ├── index.css               # Estilos globales y tokens visuales
│   │   └── main.jsx                # Punto de entrada de React
│   ├── .env.example                # URL local del backend
│   ├── .oxlintrc.json              # Configuración del linter
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
└── README.md
```

Separé la interfaz en componentes para que cada pieza visual tenga una
responsabilidad concreta. En `useChatSession.js` concentro la sesión y la
comunicación con el servidor; en el backend separé rutas, controladores, modelos
y sockets. Esta estructura me permite extender la interfaz o agregar lógica de
servidor sin concentrar todo en un solo archivo. Los tokens visuales globales
están en `frontend/src/index.css`, y `useTheme.js` guarda en el navegador la
preferencia entre los modos claro y oscuro.

Los archivos `.env` contienen configuración local y no se suben al repositorio.
Tampoco versiono `node_modules/` ni el resultado generado en `dist/`.

## Cómo ejecuto el proyecto localmente

### 1. Descargo el repositorio

```powershell
git clone https://github.com/LeonVillada/ChatPrueba.git
Set-Location ChatPrueba
```

Si ya tengo una copia local, la actualizo con `git pull`.

### 2. Preparo la base de datos

Para una instalación nueva, ejecuto `backend/sql/esquema.sql` en MySQL o
MariaDB. El script crea la base `chat_prueba` y las tablas para sesiones,
mensajes públicos y mensajes privados.

Si trabajo con una base antigua, primero hago una copia de seguridad. Después
aplico una sola vez `backend/sql/ajustes_para_backend.sql` y
`backend/sql/agregar_mensajes_privados.sql`, en ese orden. No vuelvo a ejecutar
esas migraciones si el esquema ya tiene las columnas e índices que define
`esquema.sql`.

### 3. Configuro el backend

Creo `backend/.env` a partir de la plantilla sólo si todavía no existe:

```powershell
if (-not (Test-Path backend\.env)) {
  Copy-Item backend\.env.example backend\.env
}
```

En `backend/.env` configuro los datos de conexión a mi base local:

| Variable | Uso | Valor local típico |
| --- | --- | --- |
| `PORT` | Puerto del backend | `3000` |
| `DB_HOST` | Host de MySQL/MariaDB | `localhost` |
| `DB_USER` | Usuario de la base | `root` |
| `DB_PASSWORD` | Contraseña de la base | La de mi instalación |
| `DB_NAME` | Nombre de la base | `chat_prueba` |
| `DB_PORT` | Puerto de MySQL/MariaDB | `3306` |
| `DB_SSL` | Activar TLS para la base | `false` localmente |
| `FRONTEND_URL` | Origen adicional permitido por CORS | `http://localhost:5173` |

En una terminal inicio el backend:

```powershell
Set-Location backend
npm install
npm run dev
```

El servidor comprueba la conexión a la base antes de empezar a escuchar.

### 4. Configuro el frontend

En otra terminal, desde la raíz, creo `frontend/.env` si aún no existe y arranco
Vite:

```powershell
if (-not (Test-Path frontend\.env)) {
  Copy-Item frontend\.env.example frontend\.env
}
Set-Location frontend
npm install
npm run dev
```

La variable `VITE_API_URL` apunta por defecto a `http://localhost:3000`. Abro la
dirección que indica Vite, normalmente `http://localhost:5173`. Si Vite utiliza
otro puerto, actualizo `FRONTEND_URL` en `backend/.env` y reinicio el backend.

## Cómo pruebo el sistema

Con el servidor y la base activos, estas son las rutas HTTP que implementé:

| Método | Ruta | Función |
| --- | --- | --- |
| `GET` | `/` | Devuelve el estado básico del servidor |
| `POST` | `/api/usuarios/ingresar` | Crea una sesión; recibe `{"nombre":"Ana"}` |
| `GET` | `/api/mensajes/historial` | Devuelve los últimos 50 mensajes públicos |
| `DELETE` | `/api/usuarios/eliminar` | Intenta eliminar una sesión con `{"sessionId":"..."}` |

La ruta `DELETE` no es la que usa el botón **Salir**: ese botón desconecta el
socket y limpia la sesión del navegador. Además, la base puede impedir la
eliminación de usuarios que tengan mensajes asociados.

Para comprobar el ingreso desde PowerShell, envío una solicitud como esta:

```powershell
Invoke-RestMethod `
  -Uri http://localhost:3000/api/usuarios/ingresar `
  -Method Post `
  -ContentType 'application/json' `
  -Body '{"nombre":"Prueba"}'
```

Para probar la experiencia completa, abro el chat en dos ventanas o navegadores,
ingreso con nombres distintos, verifico la presencia, envío un mensaje público,
abro una conversación privada y pruebo la salida.

### Eventos Socket.IO

Al conectar, el cliente envía `sessionId` para que el servidor valide la sesión.
Después uso estos eventos:

- Del cliente al servidor: `mensaje:enviar`,
  `mensaje:privado:historial` y `mensaje:privado:enviar`.
- Del servidor al cliente: `usuarios:conectados`, `mensaje:nuevo` y
  `mensaje:privado:nuevo`.

## Qué verifico antes de publicar cambios

Desde la raíz del repositorio ejecuto:

```powershell
npm --prefix frontend run lint
npm --prefix frontend run build
node --check backend\servidor.js
node --check backend\sockets\chatSocket.js
node --check backend\sockets\mensajesSocket.js
node --check backend\sockets\presencia.js
git diff --check
```

Por ahora el backend no tiene un script `npm test`; por eso también pruebo los
flujos funcionales con dos sesiones.

## Cómo desplegué la aplicación

Desplegué el frontend y el backend por separado en Render, y utilizo TiDB Cloud
Starter como base de datos MySQL-compatible.

### 1. Configuro TiDB

Para una instancia nueva ejecuto `backend/sql/esquema.sql`. Si la base ya
existía, aplico únicamente las migraciones que le hagan falta, siguiendo el
orden descrito anteriormente. Luego configuro host, usuario, contraseña, nombre
de base y puerto `4000`. TiDB requiere conexión TLS. También permito en las
reglas de red las conexiones salientes del backend en Render, restringiendo las
direcciones cuando sea posible.

### 2. Configuro el backend en Render

Creo un **Web Service** con estos valores:

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Variables: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=chat_prueba`,
  `DB_PORT=4000` y `DB_SSL=true`.
- `FRONTEND_URL`: el origen del frontend cuando no coincide con el dominio
  predeterminado que permite el servidor.

Render proporciona la variable `PORT`, así que no la agrego manualmente.

### 3. Configuro el frontend en Render

Creo un **Static Site** con:

- Root Directory: `frontend`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- Build variable `VITE_API_URL`: la URL pública del backend, por ejemplo
  `https://nombre-del-backend.onrender.com`.

Si cambio el dominio del frontend, agrego su origen exacto a `FRONTEND_URL` en el
backend y vuelvo a desplegarlo. Después pruebo la URL pública con dos sesiones.

### 4. Publico una actualización

Cuando termino un cambio, lo valido localmente, creo un commit y lo envío a la
rama `main`:

```powershell
git status
git add -A
git commit -m "Describe el cambio"
git push origin main
```

Render inicia un nuevo despliegue al recibir el push si el despliegue automático
está habilitado. Reviso los eventos y logs de ambos servicios, espero a que
queden disponibles y vuelvo a probar la aplicación.

## Límites actuales y siguientes pasos

La presencia se guarda en memoria y corresponde a una instancia del backend. Si
necesito ejecutar varias instancias, tendré que compartirla usando Redis y un
adaptador de Socket.IO. El plan gratuito de Render también puede suspender el
backend cuando lleva un tiempo sin tráfico, por lo que la primera conexión
posterior puede tardar.

Los mensajes privados se guardan en la base de datos y no aparecen en el
historial público. El botón **Salir** desconecta el socket y limpia la sesión
del navegador, pero no elimina los mensajes almacenados.
