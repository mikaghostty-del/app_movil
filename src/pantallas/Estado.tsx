import type { Actividad, Compromiso, EstadoActividad, Referencia } from '../services'
import {
  contarPorEstado,
  EncabezadoModulo,
  formatearFecha,
  ICONO_ESTADO,
  IconoCheck,
  IconoFlecha,
  Semaforo,
  TituloSeccion,
  type FiltroEstado,
} from '../ui'

export type Lista = 'actividades' | 'compromisos'

/** Fila común para actividades y compromisos: todas se abren en su ficha. */
interface Fila {
  ref: Referencia
  nombre: string
  detalle: string
  estado: EstadoActividad
  estadoTexto: string
  motivo: string
  pide: string
}

function filaDeActividad(a: Actividad): Fila {
  return {
    ref: { tipo: 'actividad', id: a.id },
    nombre: a.nombre,
    detalle: [a.item, formatearFecha(a.fecha), a.codigo].filter(Boolean).join(' · '),
    estado: a.estado,
    estadoTexto: a.estadoTexto,
    motivo: a.estado === 'rechazada' ? a.motivo : '',
    pide: a.puedeReenviarFoto ? 'Sube una foto nueva' : a.puedeSubirEvidencia ? 'Falta la foto' : '',
  }
}

function filaDeCompromiso(c: Compromiso): Fila {
  return {
    ref: { tipo: 'compromiso', id: c.id },
    nombre: c.nombre,
    detalle: [c.item, `Vence ${formatearFecha(c.fechaLimite)}`, c.codigo].filter(Boolean).join(' · '),
    estado: c.semaforo,
    estadoTexto: c.estadoTexto,
    motivo: c.semaforo === 'rechazada' ? c.motivo : '',
    pide: c.puedeSubirFoto ? (c.motivo ? 'Sube una foto nueva' : 'Falta la foto') : '',
  }
}

