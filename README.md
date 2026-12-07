# ChatPrueba

Chat anónimo en tiempo real con sala general, usuarios conectados y conversaciones privadas. Está construido con React, Node.js, Express, Socket.IO y una base de datos compatible con MySQL.

## Funcionalidades

- Ingreso con un nombre, sin correo ni contraseña.
- Sala general con historial de los últimos 50 mensajes.
- Conversaciones privadas entre usuarios conectados.
- Persistencia de mensajes y usuarios de sesión en la base de datos.
- Interfaz adaptable a escritorio y móvil.

## Tecnologías y requisitos

- Node.js 20.19 o superior, o 22.12 o superior; npm.
- MySQL/MariaDB local para desarrollo. En producción, el proyecto se configuró para TiDB Cloud Starter.
- Frontend: React 19 y Vite 8.
- Backend: Node.js, Express 5, Socket.IO y `mysql2`.

## Estructura del proyecto

```text
ChatPrueba/
├── .gitignore                      # Excluye dependencias, builds y secretos locales
├── backend/
│   ├── config/
│   │   └── database.js             # Pool MySQL y conexión inicial
│   ├── controllers/                # Lógica HTTP de usuarios y mensajes
│   ├── models/                     # Consultas SQL
│   ├── routes/                     # Rutas REST
│   ├── sockets/
│   │   ├── chatSocket.js            # Autenticación y ciclo de conexión
│   │   ├── mensajesSocket.js        # Eventos de mensajes públicos/privados
│   │   ├── presencia.js             # Usuarios conectados por instancia
│   │   └── salas.js                 # Identificadores de salas
│   ├── sql/                        # Esquema inicial y migraciones
│   ├── .gitignore
│   ├── .env.example                # Plantilla de configuración local
│   ├── package.json
│   ├── package-lock.json
│   └── servidor.js                 # Express, Socket.IO y arranque
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatPanel.jsx/.css
│   │   │   ├── JoinForm.jsx/.css
│   │   │   ├── MessageComposer.jsx/.css
│   │   │   ├── MessageList.jsx/.css
│   │   │   └── OnlineUsersPanel.jsx/.css
│   │   ├── hooks/useChatSession.js # Estado de sesión y conexión en tiempo real
│   │   ├── utils/chat.js           # Utilidades de mensajes
│   │   ├── App.jsx                 # Composición de la página
│   │   ├── App.css                 # Estilos del layout principal
│   │   ├── index.css               # Estilos globales
│   │   └── main.jsx                # Punto de entrada de React
│   ├── .env.example                # URL local del backend
│   ├── .oxlintrc.json              # Configuración del linter
│   ├── index.html                  # Documento HTML de Vite
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
└── README.md
```

Los archivos `.env`, `node_modules/` y `dist/` son locales o generados; están excluidos de Git. No subas credenciales ni reemplaces un `.env` que ya funciona.

## Puesta en marcha local

### 1. Obtener el proyecto

```powershell
git clone https://github.com/LeonVillada/ChatPrueba.git
Set-Location ChatPrueba
```

Si ya tienes el repositorio, actualízalo con `git pull`.

### 2. Preparar la base de datos

Usa un servidor MySQL/MariaDB local y un cliente SQL, como MySQL Workbench. Abre y ejecuta `backend/sql/esquema.sql`. Este archivo crea la base `chat_prueba` y las tablas con soporte para mensajes privados.

Si vas a actualizar una base antigua, primero haz una copia de seguridad. Ejecuta una sola vez `backend/sql/ajustes_para_backend.sql` y luego `backend/sql/agregar_mensajes_privados.sql`. No ejecutes estas migraciones sobre una base que ya tenga el esquema actual: las columnas e índices ya están incluidos en `esquema.sql`.

### 3. Configurar el backend

Desde la raíz del proyecto, crea el archivo solo si todavía no existe:

```powershell
if (-not (Test-Path backend\.env)) {
  Copy-Item backend\.env.example backend\.env
}
```

Edita `backend/.env` con los datos de tu base de datos:

| Variable | Uso | Valor local típico |
| --- | --- | --- |
| `PORT` | Puerto del backend | `3000` |
| `DB_HOST` | Host de MySQL/MariaDB | `localhost` |
| `DB_USER` | Usuario de la base | `root` |
| `DB_PASSWORD` | Contraseña de la base | La de tu instalación |
| `DB_NAME` | Nombre de la base | `chat_prueba` |
| `DB_PORT` | Puerto de MySQL/MariaDB | `3306` |
| `DB_SSL` | Activar TLS para la base | `false` localmente |
| `FRONTEND_URL` | Origen adicional permitido por CORS | `http://localhost:5173` |

### 4. Configurar y ejecutar el backend

En una terminal:

```powershell
Set-Location backend
npm install
npm run dev
```

