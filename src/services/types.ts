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

/** Un hecho del historial (envío, aprobación, rechazo, corrección…). */
export interface Evento {
  /** Fecha y hora ISO. */
  fecha: string
  texto: string
}

/**
 * Qué puede hacer el Funcionario con un rechazo:
 * - `foto`: el delegado/a rechazó la foto; se sube otra desde la app.
 * - `datos`: el delegado/a pidió corregir la actividad; se corrige en la web del SGR.
 */
export type TipoRechazo = '' | 'foto' | 'datos'

export interface Actividad {
  id: string
  /** Código que asigna el SGR (por ejemplo ACT-2026-000123). */
  codigo: string
  /** Descripción registrada de la actividad. */
  nombre: string
  /** Ítem del indicador al que aporta. */
  item: string
  /** Fecha en formato ISO (AAAA-MM-DD). */
  fecha: string
  estado: EstadoActividad
  /** Etiqueta del estado (por ejemplo «Corrección solicitada»). */
  estadoTexto: string
  /** Motivo del rechazo o de la corrección solicitada. */
  motivo: string
  /** Igual que `motivo`; se conserva por compatibilidad. */
  observacion: string
  tipoRechazo: TipoRechazo
  puedeSubirEvidencia: boolean
  puedeReenviarFoto: boolean
  tieneFoto: boolean
  accion: string
  contacto: string
  telefono: string
  organizacion: string
  territorio: string
  historial: Evento[]
}

/** Estado de un compromiso del Tubo en el SGR. */
export type EstadoCompromiso = 'ingresado' | 'pendiente' | 'en_proceso' | 'por_verificar' | 'realizado' | 'retirado'

/** Compromiso del Tubo asignado al Funcionario (solicitud con fecha límite). */
export interface Compromiso {
  id: string
  /** Código del SGR (por ejemplo SOL-000123). */
  codigo: string
  nombre: string
  item: string
  /** Fecha límite ISO (AAAA-MM-DD). */
  fechaLimite: string
  estado: EstadoCompromiso
  estadoTexto: string
  /** Luz del semáforo equivalente a la de las actividades. */
  semaforo: EstadoActividad
  plazo: 'en_plazo' | 'por_vencer' | 'vencida' | 'realizado'
  /** Motivo del último rechazo de la foto, si sigue vigente. */
  motivo: string
  puedeSubirFoto: boolean
  /** Versión que exige el SGR al enviar la foto (evita pisar cambios). */
  revision: number
  tieneFoto: boolean
  contacto: string
  telefono: string
  organizacion: string
  territorio: string
  dependencia: string
  /** Actividad que generó el SGR al aprobarse, si existe. */
  actividadCodigo: string
  historial: Evento[]
}

/** Referencia a un registro que se muestra en el detalle o recibe una foto. */
export type Referencia = { tipo: 'actividad' | 'compromiso'; id: string }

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
  listarCompromisos(): Promise<Compromiso[]>
  /** Primera foto o, si el delegado/a la rechazó, una nueva. */
  subirEvidencia(actividadId: string, foto: File): Promise<Actividad>
  subirFotoCompromiso(compromiso: Compromiso, foto: File): Promise<Compromiso>
  /** Foto ya enviada (solo la ve su dueño). */
  obtenerFoto(ref: Referencia): Promise<Blob>
  /** Se invoca cuando el SGR invalida la sesión (token expirado o revocado). */
  alExpirarSesion(manejador: () => void): void
}