export default function PantallaEstado({
  actividades,
  compromisos,
  cargando,
  lista,
  filtro,
  onLista,
  onFiltro,
  onAbrir,
}: {
  actividades: Actividad[]
  compromisos: Compromiso[]
  cargando: boolean
  lista: Lista
  filtro: FiltroEstado
  onLista: (l: Lista) => void
  onFiltro: (f: FiltroEstado) => void
  onAbrir: (ref: Referencia) => void
}) {
  const conteo = contarPorEstado(actividades)
  const total = actividades.length
  const porcentaje = total ? Math.round((conteo.aprobada / total) * 100) : 0

  const filas = lista === 'actividades' ? actividades.map(filaDeActividad) : compromisos.map(filaDeCompromiso)
  const conteoLista = { aprobada: 0, revision: 0, rechazada: 0, sin_evidencia: 0 }
  for (const f of filas) conteoLista[f.estado] += 1
  const filtradas = filtro === 'todas' ? filas : filas.filter((f) => f.estado === filtro)

  const filtros: Array<{ valor: FiltroEstado; etiqueta: string; total: number }> = [
    { valor: 'todas', etiqueta: 'Todas', total: filas.length },
    { valor: 'aprobada', etiqueta: lista === 'actividades' ? 'Aprobadas' : 'Realizados', total: conteoLista.aprobada },
    { valor: 'revision', etiqueta: 'En revisión', total: conteoLista.revision },
    { valor: 'rechazada', etiqueta: 'Rechazadas', total: conteoLista.rechazada },
  ]
  const filtroActivo = filtros.find((f) => f.valor === filtro)!
  const nombreLista = lista === 'actividades' ? 'actividades' : 'compromisos'

  const cifras = [
    { etiqueta: 'Aprobadas', valor: conteo.aprobada, clase: '' },
    { etiqueta: 'En revisión', valor: conteo.revision, clase: 'cifra--oro' },
    { etiqueta: 'Rechazadas', valor: conteo.rechazada, clase: 'cifra--rojo' },
    { etiqueta: 'Total', valor: total, clase: '' },
  ]

  const pestanas: Array<{ valor: Lista; etiqueta: string; total: number }> = [
    { valor: 'actividades', etiqueta: 'Actividades', total: actividades.length },
    { valor: 'compromisos', etiqueta: 'Compromisos del Tubo', total: compromisos.length },
  ]

  return (
    <>
      <EncabezadoModulo titulo="Estado de actividades" subtitulo="Revisión de tus evidencias en el SGR">
        <dl className="cifras mt-3 mb-0">
          {cifras.map((c) => (
            <div key={c.etiqueta} className={`cifra ${c.clase}`}>
              <dt className="cifra__etiqueta">{c.etiqueta}</dt>
              <dd className="cifra__valor">{cargando ? '–' : c.valor}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3">
          <div className="d-flex justify-content-between small progreso__texto mb-1">
            <span id="progreso-etiqueta">Actividades aprobadas</span>
            <span>{porcentaje}% aprobado</span>
          </div>
          <div
            className="progreso"
            role="progressbar"
            aria-labelledby="progreso-etiqueta"
            aria-valuenow={porcentaje}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progreso__barra" style={{ width: `${porcentaje}%` }} />
          </div>
        </div>
      </EncabezadoModulo>

      <div className="contenido">
        <div className="pestanas mb-3" role="group" aria-label="Qué registros mostrar">
          {pestanas.map((p) => {
            const activa = p.valor === lista
            return (
              <button
                key={p.valor}
                type="button"
                className={`pestana ${activa ? 'pestana--activa' : ''}`}
                aria-pressed={activa}
                onClick={() => onLista(p.valor)}
              >
                {p.etiqueta}
                <span className="pestana__total">{p.total}</span>
              </button>
            )
          })}
        </div>

        <TituloSeccion id="lista-titulo">
          {lista === 'actividades' ? 'Mis actividades' : 'Mis compromisos del Tubo'}
        </TituloSeccion>

        <div className="filtros mb-3" role="group" aria-label={`Filtrar ${nombreLista} por estado`}>
          {filtros.map((f) => {
            const activo = f.valor === filtro
            return (
              <button
                key={f.valor}
                type="button"
                className={`filtro ${activo ? 'filtro--activo' : ''}`}
                aria-pressed={activo}
                onClick={() => onFiltro(f.valor)}
              >
                {activo && <IconoCheck size={14} />}
                <span className="filtro__texto">{f.etiqueta}</span>
                <span className="filtro__total">{f.total}</span>
              </button>
            )
          })}
        </div>

        <p className="small texto-suave mb-2" aria-live="polite">
          {cargando
            ? 'Cargando…'
            : `Mostrando ${filtradas.length} ${filtradas.length === 1 ? (lista === 'actividades' ? 'actividad' : 'compromiso') : nombreLista}${
                filtro === 'todas' ? '' : ` · filtro: ${filtroActivo.etiqueta}`
              }. Toca uno para ver su detalle.`}
        </p>

        {!cargando && filtradas.length === 0 ? (
          <div className="card tarjeta text-center">
            <div className="card-body p-4">
              {lista === 'compromisos' && filas.length === 0 ? (
                <>
                  <p className="fw-semibold text-navy mb-1">No tienes compromisos en el Tubo</p>
                  <p className="small texto-suave mb-0">
                    Cuando te asignen un compromiso en el SGR, aparecerá aquí con su fecha límite.
                  </p>
                </>
              ) : (
                <>
                  <p className="fw-semibold text-navy mb-1">
                    No hay {nombreLista} {filtroActivo.etiqueta.toLowerCase()}
                  </p>
                  <p className="small texto-suave mb-3">Prueba con otro filtro.</p>
                  <button type="button" className="btn btn-primary" onClick={() => onFiltro('todas')}>
                    Ver todas
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <ul className="list-unstyled d-grid gap-2 mb-0" aria-labelledby="lista-titulo">
            {filtradas.map((f) => (
              <li key={`${f.ref.tipo}-${f.ref.id}`}>
                <button type="button" className="actividad actividad--boton" onClick={() => onAbrir(f.ref)}>
                  <span className={`actividad__icono actividad__icono--${f.estado}`} aria-hidden="true">
                    {ICONO_ESTADO[f.estado]()}
                  </span>
                  <span className="min-w-0 flex-grow-1 d-block">
                    <span className="actividad__nombre d-block mb-1">{f.nombre}</span>
                    <span className="small texto-suave d-block mb-2">{f.detalle}</span>
                    <span className="d-flex flex-wrap align-items-center gap-2">
                      <Semaforo estado={f.estado} texto={f.estadoTexto} />
                      {f.pide && <span className="etiqueta-accion">{f.pide}</span>}
                    </span>
                    {f.motivo && (
                      <span className="motivo-rechazo small mt-2 mb-0 d-block">
                        <strong>Motivo:</strong> {f.motivo}
                      </span>
                    )}
                  </span>
                  <span className="actividad__flecha" aria-hidden="true">
                    <IconoFlecha />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
