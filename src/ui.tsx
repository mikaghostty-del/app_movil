// Utilidades, iconos y componentes compartidos por las pantallas.
import { useEffect, useRef, type ReactNode } from 'react'
import type { Actividad, Compromiso, EstadoActividad, EstadoRevisado, Referencia } from './services'

export type Pantalla = 'inicio' | 'evidencia' | 'estado' | 'perfil' | 'detalle'
export type FiltroEstado = 'todas' | EstadoRevisado

// ─── Utilidades ──────────────────────────────────────────────────────────────

export const ETIQUETA_ESTADO: Record<EstadoActividad, string> = {
  aprobada: 'Aprobada',
  revision: 'En revisión',
  rechazada: 'Rechazada',
  sin_evidencia: 'Sin evidencia',
}

/** Formatos y tamaño que acepta el SGR para la foto de evidencia. */
export const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp']
export const EXTENSIONES_FOTO = ['.jpg', '.jpeg', '.png', '.webp']
export const TAMANO_MAXIMO_FOTO = 5 * 1024 * 1024 // 5 MB

/** Devuelve un mensaje si la foto no cumple las reglas del SGR, o null. */
export function problemaFoto(f: File): string | null {
  const nombre = f.name.toLowerCase()
  const extensionValida = EXTENSIONES_FOTO.some((e) => nombre.endsWith(e))
  if (!TIPOS_FOTO.includes(f.type) && !extensionValida) {
    return 'Formato no admitido. El SGR acepta fotos JPG, PNG o WEBP.'
  }
  if (f.size > TAMANO_MAXIMO_FOTO) {
    return `La foto pesa ${formatearTamano(f.size)}. El máximo del SGR es 5 MB.`
  }
  return null
}

export function hoyISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function fechaLocal(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export function formatearFecha(iso: string, hora?: string): string {
  const texto = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    fechaLocal(iso),
  )
  return hora ? `${texto} · ${hora} h` : texto
}

export function formatearTamano(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

export function contarPorEstado(actividades: Actividad[]): Record<EstadoActividad, number> {
  const conteo: Record<EstadoActividad, number> = { aprobada: 0, revision: 0, rechazada: 0, sin_evidencia: 0 }
  for (const a of actividades) conteo[a.estado] += 1
  return conteo
}

export function formatearFechaHora(iso: string): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  return new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' }).format(fecha)
}

/** Clave única de un registro: «actividad:12» o «compromiso:5». */
export function claveDe(ref: Referencia): string {
  return `${ref.tipo}:${ref.id}`
}

/** Registro que espera una foto: primera evidencia, foto rechazada o compromiso del Tubo. */
export interface DestinoFoto {
  ref: Referencia
  clave: string
  codigo: string
  nombre: string
  item: string
  /** Fecha de la actividad o fecha límite del compromiso. */
  fecha: string
  /** Motivo del rechazo anterior, si la foto se vuelve a enviar. */
  motivo: string
}

export function destinosDeFoto(actividades: Actividad[], compromisos: Compromiso[]): DestinoFoto[] {
  const deActividades = actividades
    .filter((a) => a.puedeSubirEvidencia || a.puedeReenviarFoto)
    .map((a) => ({ ref: { tipo: 'actividad', id: a.id } as Referencia, a }))
    .map(({ ref, a }) => ({ ref, clave: claveDe(ref), codigo: a.codigo, nombre: a.nombre, item: a.item, fecha: a.fecha, motivo: a.puedeReenviarFoto ? a.motivo : '' }))
  const deCompromisos = compromisos
    .filter((c) => c.puedeSubirFoto)
    .map((c) => ({ ref: { tipo: 'compromiso', id: c.id } as Referencia, c }))
    .map(({ ref, c }) => ({ ref, clave: claveDe(ref), codigo: c.codigo, nombre: c.nombre, item: c.item, fecha: c.fechaLimite, motivo: c.motivo }))
  return [...deActividades, ...deCompromisos]
}

export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// ─── Iconos (decorativos) ────────────────────────────────────────────────────

