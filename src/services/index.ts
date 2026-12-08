// Punto único de acceso a datos. La UI importa desde aquí y no sabe si
// está hablando con el simulador o con el SGR real.
import { proveedorSimulado } from './mockApi'
import { proveedorSGR } from './sgrApi'
import type { ProveedorSGR } from './types'

export const api: ProveedorSGR = import.meta.env.VITE_AUTH_MODE === 'sgr' ? proveedorSGR : proveedorSimulado

export * from './types'
export { USUARIOS_PRUEBA } from './mockData'
