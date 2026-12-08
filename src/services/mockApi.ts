// Proveedor simulado: todo vive en memoria y nada sale del dispositivo.
// Reproduce las respuestas y los errores principales de la API móvil del SGR.
import { ACTIVIDADES_INICIALES, DIRECTIVOS, ITEMS, USUARIOS_PRUEBA } from './mockData'
import { ErrorSGR, type Actividad, type ProveedorSGR } from './types'

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

let actividades: Actividad[] = []
let correlativo = 107

export const proveedorSimulado: ProveedorSGR = {
  modo: 'mock',
  destino: '',

  async iniciarSesion(correo, clave) {
    await esperar(500)
    const usuario = USUARIOS_PRUEBA.find((u) => u.correo.toLowerCase() === correo.trim().toLowerCase())
    if (!usuario || usuario.clave !== clave) {
      throw new ErrorSGR('credenciales', 'El correo o la contraseña no son válidos.')
    }
    actividades = ACTIVIDADES_INICIALES.map((a) => ({ ...a }))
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

  async subirEvidencia(actividadId) {
    await esperar(600)
    const actividad = actividades.find((a) => a.id === actividadId && a.puedeSubirEvidencia)
    if (!actividad) throw new ErrorSGR('no_encontrado', 'La actividad no existe o ya tiene evidencia.')
    Object.assign(actividad, { estado: 'revision', puedeSubirEvidencia: false })
    return { ...actividad }
  },

  async registrarActividad({ itemId, fecha, descripcion }) {
    await esperar(600)
    const item = ITEMS.find((i) => i.id === itemId)
    if (!item) throw new ErrorSGR('validacion', 'Revise los datos de la actividad.', { item: ['Seleccione un ítem válido.'] })
    correlativo += 1
    const actividad: Actividad = {
      id: `act-${correlativo}`,
      codigo: `ACT-000${correlativo}`,
      nombre: descripcion,
      item: item.nombre,
      fecha,
      estado: 'revision',
      observacion: '',
      puedeSubirEvidencia: false,
    }
    actividades = [actividad, ...actividades]
    return { ...actividad }
  },

  alExpirarSesion() {
    // En modo simulado la sesión no expira.
  },
}
