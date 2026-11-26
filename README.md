# 🦊 Sistema de Avatar Pervasivo para el Aula

Prototipo del TFG *Sistema de Avatar Pervasivo con Misiones y Logros Adaptativos en Entornos de Aprendizaje Gamificados*.

Una Raspberry Pi en el aula escucha al profesor solo cuando este pasa su **tarjeta NFC**, convierte lo que pide en una **misión** y, cuando el profesor la cierra con su tarjeta, la envía a la API de TecnoCRA (aquí, un servidor local que la simula) y reparte **puntos y logros adaptativos** a los alumnos que han salido. El avatar (el zorro) muestra en un panel web las últimas misiones, el ranking y los últimos logros.

## Flujo en el aula

1. **Horario.** El servidor guarda qué profesor y qué asignatura tocan en cada franja. Fuera del horario el sistema no hace nada.
2. **El profesor pasa su tarjeta en su franja.** Se inicia la sesión de clase y empieza la **escucha activa**.
   - Un profesor que no es el del horario (sustituto) también puede iniciarla; se usa la asignatura de esa franja.
3. **Escucha activa.** Se analizan las frases de entre 3 y 25 palabras hasta saber el **tipo de actividad**: pizarra, ejercicio, lectura, pregunta…
   - Por defecto la misión es **individual**, salvo que se diga que es para toda la clase.
   - Los datos pueden llegar en varias frases.
   - Las frases que no aportan nada se descartan en el acto.
   - Si en 15 minutos no se obtiene el tipo y no ha salido nadie, la misión se descarta.
4. **Los alumnos que salen pasan su tarjeta.** Todavía no reciben puntos: el panel muestra entre paréntesis los que recibirán si se confirma (el último +10, los anteriores +2). En una misión de toda la clase no hace falta.
5. **El profesor la confirma con su tarjeta.** Solo entonces se envía a TecnoCRA y se reparten los puntos:
   - **individual:** el último alumno que pasó la tarjeta la completa y recibe 10 puntos; los anteriores cuentan como intento y reciben 2;
   - **sin actividad detectada:** si el profesor pasa su tarjeta mientras todavía escucha pero ya ha salido algún alumno, se confirma como **ejercicio** individual, para que el alumno no pierda sus puntos porque el reconocimiento de voz no entendiera la frase;
   - **toda la clase:** todos los alumnos reciben 5 puntos;
   - **sin alumnos:** si no salió nadie, la misión se descarta.
6. **Siguiente misión.** Otra pasada de la tarjeta empieza una nueva misión. Si se pasa mientras todavía escucha y no ha salido nadie, la cancela.
   - **Misión sin confirmar:** si la misión termina sin la tarjeta del profesor (15 minutos de escucha, fin de la franja, otro profesor…) pero ya habían salido alumnos, se registra como «sin confirmar» y cada uno recibe los 2 puntos de intento.
7. **Fin de la franja.** Si la siguiente franja es del mismo profesor, solo cambia la asignatura. Si no, la sesión se cierra hasta que pase la tarjeta el siguiente profesor. Si pasa otro profesor antes, la sesión anterior se cierra.
8. **Fin del horario.** Se cierra todo, se sincroniza la cola sin conexión y se avisa de que ya se puede apagar.

**Qué no se envía a TecnoCRA:** nada que el profesor no haya cerrado con su tarjeta. Las misiones descartadas se anotan solo en `logs/misiones-descartadas.json`, con el motivo y sin las frases.

## Arquitectura

```
Raspberry Pi (main.js)                          Servidor (server/index.js)
┌────────────────────────────────┐  HTTP/JSON  ┌──────────────────────────────┐
│ Lector NFC (USB teclado/PCSC)  │ ──────────▶ │ API simulada de TecnoCRA     │
│ Horario + sesión de clase      │             │  /api/schedule /api/teachers │
│ Escucha activa por frases:     │             │  /api/cards /api/students    │
│  arecord → Vosk (local)        │             │  /api/missions/confirmed     │
│ Intérprete de misiones         │             │  /api/interpret (IA simulada)│
│ Cola sin conexión              │             │ Logros adaptativos           │
│ Registro de misiones descartadas│            │ Panel web del zorro  (/)     │
└────────────────────────────────┘             └──────────────────────────────┘
```

