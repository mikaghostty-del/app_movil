// Tipos compartidos con el SGR (Sistema de Gestión de Resultados).
// Reflejan las respuestas de la API móvil del SGR: /api/movil/v1/ (app Django «api_movil»).

/** Estado de la evidencia de una actividad, tal como lo entrega la API. */
export type EstadoActividad = 'aprobada' | 'revision' | 'rechazada' | 'sin_evidencia'

/** Estados que tienen semáforo y filtro en «Estado». */
export type EstadoRevisado = Exclude<EstadoActividad, 'sin_evidencia'>

export interface Funcionario {
  id: string
  nombre: string
  nombreCorto: string
  iniciales: string
  correo: string
  rol: string
  cargo: string
  delegacion: string
}

export interface Actividad {
  id: string
  /** Código que asigna el SGR (por ejemplo ACT-000123). */
  codigo: string
  /** Descripción registrada de la actividad. */
  nombre: string
  /** Ítem del indicador al que aporta. */
  item: string
  /** Fecha en formato ISO (AAAA-MM-DD). */
  fecha: string
  estado: EstadoActividad
  /** Motivo del rechazo, si corresponde. */
  observacion: string
  puedeSubirEvidencia: boolean
}

/** Ítem de indicador disponible para el cargo y la delegación del funcionario. */
export interface Item {
  id: string
  nombre: string
}

/** Delegado/a de la delegación («Cabecera de la delegación»). */
export interface Directivo {
  id: string
  nombre: string
  cargo: string
  iniciales: string
  correo: string
}

export interface NuevaActividad {
  itemId: string
  fecha: string
  descripcion: string
  accion: string
  foto: File
}

/**
 * Códigos que devuelve la API (o el cliente cuando no hay conexión).
 * `validacion` trae además `campos` con los errores por campo.
 */
export type CodigoError =
  | 'credenciales'
  | 'rol_no_permitido'
  | 'contrasena_temporal'
  | 'cuenta_inactiva'
  | 'sin_capacidad'
  | 'sesion_invalida'
  | 'ausencia'
  | 'validacion'
  | 'conflicto'
  | 'no_encontrado'
  | 'servicio'

export class ErrorSGR extends Error {
  readonly codigo: CodigoError
  readonly campos: Record<string, string[]>

  constructor(codigo: CodigoError, mensaje: string, campos: Record<string, string[]> = {}) {
    super(mensaje)
    this.codigo = codigo
    this.campos = campos
    this.name = 'ErrorSGR'
  }
}

/**
 * Contrato que cumplen el proveedor simulado y el real.
 * La interfaz de usuario solo conoce este contrato.
 */
export interface ProveedorSGR {
  readonly modo: 'mock' | 'sgr'
  /** Host del SGR al que se conecta (vacío en modo simulado). */
  readonly destino: string
  iniciarSesion(correo: string, clave: string): Promise<Funcionario>
  cerrarSesion(): Promise<void>
  listarActividades(): Promise<Actividad[]>
  listarItems(): Promise<Item[]>
  listarDirectivos(): Promise<Directivo[]>
  subirEvidencia(actividadId: string, foto: File): Promise<Actividad>
  registrarActividad(datos: NuevaActividad): Promise<Actividad>
  /** Se invoca cuando el SGR invalida la sesión (token expirado o revocado). */
  alExpirarSesion(manejador: () => void): void
}
