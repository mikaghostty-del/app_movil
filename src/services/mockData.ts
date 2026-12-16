// Datos de prueba del modo simulado. No son personas ni credenciales reales.
import type { Actividad, Compromiso, Directivo, Funcionario, Item } from './types'

export const DOMINIO_PRUEBA = 'sgr.example'

/** Usuario «registrado en el SGR» para el acceso simulado. */
export const USUARIOS_PRUEBA: Array<Funcionario & { clave: string }> = [
  {
    id: 'func-001',
    nombre: 'Carlos Andrés Muñoz Vera',
    nombreCorto: 'Carlos',
    iniciales: 'CM',
    correo: `c.munoz@${DOMINIO_PRUEBA}`,
    rol: 'Funcionario',
    cargo: 'Profesional de Apoyo Territorial',
    delegacion: 'Delegación Centro (demo)',
    clave: 'Prueba2026',
  },
]

export const ITEMS: Item[] = [
  { id: 'item-1', nombre: 'Obras menores en vía pública' },
  { id: 'item-2', nombre: 'Atención a organizaciones' },
  { id: 'item-3', nombre: 'Fiscalización en terreno' },
]

export const DIRECTIVOS: Directivo[] = [
  { id: 'dir-1', nombre: 'Verónica Palma Ríos', cargo: 'Delegado/a', iniciales: 'VP', correo: `v.palma@${DOMINIO_PRUEBA}` },
  { id: 'dir-2', nombre: 'Rodrigo Fuentes Leal', cargo: 'Delegado/a', iniciales: 'RF', correo: `r.fuentes@${DOMINIO_PRUEBA}` },
]

/** Completa una actividad de prueba con los campos de su ficha. */
function actividad(datos: Partial<Actividad> & Pick<Actividad, 'id' | 'codigo' | 'nombre' | 'item' | 'fecha' | 'estado'>): Actividad {
  const motivo = datos.motivo ?? ''
  const tipoRechazo = datos.tipoRechazo ?? (datos.estado === 'rechazada' ? 'foto' : '')
  const etiquetas = { aprobada: 'Aprobada', revision: 'En revisión', rechazada: 'Rechazada', sin_evidencia: 'Sin evidencia' }
  return {
    estadoTexto: tipoRechazo === 'datos' ? 'Corrección solicitada' : etiquetas[datos.estado],
    motivo,
    observacion: motivo,
    tipoRechazo,
    puedeSubirEvidencia: datos.estado === 'sin_evidencia',
    puedeReenviarFoto: tipoRechazo === 'foto',
    tieneFoto: datos.estado !== 'sin_evidencia',
    accion: 'Coordinación con la unidad municipal correspondiente',
    contacto: 'Vecino de prueba',
    telefono: '+56 9 0000 0000',
    organizacion: 'Junta de vecinos (demo)',
    territorio: 'Sector centro (demo)',
    historial: [],
    ...datos,
  }
}