El servidor verifica la conexión a la base antes de escuchar en el puerto configurado.

### 5. Configurar y ejecutar el frontend

En otra terminal, desde la raíz, crea la configuración solo si todavía no existe:

```powershell
if (-not (Test-Path frontend\.env)) {
  Copy-Item frontend\.env.example frontend\.env
}
Set-Location frontend
npm install
npm run dev
```

`frontend/.env` contiene `VITE_API_URL=http://localhost:3000`. Abre la dirección local que indique Vite, normalmente `http://localhost:5173`. Si Vite selecciona otro puerto, actualiza `FRONTEND_URL` en `backend/.env` y reinicia el backend.

## Verificación y endpoints

Con el backend y la base activos:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/` | Estado básico del servidor |
| `POST` | `/api/usuarios/ingresar` | Crea una sesión; recibe `{"nombre":"Ana"}` |
| `GET` | `/api/mensajes/historial` | Devuelve los últimos 50 mensajes públicos |
| `DELETE` | `/api/usuarios/eliminar` | Ruta disponible que recibe `{"sessionId":"..."}`; el botón Salir de la interfaz no la utiliza |

La ruta `DELETE` puede no eliminar usuarios que ya tengan mensajes asociados, debido a las relaciones de la base de datos. No se usa para salir del chat ni para limpiar el historial.

Ejemplo PowerShell para comprobar el ingreso:

```powershell
Invoke-RestMethod `
  -Uri http://localhost:3000/api/usuarios/ingresar `
  -Method Post `
  -ContentType 'application/json' `
  -Body '{"nombre":"Prueba"}'
```

Para validar la experiencia completa, abre el frontend en dos ventanas o navegadores, ingresa con nombres distintos, comprueba la presencia, envía un mensaje público, abre una conversación privada y prueba el botón Salir.

### Eventos Socket.IO

- El cliente se autentica al conectar enviando `sessionId`.
- El cliente emite `mensaje:enviar`, `mensaje:privado:historial` y `mensaje:privado:enviar`.
- El servidor emite `usuarios:conectados`, `mensaje:nuevo` y `mensaje:privado:nuevo`.

## Comprobaciones antes de publicar cambios

Desde la raíz:

```powershell
npm --prefix frontend run lint
npm --prefix frontend run build
node --check backend\servidor.js
node --check backend\sockets\chatSocket.js
node --check backend\sockets\mensajesSocket.js
node --check backend\sockets\presencia.js
git diff --check
```

El backend no define actualmente un script `npm test`; valida el flujo del chat en dos sesiones antes de una entrega.

## Despliegue: Render y TiDB Cloud Starter

### 1. Base de datos TiDB

1. Crea una instancia MySQL-compatible TiDB Cloud Starter.
2. Ejecuta `backend/sql/esquema.sql` en la instancia nueva. Si la base ya existía, aplica únicamente las migraciones que le falten, en el orden indicado en la sección de base de datos.
3. Anota el host, el usuario completo que entrega TiDB, la contraseña, la base y el puerto `4000`.
4. Configura las reglas de red para permitir las conexiones salientes del backend en Render. Evita permitir todas las IP si puedes restringir los rangos.

TiDB requiere conexión TLS. Los mensajes privados se guardan en la base y no forman parte del historial público.

### 2. Backend en Render

Crea un **Web Service** con:

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Variables: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=chat_prueba`, `DB_PORT=4000`, `DB_SSL=true`.
- `FRONTEND_URL`: agrega el origen del frontend si no es el dominio predeterminado configurado por el proyecto.

Render proporciona `PORT`; no lo configures manualmente.

### 3. Frontend en Render

Crea un **Static Site** con:

- Root Directory: `frontend`
- Build Command: `npm install && npm run build`
- Publish Directory: `dist`
- Build variable `VITE_API_URL`: URL pública del backend, por ejemplo `https://nombre-del-backend.onrender.com`.

Si cambias el dominio del frontend, añade su URL exacta a `FRONTEND_URL` del backend y vuelve a desplegarlo. Verifica la web con dos sesiones después de que ambos servicios terminen el despliegue.

### 4. Publicar una actualización

Después de validar los cambios localmente:

```powershell
git status
git add -A
git commit -m "Describe el cambio"
git push origin main
```

Render despliega automáticamente cuando el servicio tiene habilitado el despliegue desde `main`. Comprueba el resultado en los eventos/logs de ambos servicios y luego prueba la URL pública.

## Notas operativas

- El plan gratuito de Render puede suspender el backend tras un periodo sin tráfico; la primera conexión puede tardar en responder.
- La presencia se guarda en memoria y corresponde a una sola instancia. Para escalar horizontalmente, configura el adaptador Redis de Socket.IO y comparte la presencia.
- El botón Salir desconecta el socket y limpia la sesión del navegador; no elimina el historial de mensajes.
