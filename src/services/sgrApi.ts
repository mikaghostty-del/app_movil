// Proveedor real: API móvil del SGR (app Django «api_movil», /api/movil/v1/).
//
// Autenticación: POST /sesion/ devuelve un token que se envía como
// «Authorization: Bearer …». El token vive solo en memoria: al cerrar la app hay
// que volver a ingresar. El SGR decide quién entra (solo rol Funcionario activo,
// sin contraseña temporal) y vuelve a comprobarlo en cada petición.
import {
  ErrorSGR,
  type Actividad,
  type CodigoError,
  type Directivo,
  type Funcionario,
  type Item,
  type ProveedorSGR,
} from './types'

const BASE_URL = (import.meta.env.VITE_SGR_API_URL ?? '').replace(/\/$/, '')

let token: string | null = null
let manejadorExpiracion: (() => void) | null = null

const CODIGOS: ReadonlySet<string> = new Set<CodigoError>([
  'credenciales', 'rol_no_permitido', 'contrasena_temporal', 'cuenta_inactiva',
  'sin_capacidad', 'sesion_invalida', 'ausencia',
])

async function solicitar<T>(ruta: string, init: RequestInit = {}): Promise<T> {
  if (!BASE_URL) {
    throw new ErrorSGR('servicio', 'Falta configurar VITE_SGR_API_URL para conectar con el SGR.')
  }
  const cabeceras: Record<string, string> = { Accept: 'application/json' }
  if (token) cabeceras.Authorization = `Bearer ${token}`
  if (typeof init.body === 'string') cabeceras['Content-Type'] = 'application/json'

  let respuesta: Response
  try {
    respuesta = await fetch(`${BASE_URL}${ruta}`, { ...init, headers: { ...cabeceras, ...init.headers } })
  } catch {
    throw new ErrorSGR('servicio', 'No fue posible conectar con el SGR. Revisa tu conexión a internet.')
  }
  if (respuesta.status === 204) return undefined as T

  let cuerpo: { error?: string; codigo?: string; campos?: Record<string, string[]> } & Record<string, unknown> = {}
  try {
    cuerpo = await respuesta.json()
  } catch {
    // Respuesta sin JSON (por ejemplo, un error del servidor web).
  }
  if (respuesta.ok) return cuerpo as T

  const mensaje = cuerpo.error ?? `El SGR respondió con un error (${respuesta.status}).`
  let codigo: CodigoError = 'servicio'
  if (cuerpo.codigo && CODIGOS.has(cuerpo.codigo)) codigo = cuerpo.codigo as CodigoError
  else if (respuesta.status === 400) codigo = 'validacion'
  else if (respuesta.status === 404) codigo = 'no_encontrado'
  else if (respuesta.status === 409) codigo = 'conflicto'

  if (codigo === 'sesion_invalida' && token) {
    token = null
    manejadorExpiracion?.()
  }
  throw new ErrorSGR(codigo, mensaje, cuerpo.campos ?? {})
}

export const proveedorSGR: ProveedorSGR = {
  modo: 'sgr',
  destino: BASE_URL ? new URL(BASE_URL).host : '',

  async iniciarSesion(correo, clave) {
    token = null
    const r = await solicitar<{ token: string; funcionario: Funcionario }>('/sesion/', {
      method: 'POST',
      body: JSON.stringify({ correo, clave }),
    })
    token = r.token
    return r.funcionario
  },

  async cerrarSesion() {
    try {
      if (token) await solicitar<void>('/sesion/', { method: 'DELETE' })
    } finally {
      token = null
    }
  },

  async listarActividades() {
    return (await solicitar<{ actividades: Actividad[] }>('/actividades/')).actividades
  },

  async listarItems() {
    return (await solicitar<{ items: Item[] }>('/items/')).items
  },

  async listarDirectivos() {
    return (await solicitar<{ directivos: Directivo[] }>('/cabecera/')).directivos
  },

  subirEvidencia(actividadId, foto) {
    const datos = new FormData()
    datos.append('foto', foto)
    return solicitar<Actividad>(`/actividades/${encodeURIComponent(actividadId)}/evidencia/`, {
      method: 'POST',
      body: datos,
    })
  },

  registrarActividad({ itemId, fecha, descripcion, accion, foto }) {
    const datos = new FormData()
    datos.append('item', itemId)
    datos.append('fecha', fecha)
    datos.append('descripcion', descripcion)
    datos.append('accion', accion)
    datos.append('foto', foto)
    return solicitar<Actividad>('/actividades/', { method: 'POST', body: datos })
  },

  alExpirarSesion(manejador) {
    manejadorExpiracion = manejador
  },
}
