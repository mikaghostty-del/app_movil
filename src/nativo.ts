// Integración con Android (Capacitor). En el navegador estas funciones no hacen nada.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { App as AppNativa } from '@capacitor/app'

export const esNativo = Capacitor.isNativePlatform()

/** Íconos claros sobre la barra de estado navy. */
export function configurarBarras() {
  if (!esNativo) return
  SystemBars.setStyle({ style: SystemBarsStyle.Dark }).catch(() => undefined)
}

/**
 * Botón «Atrás» de Android. El manejador devuelve true si consumió el evento
 * (por ejemplo, volvió a Inicio); si devuelve false, la app se cierra.
 */
export function escucharBotonAtras(manejador: () => boolean) {
  if (!esNativo) return () => undefined
  const registro = AppNativa.addListener('backButton', () => {
    if (!manejador()) AppNativa.exitApp()
  })
  return () => {
    registro.then((r) => r.remove())
  }
}

/** Abre el marcador telefónico o WhatsApp (Android lanza la app correspondiente). */
export function abrirEnlaceExterno(url: string) {
  window.location.href = url
}
