# SGR · App «Funcionario Municipal»

App móvil del **Sistema de Gestión de Resultados** (React + TypeScript + Vite + Bootstrap 5),
empaquetada para Android con **Capacitor 9**. El proyecto Android está en `android/` y se abre
directamente en Android Studio.

Pantallas: **Ingreso → Inicio · Evidencia · Estado · Perfil** (barra inferior fija con 4 pestañas).

La app se conecta al SGR (Django) mediante la app `api_movil` del proyecto
`Sistema-SGR-main`. Solo entran personas registradas y activas en el SGR, con rol Funcionario y
permiso de actividades.

## Requisitos

- Node.js 22 o superior.
- Android Studio con el Android SDK. El proyecto usa `compileSdk 37` y `minSdk 26` (Android 8.0).
- Para el modo conectado: el SGR corriendo (ver más abajo).

## Modos

| Modo | Cómo | Para qué |
|---|---|---|
| `mock` | sin archivo `.env*.local` | Probar la interfaz sin el SGR. Acceso: `c.munoz@sgr.example` / `Prueba2026` o «Usar datos de prueba». Los datos viven en memoria. |
| `sgr` | `VITE_AUTH_MODE=sgr` + `VITE_SGR_API_URL` | Usa cuentas, actividades e ítems reales del SGR. Las fotos se suben al SGR. |

Hay dos archivos de configuración (copia `.env.example`):

- `.env.local` → navegador (`npm run dev`): `VITE_SGR_API_URL=http://127.0.0.1:8000/api/movil/v1`
- `.env.android.local` → Android (`npm run android:sync`):
  - emulador: `http://10.0.2.2:8000/api/movil/v1`
  - teléfono por Wi-Fi: `http://IP-DE-TU-PC:8000/api/movil/v1`
  - producción: `https://tu-servidor/api/movil/v1`

## Levantar el SGR para la app

En la carpeta del SGR (PowerShell):

```powershell
.venv\Scripts\python.exe manage.py migrate
```

```powershell
$env:DJANGO_ALLOWED_HOSTS="localhost,127.0.0.1,10.0.2.2"; .venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
```

- `0.0.0.0` permite que el emulador o un teléfono lleguen al PC. Para un teléfono por Wi-Fi agrega la
  IP del PC a `DJANGO_ALLOWED_HOSTS`.
- Orígenes CORS permitidos por defecto: `http://localhost`, `https://localhost`, `capacitor://localhost`,
  `http://localhost:5173` y `http://127.0.0.1:5173`. Para cambiarlos: `DJANGO_MOVIL_ORIGENES` (separados por coma).
- Duración del token: `DJANGO_MOVIL_TOKEN_HORAS` (12 por defecto).

## Probar en el navegador

```powershell
npm install
```

```powershell
npm run dev
```

Abre http://localhost:5173 en vista móvil (390 px).

## Abrir y ejecutar en Android Studio

1. Compila la web y cópiala al proyecto Android (**cada vez** que cambies `src/` o `.env.android.local`):

   ```powershell
   npm run android:sync
   ```

2. Abre Android Studio → **Open** → carpeta `android/` (o `npm run android:abrir`).
3. Espera la sincronización de Gradle, elige un emulador o un teléfono con depuración USB y pulsa **Run ▶**.

Para generar un APK: **Build → Generate App Bundles or APKs → Build APK(s)**.

Si `VITE_SGR_API_URL` empieza con `http://`, `capacitor.config.ts` sirve la app como `http://localhost`
y habilita tráfico sin cifrar (necesario para un SGR local). Con `https://` la app queda en
`https://localhost`, como corresponde en producción.

### Comportamiento en Android

- **Botón Atrás:** desde Evidencia, Estado o Perfil vuelve a Inicio; desde Inicio o Ingreso cierra la app.
- **Tomar foto:** abre la cámara. **Elegir de la galería:** abre las fotos (JPG, PNG o WEBP, máx. 5 MB).
- **Barras del sistema:** borde a borde, respetando la barra de estado y la navegación por gestos.
- **Fuente DM Sans** empaquetada (funciona sin conexión).
- **Cabecera de la delegación:** lista los Delegados de tu delegación; «Escribir» abre el correo.

## API móvil del SGR (`/api/movil/v1/`)

Autenticación con token `Authorization: Bearer …` (el SGR guarda solo su hash SHA-256). El token se
revoca al cerrar sesión y deja de valer si la cuenta se desactiva o cambia su sesión en el SGR.

| Método y ruta | Qué hace |
|---|---|
| `POST sesion/` `{correo, clave}` | Inicia sesión. `401` credenciales; `403` rol, cuenta inactiva, contraseña temporal o sin permiso. |
| `DELETE sesion/` | Cierra sesión (revoca el token). |
| `GET perfil/` | Datos de la persona. |
| `GET actividades/` | Sus actividades (últimas 200) con estado de evidencia y motivo de rechazo. |
| `POST actividades/` (multipart: `item`, `fecha`, `descripcion`, `accion`, `foto`) | Registra una actividad realizada con su foto. Mismas reglas que la web (fecha desde el lunes de la semana, ausencias). |
| `POST actividades/<id>/evidencia/` (multipart: `foto`) | Sube la foto de una actividad que aún no tiene evidencia. |
| `GET items/` | Ítems activos de su cargo y delegación. |
| `GET cabecera/` | Delegados activos de su delegación. |

En la app, todo pasa por `src/services/index.ts`, que elige `sgrApi.ts` (real) o `mockApi.ts` (simulado)
según `VITE_AUTH_MODE`. El token se guarda solo en memoria: al cerrar la app hay que volver a ingresar.

## Estructura

```
src/
  App.tsx              Navegación, carga de datos, botón Atrás, barra inferior
  ui.tsx               Iconos, utilidades y componentes comunes
  nativo.ts            Integración Android (barras del sistema, botón Atrás, enlaces externos)
  pantallas/           Ingreso, Inicio, Evidencia, Estado, Perfil
  services/            Contrato, proveedor real (SGR) y simulado
android/               Proyecto Android Studio (generado por Capacitor)
capacitor.config.ts    Configuración nativa (id, nombre, esquema http/https, barras del sistema)
```