| Fichero o carpeta | Contenido |
|---|---|
| `src/classroom.js` | Lógica del aula: máquina de estados de sesión y misión en curso |
| `src/schedule.js` | Horario: franja actual, franja siguiente y fin del día |
| `src/missions/` | Intérprete de frases (`parser.js`) y cliente del servicio de interpretación (`interpreter.js`) |
| `src/audio/listener.js` | Escucha activa por frases (Vosk, Google o manual) |
| `scripts/vosk_listener.py` | Reconocimiento local con Vosk |
| `src/api/client.js` | Cliente HTTP de la API con cola local si no hay conexión |
| `src/nfc/` | Lector de tarjetas NFC |
| `src/cli.js`, `src/messages.js` | Consola del sistema y sus mensajes |
| `server/` | API simulada, almacén JSON, logros y panel web |
| `test/` | Tests (`npm test`) |

## Instalación

```bash
npm install
```

En la Raspberry Pi 4: `./instalar.sh`, que instala las dependencias de audio, Node.js, Vosk y el modelo en español. Después, `./setup-service.sh` hace que el sistema arranque al encenderla. Detalles, arranque automático y botón de apagado en `RASPBERRY_PI_SETUP.md`.

### Reconocimiento de voz

| `speech.provider` | Funcionamiento |
|---|---|
| `vosk` (por defecto) | Local y sin conexión. `arecord` envía el audio a `scripts/vosk_listener.py`, que devuelve una frase en cada pausa. El audio no sale de la Raspberry ni se guarda |
| `google` | Google Cloud Speech, en fragmentos de `audio.maxRecordSeconds`. Más preciso, pero el audio sale del aula. Credenciales en `credentials/README.md` |
| `manual` | Las frases se escriben en la consola |

Si el proveedor elegido no está disponible (en Windows, sin modelo, sin Python…), se usa el modo manual.

### Lector NFC

- `nfc.mode: "keyboard"` (por defecto): lectores USB que escriben el UID como un teclado. También permite simular tarjetas escribiendo su UID en la consola.
- `nfc.mode: "pcsc"`: lectores PC/SC como el ACR122U. Requiere `npm install nfc-pcsc`.

Para usar tarjetas reales, regístralas desde la consola:

```
registrar profesor 04A1B2C3 Ana matematicas,ciencias
registrar alumno 04D5E6F7 Lucía
```

