import { useState } from 'react'
import { api, type Actividad, type Compromiso, type Directivo, type EstadoRevisado, type Funcionario, type Referencia } from '../services'
import { abrirEnlaceExterno } from '../nativo'
import {
  Avatar,
  capitalizar,
  contarPorEstado,
  destinosDeFoto,
  formatearFecha,
  IconoCalendario,
  IconoCamara,
  IconoCorreo,
  IconoDocumento,
  TituloPantalla,
  TituloSeccion,
  type FiltroEstado,
  type Pantalla,
} from '../ui'

const RESUMEN: Array<{ estado: EstadoRevisado; etiqueta: string }> = [
  { estado: 'aprobada', etiqueta: 'Aprobadas' },
  { estado: 'revision', etiqueta: 'En revisión' },
  { estado: 'rechazada', etiqueta: 'Rechazadas' },
]

export default function PantallaInicio({
  funcionario,
  actividades,
  compromisos,
  directivos,
  cargando,
  onIr,
  onVerEstado,
  onVerCompromisos,
  onSubirEvidencia,
  onAbrir,
  onAviso,
}: {
  funcionario: Funcionario
  actividades: Actividad[]
  compromisos: Compromiso[]
  directivos: Directivo[]
  cargando: boolean
  onIr: (p: Pantalla) => void
  onVerEstado: (f: FiltroEstado) => void
  onVerCompromisos: () => void
  onSubirEvidencia: (ref: Referencia) => void
  onAbrir: (ref: Referencia) => void
  onAviso: (mensaje: string) => void
}) {
  const [verTodos, setVerTodos] = useState(false)
  const conteo = contarPorEstado(actividades)
  const pendientes = destinosDeFoto(actividades, compromisos)
  const compromisosAbiertos = compromisos.filter((c) => c.estado !== 'realizado' && c.estado !== 'retirado')
  const compromisosVencidos = compromisosAbiertos.filter((c) => c.plazo === 'vencida').length
  const fechaHoy = capitalizar(
    new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(
      new Date(),
    ),
  )

  function escribir(d: Directivo) {
    if (api.modo === 'mock') {
      onAviso(`Correo simulado a ${d.nombre}. Conectada al SGR, se abrirá tu app de correo.`)
      return
    }
    abrirEnlaceExterno(`mailto:${d.correo}`)
  }

  return (
    <>
      <header className="app-header app-header--inicio">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
          <div className="min-w-0">
            <p className="app-header__ante mb-0">SGR · Funcionario</p>
            <p className="app-header__fecha mb-0">{fechaHoy}</p>
          </div>
          <button type="button" className="btn-avatar" onClick={() => onIr('perfil')} aria-label="Ver mi perfil">
            <Avatar iniciales={funcionario.iniciales} tamano="sm" enLinea />
          </button>
        </div>

        <div className="bienvenida">
          <Avatar iniciales={funcionario.iniciales} tamano="lg" />
          <div className="min-w-0">
            <p className="bienvenida__saludo mb-0">Bienvenido/a</p>
            <TituloPantalla className="bienvenida__nombre mb-0">{funcionario.nombre}</TituloPantalla>
            {funcionario.cargo && <p className="bienvenida__cargo mb-0">{funcionario.cargo}</p>}
            {funcionario.delegacion && <p className="bienvenida__unidad mb-0">{funcionario.delegacion}</p>}
          </div>
        </div>
      </header>

      <div className="contenido">
        {directivos.length > 0 && (
          <section aria-labelledby="cabecera-titulo" className="mb-4">
            <TituloSeccion
              id="cabecera-titulo"
              accion={
                directivos.length > 2 && (
                  <button
                    type="button"
                    className="btn-texto"
                    aria-expanded={verTodos}
                    aria-controls="lista-directivos"
                    onClick={() => setVerTodos((v) => !v)}
                  >
                    {verTodos ? 'Ver menos' : 'Ver todos'}
                  </button>
                )
              }
            >
              Cabecera de la delegación
            </TituloSeccion>
            <ul id="lista-directivos" className={`directivos ${verTodos ? 'directivos--todos' : ''}`}>
              {directivos.map((d) => (
                <li key={d.id} className="directivo">
                  <div className="mb-2">
                    <Avatar iniciales={d.iniciales} tamano="md" />
                  </div>
                  <p className="directivo__nombre mb-0">{d.nombre}</p>
                  <p className="directivo__cargo">{d.cargo}</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm btn-llamar mt-auto"
                    onClick={() => escribir(d)}
                    aria-label={`Escribir un correo a ${d.nombre}`}
                  >
                    <IconoCorreo />
                    Escribir
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="modulos-titulo" className="mb-4">
          <TituloSeccion id="modulos-titulo">Módulos principales</TituloSeccion>
          <div className="row g-3">
            <div className="col-6">
              <button type="button" className="modulo modulo--principal" onClick={() => onIr('evidencia')}>
                <span className="modulo__icono">
                  <IconoCamara />
                </span>
                <span className="modulo__titulo">Subir evidencia</span>
                <span className="modulo__detalle">Foto de la actividad</span>
                <span className="modulo__pie">
                  <span className="punto punto--oro" aria-hidden="true" />
                  {cargando ? 'Cargando…' : pendientes.length === 1 ? '1 pendiente' : `${pendientes.length} pendientes`}
                </span>
              </button>
            </div>
            <div className="col-6">
              <button type="button" className="modulo" onClick={() => onVerEstado('todas')}>
                <span className="modulo__icono">
                  <IconoCalendario />
                </span>
                <span className="modulo__titulo">Estado</span>
                <span className="modulo__detalle">Mis actividades</span>
                <span className="modulo__pie">
                  <strong className="text-verde">{conteo.aprobada}</strong>&nbsp;/ {actividades.length} aprobadas
                </span>
              </button>
            </div>
            <div className="col-12">
              <button type="button" className="modulo modulo--fila" onClick={onVerCompromisos}>
                <span className="modulo__icono">
                  <IconoDocumento />
                </span>
                <span className="min-w-0">
                  <span className="modulo__titulo">Compromisos del Tubo</span>
                  <span className="modulo__detalle">Asignados a ti, con fecha límite</span>
                  <span className="modulo__pie">
                    {cargando
                      ? 'Cargando…'
                      : `${compromisosAbiertos.length} ${compromisosAbiertos.length === 1 ? 'abierto' : 'abiertos'}`}
                    {!cargando && compromisosVencidos > 0 && (
                      <strong className="text-rojo">&nbsp;· {compromisosVencidos} vencido{compromisosVencidos === 1 ? '' : 's'}</strong>
                    )}
                  </span>
                </span>
              </button>
            </div>
          </div>
        </section>

        <section aria-labelledby="resumen-titulo" className="mb-4">
          <TituloSeccion id="resumen-titulo">Resumen de actividades</TituloSeccion>
          <ul className="row g-2 list-unstyled mb-0">
            {RESUMEN.map(({ estado, etiqueta }) => (
              <li key={estado} className="col-4">
                <button
                  type="button"
                  className={`resumen resumen--${estado}`}
                  onClick={() => onVerEstado(estado)}
                  aria-label={`${conteo[estado]} ${etiqueta.toLowerCase()}. Ver en Estado`}
                >
                  <span className="resumen__numero">{cargando ? '–' : conteo[estado]}</span>
                  <span className="resumen__etiqueta">
                    <span className="semaforo__luz" aria-hidden="true" />
                    {etiqueta}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="pendientes-titulo">
          <TituloSeccion id="pendientes-titulo">Pendientes de evidencia</TituloSeccion>
          {pendientes.length === 0 ? (
            <div className="card tarjeta">
              <div className="card-body small texto-suave">
                {cargando ? 'Cargando…' : 'No tienes nada esperando foto. ¡Todo al día!'}
              </div>
            </div>
          ) : (
            <ul className="list-unstyled d-grid gap-2 mb-0">
              {pendientes.slice(0, 4).map((d) => (
                <li key={d.clave} className="card tarjeta">
                  <div className="card-body d-flex align-items-center gap-3">
                    <button type="button" className="pendiente__info min-w-0 flex-grow-1" onClick={() => onAbrir(d.ref)}>
                      <span className="fw-semibold text-navy mb-1 texto-recortado d-block">{d.nombre}</span>
                      <span className="small texto-suave d-block">
                        {d.ref.tipo === 'compromiso' ? 'Compromiso · vence ' : `${d.item} · `}
                        {formatearFecha(d.fecha)}
                      </span>
                      {d.motivo && <span className="small text-rojo d-block">Foto rechazada: toca para ver el motivo</span>}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm btn-tactil flex-shrink-0"
                      onClick={() => onSubirEvidencia(d.ref)}
                      aria-label={`Subir foto de ${d.nombre}`}
                    >
                      Subir
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
