import type { Actividad } from '../services'
import {
  contarPorEstado,
  EncabezadoModulo,
  formatearFecha,
  ICONO_ESTADO,
  IconoCheck,
  Semaforo,
  TituloSeccion,
  type FiltroEstado,
} from '../ui'

export default function PantallaEstado({
  actividades,
  cargando,
  filtro,
  onFiltro,
  onSubirEvidencia,
}: {
  actividades: Actividad[]
  cargando: boolean
  filtro: FiltroEstado
  onFiltro: (f: FiltroEstado) => void
  onSubirEvidencia: (actividadId: string) => void
}) {
  const conteo = contarPorEstado(actividades)
  const total = actividades.length
  const porcentaje = total ? Math.round((conteo.aprobada / total) * 100) : 0
  const filtradas = filtro === 'todas' ? actividades : actividades.filter((a) => a.estado === filtro)

  const filtros: Array<{ valor: FiltroEstado; etiqueta: string; total: number }> = [
    { valor: 'todas', etiqueta: 'Todas', total },
    { valor: 'aprobada', etiqueta: 'Aprobadas', total: conteo.aprobada },
    { valor: 'revision', etiqueta: 'En revisión', total: conteo.revision },
    { valor: 'rechazada', etiqueta: 'Rechazadas', total: conteo.rechazada },
  ]
  const filtroActivo = filtros.find((f) => f.valor === filtro)!

  const cifras = [
    { etiqueta: 'Aprobadas', valor: conteo.aprobada, clase: '' },
    { etiqueta: 'En revisión', valor: conteo.revision, clase: 'cifra--oro' },
    { etiqueta: 'Rechazadas', valor: conteo.rechazada, clase: 'cifra--rojo' },
    { etiqueta: 'Total', valor: total, clase: '' },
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
        <TituloSeccion id="actividades-titulo">Mis actividades</TituloSeccion>

        <div className="filtros mb-3" role="group" aria-label="Filtrar actividades por estado">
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
            ? 'Cargando actividades…'
            : `Mostrando ${filtradas.length} ${filtradas.length === 1 ? 'actividad' : 'actividades'}${
                filtro === 'todas' ? '' : ` · filtro: ${filtroActivo.etiqueta}`
              }`}
        </p>

        {!cargando && filtradas.length === 0 ? (
          <div className="card tarjeta text-center">
            <div className="card-body p-4">
              <p className="fw-semibold text-navy mb-1">No hay actividades {filtroActivo.etiqueta.toLowerCase()}</p>
              <p className="small texto-suave mb-3">Prueba con otro filtro o revisa todas tus actividades.</p>
              <button type="button" className="btn btn-primary" onClick={() => onFiltro('todas')}>
                Ver todas
              </button>
            </div>
          </div>
        ) : (
          <ul className="list-unstyled d-grid gap-2 mb-0" aria-labelledby="actividades-titulo">
            {filtradas.map((a) => (
              <li key={a.id} className="actividad">
                <span className={`actividad__icono actividad__icono--${a.estado}`} aria-hidden="true">
                  {ICONO_ESTADO[a.estado]()}
                </span>
                <div className="min-w-0 flex-grow-1">
                  <p className="actividad__nombre mb-1">{a.nombre}</p>
                  <p className="small texto-suave mb-2">
                    {a.item} · {formatearFecha(a.fecha)}
                    {a.codigo && <> · {a.codigo}</>}
                  </p>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <Semaforo estado={a.estado} />
                    {a.puedeSubirEvidencia && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm btn-tactil"
                        onClick={() => onSubirEvidencia(a.id)}
                        aria-label={`Subir evidencia de ${a.nombre}`}
                      >
                        Subir evidencia
                      </button>
                    )}
                  </div>
                  {a.estado === 'rechazada' && a.observacion && (
                    <p className="motivo-rechazo small mt-2 mb-0">
                      <strong>Motivo del rechazo:</strong> {a.observacion}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