El horario se ve y se edita en el panel web (http://localhost:3000/, desplegable «Horario del aula»). Es un cuadro semanal: una columna por día, una fila por franja horaria y, en cada celda, la asignatura y el profesor. Con **Editar** cada celda pasa a tener dos desplegables (profesor y asignatura; «Libre» si no hay clase), las horas de cada franja se cambian en la columna de la derecha y se pueden añadir o quitar franjas; **Guardar** lo envía al servidor y **Cancelar** descarta los cambios. El servidor lo valida (horas HH:MM, inicio antes que fin, sin franjas solapadas) y lo guarda en `data/db.json`, incluidas las franjas vacías. El dispositivo del aula vuelve a pedir el horario cada minuto (`session.scheduleRefreshSeconds`), así que recoge los cambios sin reiniciarlo; con `horario actualizar` se recoge al momento. También se puede cambiar con `PUT /api/schedule`, o editando `schedule` en `server/seed.json` y borrando `data/db.json`.

## Uso

```bash
npm run server   # terminal 1: API simulada + panel del zorro en http://localhost:3000/
npm start        # terminal 2: sistema del aula
npm run demo     # demo sin hardware: una mañana de clase con un reloj simulado
```

El panel (http://localhost:3000/) se actualiza en tiempo real: el servidor avisa de cada cambio por Server-Sent Events (`/api/events`). El dispositivo del aula envía su estado en directo (`PUT /api/live`) cada vez que pasa algo y cada 20 segundos, y el panel muestra en «Ahora en el aula» la sesión en curso, la misión abierta con su temporizador (lo que queda de escucha o el tiempo que lleva abierta), los alumnos que han salido y quién la completaría si se cerrase ahora. En el ranking, entre paréntesis, los puntos que recibirá cada alumno si se confirma la misión abierta. Si el dispositivo deja de enviar su estado durante 90 segundos, el panel lo indica. El horario está en un desplegable encima de «Lo último en el aula». Debajo del ranking, el botón **Reiniciar ranking, misiones y logros** (pide confirmación) pone los puntos a 0 y borra los logros y las misiones registradas; se conservan los alumnos, las tarjetas y el horario. La sección **Logros** muestra todos los logros, cómo se consigue cada uno y qué alumnos lo tienen, junto con los puntos de cada tipo de misión.

Si `npm run server` está en marcha, `npm run demo` trabaja contra ese servidor y va paso a paso para que el panel se actualice en directo; las misiones, puntos y logros quedan guardados en `data/db.json`. Con `npm run demo -- --memoria` usa un servidor en memoria que no guarda nada, y con `-- --rapido` no hace pausas. La demo usa siempre el horario de ejemplo de `server/seed.json`, sin tocar el horario guardado.

Salida de `npm run demo` (resumida):

```
[09:32] 💳 PROF-ANA
👩‍🏫 Sesión iniciada: Ana · Matemáticas (09:00-10:00)
🎤 Escuchando la misión (máx. 15 min).
[09:32] 🗣️  "Sacad el cuaderno de matemáticas"
   · frase descartada: no indica ninguna actividad
[09:32] 🗣️  "Que salga alguien a la pizarra a corregir el ejercicio"
🎯 Misión preparada: Pizarra de Matemáticas [individual]. Quien salga pasa su tarjeta; el profesor la cierra con la suya.
[09:32] 💳 ALU-001
🙋 Lucía ha salido. Los puntos se darán al confirmar la misión.
[09:32] 💳 ALU-002
🙋 Hugo ha salido (antes: Lucía, cuentan como intento). Los puntos se darán al confirmar la misión.
[09:32] 💳 PROF-ANA
✅ Misión cerrada: Pizarra de Matemáticas [individual]
   ⭐ Hugo la ha completado: +10 puntos (total 10)
   🔁 Lucía lo ha intentado: +2 puntos (total 2)
   🏆 ¡Hugo consigue el logro "Voluntario Valiente"! (Primera misión como voluntario)
```

En la consola real, sin micrófono, las tarjetas de ejemplo se pasan escribiendo su UID (`PROF-ANA`, `PROF-LUIS`, `PROF-MARTA`, `ALU-001`… `ALU-004`). Mientras se escucha, lo que dice el profesor se escribe tal cual. Solo funciona dentro del horario de `server/seed.json`: de lunes a viernes, de 9:00 a 14:00.

Comandos: `ayuda`, `estado`, `horario [actualizar]`, `misiones`, `alumnos`, `puntos <alumno> <n> [motivo]`, `avatar`, `registrar …`, `tarjetas`, `sincronizar`, `microfono [segundos]`, `salir`.

### Configuración de la sesión (`config.json` → `session`)

| Clave | Por defecto | Significado |
|---|---|---|
| `listenMinutes` | 15 | Minutos máximos de escucha activa |
| `minWords` / `maxWords` | 3 / 25 | Las frases más cortas se descartan; las más largas se analizan solo hasta ese número de palabras |
| `allowSubstitutes` | `true` | Permitir que otro profesor inicie la sesión en una franja que no es suya |
| `requireTimeSync` | `true` | No iniciar sesiones hasta que la hora esté sincronizada por internet |

### Conectar Node-RED o un servicio de IA

`interpreter.url` apunta por defecto a `/api/interpret` del servidor simulado. Se puede sustituir por un flujo de Node-RED (nodo *http in*) o por un servicio de IA. Debe recibir `POST { transcript, subject }` y devolver `{ title, subject, type, modality, typeFound, groupFound }`. Si no responde, se usa el intérprete local.

### Sin conexión

- **Misiones:** si la API no responde al cerrar una misión, se guarda en `logs/pending-missions.json` y se envía al arrancar, con `sincronizar` o al terminar el horario. Cada misión lleva su propio id, así que reenviarla no duplica los puntos.
- **Horario:** se guarda una copia en `logs/horario.json`.

## API simulada

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado |
| GET | `/api/teachers`, `/api/teachers/:id` | Profesores y sus asignaturas |
| GET/PUT | `/api/schedule` | Horario del aula `{ classroom, periods: [{ start, end }], slots: [{ days, start, end, teacherId, subject }] }` (el PUT lo usa el editor del panel) |
| GET | `/api/subjects` | Asignaturas conocidas, para el editor del horario |
| GET | `/api/achievements` | Logros que existen, cómo se consiguen y quién los tiene, y los puntos por tipo de misión |
| POST | `/api/reset` | Puntos, logros y misiones a cero (se conservan alumnos, tarjetas y horario) |
| GET/PUT | `/api/live` | Estado en directo del aula (sesión, misión abierta, temporizador, últimos avisos) |
| GET | `/api/events` | Server-Sent Events: avisa al panel de cada cambio |
| GET/POST | `/api/cards`, GET `/api/cards/:uid` | Tarjetas de profesor y alumno |
| GET | `/api/students`, `/api/students/:id` | Alumnos, puntos y logros |
| POST | `/api/students/:id/rewards` | Puntos del profesor `{ points, reason }` |
| GET | `/api/missions`, `/api/missions/:id` | Misiones registradas |
| POST | `/api/missions/confirmed` | Misión cerrada por el profesor `{ id, title, subject, type, modality, teacherId, completedBy, attempts }`; con `confirmed: false` registra una misión que se cerró sola (los que salieron reciben 2 puntos) |
| POST | `/api/interpret` | Interpretar frase (simula IA / Node-RED) |
| GET | `/api/avatar` | Estado del zorro: mensaje, últimas misiones, ranking, logros |

Los datos se guardan en `data/db.json`. Bórralo para volver a los datos de ejemplo.

## Logros adaptativos

| Logro | Condición |
|---|---|
| Voluntario Valiente | Primera misión individual |
| Trabajo en Equipo | Primera misión de toda la clase |
| Experto en *asignatura* | 3 misiones de una misma asignatura (se genera para cada asignatura) |
| Racha Imparable | 5 misiones |
| Estrella de la Clase | 100 puntos |

**Puntos:**
- 10 por misión individual completada;
- 5 a cada alumno por misión de toda la clase;
- 2 por intento: el alumno salió pero otro la completó después. Los intentos no cuentan para los logros;
- además, los que asigne el profesor con `puntos`.

## Cómo colaborar

Cualquier cambio sigue el mismo camino hasta llegar a la Raspberry Pi del aula:

1. **Rama o fork.** Si eres colaborador del repositorio, crea una rama a partir de `main` (`git checkout -b mi-cambio`); si no, haz un fork y trabaja en él.
2. **Cambio y pruebas.** Acompaña el cambio de sus pruebas en `test/` y comprueba que todo pasa con `npm test` (no hace falta micrófono ni lector NFC).
3. **Pull request a `main`.** GitHub Actions ejecuta las pruebas en Node.js 18, 20 y 22 ([.github/workflows/pruebas.yml](.github/workflows/pruebas.yml)). Si alguna falla, se corrige antes de seguir.
4. **Revisión.** Otra persona del proyecto revisa el cambio y, si está bien y las pruebas pasan, lo une a `main`.
5. **Paso a producción.** En la Raspberry Pi del aula: `git pull origin main`, `./instalar.sh` si han cambiado las dependencias y `sudo reboot` (o reiniciar el servicio `avatar-tecnocra`).

`main` contiene siempre la versión que se instala en el aula; para volver atrás basta con desplegar el commit anterior.