export const ACTIVIDADES_INICIALES: Actividad[] = [
  actividad({
    id: 'act-006',
    codigo: 'ACT-2026-000106',
    nombre: 'Reunión con junta de vecinos Villa Esperanza',
    item: 'Atención a organizaciones',
    fecha: '2026-12-03',
    estado: 'sin_evidencia',
  }),
  actividad({
    id: 'act-001',
    codigo: 'ACT-2026-000101',
    nombre: 'Instalación de lomo de toro en Avenida Aguirre',
    item: 'Obras menores en vía pública',
    fecha: '2026-09-10',
    estado: 'aprobada',
    historial: [
      { fecha: '2026-09-12T10:20:00', texto: 'Evidencia aprobada por el delegado/a' },
      { fecha: '2026-09-10T17:05:00', texto: 'Foto enviada al SGR' },
    ],
  }),
  actividad({
    id: 'act-002',
    codigo: 'ACT-2026-000102',
    nombre: 'Compra de regalos para Navidad 2026',
    item: 'Atención a organizaciones',
    fecha: '2026-09-08',
    estado: 'revision',
    historial: [{ fecha: '2026-09-08T12:00:00', texto: 'Foto enviada al SGR' }],
  }),
  actividad({
    id: 'act-003',
    codigo: 'ACT-2026-000103',
    nombre: 'Reparación de luminarias en Plaza Los Héroes',
    item: 'Obras menores en vía pública',
    fecha: '2026-09-05',
    estado: 'rechazada',
    motivo: 'La foto no muestra las luminarias reparadas.',
    historial: [
      { fecha: '2026-09-06T09:30:00', texto: 'Evidencia rechazada: La foto no muestra las luminarias reparadas.' },
      { fecha: '2026-09-05T18:10:00', texto: 'Foto enviada al SGR' },
    ],
  }),
  actividad({
    id: 'act-004',
    codigo: 'ACT-2026-000104',
    nombre: 'Fiscalización de retiro de residuos voluminosos',
    item: 'Fiscalización en terreno',
    fecha: '2026-09-02',
    estado: 'rechazada',
    tipoRechazo: 'datos',
    motivo: 'El teléfono de contacto no corresponde al vecino atendido.',
    historial: [
      { fecha: '2026-09-04T11:00:00', texto: 'El delegado/a solicitó una corrección: El teléfono de contacto no corresponde al vecino atendido.' },
    ],
  }),
  actividad({
    id: 'act-005',
    codigo: 'ACT-2026-000105',
    nombre: 'Demarcación de pasos peatonales en sector centro',
    item: 'Obras menores en vía pública',
    fecha: '2026-08-29',
    estado: 'aprobada',
  }),
]

function compromiso(datos: Partial<Compromiso> & Pick<Compromiso, 'id' | 'codigo' | 'nombre' | 'item' | 'fechaLimite' | 'estado' | 'estadoTexto' | 'semaforo'>): Compromiso {
  return {
    plazo: 'en_plazo',
    motivo: '',
    puedeSubirFoto: ['ingresado', 'pendiente', 'en_proceso'].includes(datos.estado),
    revision: 1,
    tieneFoto: datos.semaforo !== 'sin_evidencia',
    contacto: 'Presidenta junta de vecinos (demo)',
    telefono: '+56 9 0000 0000',
    organizacion: 'Junta de vecinos (demo)',
    territorio: 'Sector centro (demo)',
    dependencia: '',
    actividadCodigo: '',
    historial: [],
    ...datos,
  }
}

export const COMPROMISOS_INICIALES: Compromiso[] = [
  compromiso({
    id: 'sol-021',
    codigo: 'SOL-000021',
    nombre: 'Gestionar poda de árboles en pasaje Los Aromos',
    item: 'Obras menores en vía pública',
    fechaLimite: '2026-12-20',
    estado: 'ingresado',
    estadoTexto: 'Ingresado',
    semaforo: 'sin_evidencia',
    plazo: 'por_vencer',
    historial: [{ fecha: '2026-12-01T09:00:00', texto: 'Ingresado · Responsable: Carlos Andrés Muñoz Vera' }],
  }),
  compromiso({
    id: 'sol-018',
    codigo: 'SOL-000018',
    nombre: 'Coordinar retiro de microbasural en calle Las Rosas',
    item: 'Fiscalización en terreno',
    fechaLimite: '2026-12-28',
    estado: 'en_proceso',
    estadoTexto: 'En proceso',
    semaforo: 'rechazada',
    motivo: 'La foto es de otro sector; envía una del lugar ya limpio.',
    revision: 4,
    historial: [
      { fecha: '2026-12-05T16:40:00', texto: 'Foto rechazada · La foto es de otro sector; envía una del lugar ya limpio.' },
      { fecha: '2026-12-04T12:15:00', texto: 'Foto enviada · Por verificar' },
    ],
  }),
]
