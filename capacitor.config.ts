import { existsSync, readFileSync } from 'node:fs'
import type { CapacitorConfig } from '@capacitor/cli'

/** Lee VITE_SGR_API_URL como lo hace «vite build --mode android» (el CLI de Capacitor no los carga solo). */
function urlSGR(): string {
  for (const archivo of ['.env.android.local', '.env.android', '.env.local', '.env']) {
    if (!existsSync(archivo)) continue
    const linea = readFileSync(archivo, 'utf8')
      .split(/\r?\n/)
      .find((l) => l.trim().startsWith('VITE_SGR_API_URL='))
    if (linea) return linea.split('=').slice(1).join('=').trim()
  }
  return process.env.VITE_SGR_API_URL ?? ''
}

// Con un SGR local por http (desarrollo), la app también debe cargarse por http
// o Android bloquea las peticiones como contenido mixto. En producción el SGR
// usa https y la app queda en https://localhost.
const sgrPorHttp = urlSGR().startsWith('http://')

const config: CapacitorConfig = {
  // Identificador del paquete Android. Cámbialo antes de publicar en Play Store.
  appId: 'cl.sgr.funcionario',
  appName: 'SGR Funcionario',
  webDir: 'dist',
  server: sgrPorHttp ? { androidScheme: 'http', cleartext: true } : undefined,
  plugins: {
    SystemBars: {
      // Inyecta --safe-area-inset-* para que la barra inferior respete la navegación por gestos.
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'DARK',
    },
  },
}

export default config
