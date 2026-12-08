// Datos de prueba del modo simulado. No son personas ni credenciales reales.
import type { Actividad, Directivo, Funcionario, Item } from './types'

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

export const ACTIVIDADES_INICIALES: Actividad[] = [
  {
    id: 'act-006',
    codigo: 'ACT-000106',
    nombre: 'Reunión con junta de vecinos Villa Esperanza',
    item: 'Atención a organizaciones',
    fecha: '2026-12-03',
    estado: 'sin_evidencia',
    observacion: '',
    puedeSubirEvidencia: true,
  },
  {
    id: 'act-001',
    codigo: 'ACT-000101',
    nombre: 'Instalación de lomo de toro en Avenida Aguirre',
    item: 'Obras menores en vía pública',
    fecha: '2026-09-10',
    estado: 'aprobada',
    observacion: '',
    puedeSubirEvidencia: false,
  },
  {
    id: 'act-002',
    codigo: 'ACT-000102',
    nombre: 'Compra de regalos para Navidad 2026',
    item: 'Atención a organizaciones',
    fecha: '2026-09-08',
    estado: 'revision',
    observacion: '',
    puedeSubirEvidencia: false,
  },
  {
    id: 'act-003',
    codigo: 'ACT-000103',
    nombre: 'Reparación de luminarias en Plaza Los Héroes',
    item: 'Obras menores en vía pública',
    fecha: '2026-09-05',
    estado: 'rechazada',
    observacion: 'La foto no muestra las luminarias reparadas.',
    puedeSubirEvidencia: false,
  },
  {
    id: 'act-004',
    codigo: 'ACT-000104',
    nombre: 'Fiscalización de retiro de residuos voluminosos',
    item: 'Fiscalización en terreno',
    fecha: '2026-09-02',
    estado: 'aprobada',
    observacion: '',
    puedeSubirEvidencia: false,
  },
  {
    id: 'act-005',
    codigo: 'ACT-000105',
    nombre: 'Demarcación de pasos peatonales en sector centro',
    item: 'Obras menores en vía pública',
    fecha: '2026-08-29',
    estado: 'aprobada',
    observacion: '',
    puedeSubirEvidencia: false,
  },
]
