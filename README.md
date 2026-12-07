# ChatPrueba

Chat anónimo con sala general, presencia en línea y mensajes privados, creado con
React, Node.js, Express, Socket.IO y MySQL/MariaDB.

## Organización del código

- `frontend/src/components/`: formulario, lista de conectados, panel, mensajes y
  compositor.
- `frontend/src/hooks/useChatSession.js`: sesión, presencia y eventos Socket.IO.
- `frontend/src/utils/chat.js`: formato y combinación de mensajes.
- `backend/sockets/chatSocket.js`: autenticación y ciclo de conexión.
- `backend/sockets/presencia.js`: usuarios conectados por instancia.
- `backend/sockets/mensajesSocket.js`: eventos públicos y privados.

La presencia vive en memoria, suficiente para una instancia; al escalar a varias,
se debe compartir con un adaptador Redis de Socket.IO.

## Ejecutarlo localmente

1. Si vas a crear la base desde cero, ejecuta `backend/sql/esquema.sql` en MariaDB.
   Si ya tienes la base original, conserva sus datos y ejecuta una sola vez
   `backend/sql/ajustes_para_backend.sql`.
2. Si la base ya existía, ejecuta una sola vez
   `backend/sql/agregar_mensajes_privados.sql` antes de iniciar la nueva versión.
   El esquema limpio ya incluye este cambio.
3. Si todavía no tienes `backend/.env`, copia `backend/.env.example` a `backend/.env`
   y completa los datos de tu MariaDB. No reemplaces un `.env` que ya funciona.
4. En una terminal:

   ```powershell
   Set-Location backend
   npm install
   npm run dev
   ```

5. En otra terminal:

   ```powershell
   Set-Location frontend
   npm install
   npm run dev
   ```

El frontend usa `http://localhost:3000` por defecto. Si Vite elige otro puerto,
actualiza `FRONTEND_URL` en `backend/.env` para que coincida con la dirección
mostrada por Vite.

## Despliegue gratuito: Render + TiDB Cloud Starter

Esta combinación conserva el protocolo MySQL. TiDB requiere conexión TLS y
Render debe tener permiso de red para conectarse a la base.

### Base de datos TiDB

1. Crea una instancia **MySQL-compatible TiDB Cloud Starter** y una contraseña.
2. Ejecuta `backend/sql/esquema.sql` en la instancia.
3. Si la base `chat_prueba` ya estaba creada, ejecuta una sola vez
   `backend/sql/agregar_mensajes_privados.sql` antes de desplegar el backend.
   Conserva los mensajes públicos existentes.
4. Guarda el host, el usuario completo (incluido el prefijo que muestra TiDB),
   el puerto `4000`, el nombre de la base y la contraseña.
5. En las reglas de red de TiDB, permite los rangos de salida del servicio
   backend de Render. Evita abrir la base a todas las IP si puedes usar esos rangos.

Los mensajes privados se guardan en la base de datos, solo se entregan a los dos
participantes y no aparecen en el historial público. La presencia se mantiene en
memoria en una instancia; para escalar a varias instancias, añade el adaptador
Redis de Socket.IO y presencia compartida.

### Backend en Render

- Tipo: **Web Service**, plan **Free**.
- Directorio raíz: `backend`.
- Comando de build: `npm install`.
- Comando de inicio: `npm start`.
- Variables:
  - `DB_HOST`: host que entrega TiDB.
  - `DB_USER`: usuario TiDB completo, con su prefijo.
  - `DB_PASSWORD`: contraseña TiDB.
  - `DB_NAME`: `chat_prueba`.
  - `DB_PORT`: `4000`.
  - `DB_SSL`: `true`.
  - `FRONTEND_URL`: opcional; agrega otro origen permitido si el frontend usa
    un dominio distinto al Static Site indicado abajo.

Render proporciona `PORT`; no agregues una variable `PORT` manualmente.

### Frontend en Render

- Tipo: **Static Site**, plan gratuito.
- Directorio raíz: `frontend`.
- Comando de build: `npm install && npm run build`.
- Directorio publicado: `dist`.
- Variable de build `VITE_API_URL`: URL pública del backend, por ejemplo
  `https://nombre-del-backend.onrender.com`.

El backend permite el origen del Static Site indicado en este proyecto y
`http://localhost:5173`. Si usas otro dominio para el frontend, agrega su URL
en `FRONTEND_URL` del backend y vuelve a desplegarlo.

### Límites del plan gratuito

- Render puede dormir el backend tras 15 minutos sin tráfico entrante; el primer
  acceso posterior puede tardar cerca de un minuto. Los mensajes WebSocket cuentan
  como tráfico.
- El PostgreSQL gratuito de Render vence a los 30 días; por eso esta guía usa TiDB.
- TiDB Starter tiene cuotas gratuitas mensuales y exige TLS. Si se alcanza la cuota,
  las conexiones nuevas pueden quedar bloqueadas hasta el siguiente ciclo.