export function Icono({ children, size = 22, relleno = false }: { children: ReactNode; size?: number; relleno?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={relleno ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export const IconoInicio = ({ activo = false }: { activo?: boolean }) => (
  <Icono relleno={activo}>
    <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
    {!activo && <path d="M9 21v-8h6v8" />}
  </Icono>
)
export const IconoCamara = ({ size }: { size?: number }) => (
  <Icono size={size}>
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </Icono>
)
export const IconoCalendario = ({ size }: { size?: number }) => (
  <Icono size={size}>
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M16 2v4M8 2v4M3 10h18" />
  </Icono>
)
export const IconoUsuario = ({ size }: { size?: number }) => (
  <Icono size={size}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </Icono>
)
export const IconoSalir = () => (
  <Icono size={20}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="M16 17l5-5-5-5M21 12H9" />
  </Icono>
)
export const IconoTelefono = ({ size = 14 }: { size?: number }) => (
  <Icono size={size}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.18 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.1 9.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  </Icono>
)
export const IconoWhatsApp = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.59-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35z" />
    <path d="M12 0C5.37 0 0 5.37 0 12c0 2.12.55 4.11 1.52 5.84L0 24l6.34-1.52A11.93 11.93 0 0 0 12 24c6.63 0 12-5.37 12-12S18.63 0 12 0zm0 22c-1.86 0-3.6-.5-5.1-1.37l-.37-.22-3.76.9.9-3.76-.22-.37A9.97 9.97 0 0 1 2 12C2 6.48 6.48 2 12 2s10 4.48 10 10-4.48 10-10 10z" />
  </svg>
)
export const IconoOjo = ({ tachado }: { tachado: boolean }) =>
  tachado ? (
    <Icono size={20}>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <path d="M1 1l22 22" />
    </Icono>
  ) : (
    <Icono size={20}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </Icono>
  )
export const IconoDocumento = () => (
  <Icono>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6M8 13h8M8 17h5" />
  </Icono>
)
export const IconoCheck = ({ size = 16 }: { size?: number }) => (
  <Icono size={size}>
    <path d="M20 6 9 17l-5-5" />
  </Icono>
)
export const IconoAlerta = ({ size = 16 }: { size?: number }) => (
  <Icono size={size}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4M12 16h.01" />
  </Icono>
)
export const IconoCruz = ({ size = 16 }: { size?: number }) => (
  <Icono size={size}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Icono>
)

export const IconoCorreo = ({ size = 16 }: { size?: number }) => (
  <Icono size={size}>
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 6-10 7L2 6" />
  </Icono>
)

export const ICONO_ESTADO: Record<EstadoActividad, () => ReactNode> = {
  aprobada: () => <IconoCheck />,
  revision: () => <IconoAlerta />,
  rechazada: () => <IconoCruz />,
  sin_evidencia: () => <IconoCamara size={18} />,
}

// ─── Componentes ─────────────────────────────────────────────────────────────

export function Marca({ grande = false }: { grande?: boolean }) {
  return (
    <span className={`sgr-marca ${grande ? 'sgr-marca--grande' : ''}`} aria-hidden="true">
      SGR
    </span>
  )
}

export function Avatar({ iniciales, tamano = 'md', enLinea = false }: { iniciales: string; tamano?: 'sm' | 'md' | 'lg'; enLinea?: boolean }) {
  return (
    <span className={`avatar avatar--${tamano}`} aria-hidden="true">
      {iniciales}
      {enLinea && <span className="avatar__en-linea" />}
    </span>
  )
}

export function Semaforo({ estado, texto }: { estado: EstadoActividad; texto?: string }) {
  return (
    <span className={`semaforo semaforo--${estado}`}>
      <span className="semaforo__luz" aria-hidden="true" />
      {texto || ETIQUETA_ESTADO[estado]}
    </span>
  )
}

export const IconoFlecha = ({ size = 18, atras = false }: { size?: number; atras?: boolean }) => (
  <Icono size={size}>
    <path d={atras ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
  </Icono>
)

/** Título de pantalla que recibe el foco al montar (anuncia el cambio de pantalla). */
export function TituloPantalla({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [])
  return (
    <h1 ref={ref} tabIndex={-1} className={className}>
      {children}
    </h1>
  )
}

/** Encabezado navy de los módulos (Evidencia, Estado, Perfil). */
export function EncabezadoModulo({
  antetitulo = 'SGR · Módulo',
  titulo,
  subtitulo,
  children,
}: {
  antetitulo?: string
  titulo: string
  subtitulo?: string
  children?: ReactNode
}) {
  return (
    <header className="app-header">
      <p className="app-header__ante mb-1">{antetitulo}</p>
      <TituloPantalla className="app-header__titulo mb-0">{titulo}</TituloPantalla>
      {subtitulo && <p className="app-header__sub mb-0 mt-1">{subtitulo}</p>}
      {children}
    </header>
  )
}

export function TituloSeccion({ id, children, accion }: { id: string; children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
      <h2 id={id} className="titulo-seccion mb-0">
        {children}
      </h2>
      {accion}
    </div>
  )
}
