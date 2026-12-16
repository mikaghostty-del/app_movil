// Proveedor simulado: todo vive en memoria y nada sale del dispositivo.
// Reproduce las respuestas y los errores principales de la API móvil del SGR.
import { ACTIVIDADES_INICIALES, COMPROMISOS_INICIALES, DIRECTIVOS, ITEMS, USUARIOS_PRUEBA } from './mockData'
import { ErrorSGR, type Actividad, type Compromiso, type ProveedorSGR } from './types'

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

let actividades: Actividad[] = []
let compromisos: Compromiso[] = []

/** Imagen gris de 1×1 px: el modo simulado no guarda fotos reales. */
const FOTO_SIMULADA = 'data:image/gif;base64,R0lGODlhAQABAIAAAMzMzAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw=='

const ahora = () => new Date().toISOString()

export const proveedorSimulado: ProveedorSGR = {
  modo: 'mock',
  destino: '',

  async iniciarSesion(correo, clave) {
    await esperar(500)
    const usuario = USUARIOS_PRUEBA.find((u) => u.correo.toLowerCase() === correo.trim().toLowerCase())
    if (!usuario || usuario.clave !== clave) {
      throw new ErrorSGR('credenciales', 'El correo o la contraseña no son válidos.')
    }
    actividades = ACTIVIDADES_INICIALES.map((a) => ({ ...a, historial: [...a.historial] }))
    compromisos = COMPROMISOS_INICIALES.map((c) => ({ ...c, historial: [...c.historial] }))
    const { clave: _omitida, ...funcionario } = usuario
    void _omitida
    return funcionario
  },

  async cerrarSesion() {
    await esperar(100)
  },

  async listarActividades() {
    await esperar(200)
    return actividades.map((a) => ({ ...a }))
  },

  async listarItems() {
    return ITEMS
  },

  async listarDirectivos() {
    return DIRECTIVOS
  },

  async listarCompromisos() {
    await esperar(200)
    return compromisos.map((c) => ({ ...c }))
  },

  async subirEvidencia(actividadId) {
    await esperar(600)
    const actividad = actividades.find((a) => a.id === actividadId && (a.puedeSubirEvidencia || a.puedeReenviarFoto))
    if (!actividad) throw new ErrorSGR('no_encontrado', 'La actividad ya tiene evidencia en revisión o aprobada.')
    Object.assign(actividad, {
      estado: 'revision',
      estadoTexto: 'En revisión',
      motivo: '',
      observacion: '',
      tipoRechazo: '',
      puedeSubirEvidencia: false,
      puedeReenviarFoto: false,
      tieneFoto: true,
      historial: [{ fecha: ahora(), texto: 'Foto enviada al SGR' }, ...actividad.historial],
    } satisfies Partial<Actividad>)
    return { ...actividad }
  },

  async subirFotoCompromiso({ id, revision }) {
    await esperar(600)
    const compromiso = compromisos.find((c) => c.id === id && c.puedeSubirFoto)
    if (!compromiso) throw new ErrorSGR('conflicto', 'Este compromiso no espera una foto.')
    if (compromiso.revision !== revision) throw new ErrorSGR('conflicto', 'La solicitud cambió. Recargue antes de reintentar.')
    Object.assign(compromiso, {
      estado: 'por_verificar',
      estadoTexto: 'Por verificar',
      semaforo: 'revision',
      motivo: '',
      puedeSubirFoto: false,
      tieneFoto: true,
      revision: revision + 1,
      historial: [{ fecha: ahora(), texto: 'Foto enviada · Por verificar' }, ...compromiso.historial],
    } satisfies Partial<Compromiso>)
    return { ...compromiso }
  },

  async obtenerFoto() {
    await esperar(200)
    return (await fetch(FOTO_SIMULADA)).blob()
  },

  alExpirarSesion() {
    // En modo simulado la sesión no expira.
  },
}
