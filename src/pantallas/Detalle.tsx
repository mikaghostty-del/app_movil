import { useEffect, useState, type ReactNode } from 'react'
import { api, type Actividad, type Compromiso, type Evento, type Referencia } from '../services'
import {
  formatearFecha,
  formatearFechaHora,
  IconoAlerta,
  IconoCamara,
  IconoFlecha,
  Semaforo,
  TituloPantalla,
  TituloSeccion,
} from '../ui'

const PLAZO: Record<Compromiso['plazo'], string> = {
  en_plazo: 'En plazo',
  por_vencer: 'Por vencer',
  vencida: 'Vencido',
  realizado: 'Realizado',
}

/** Ficha de solo lectura de una actividad o un compromiso del Tubo, en cualquier estado. */
export default function PantallaDetalle({
  referencia,
  actividades,
  compromisos,
  onVolver,
  onSubirFoto,
}: {
  referencia: Referencia
  actividades: Actividad[]
  compromisos: Compromiso[]
  onVolver: () => void
  onSubirFoto: (ref: Referencia) => void
}) {
  const actividad = referencia.tipo === 'actividad' ? actividades.find((a) => a.id === referencia.id) : undefined
  const compromiso = referencia.tipo === 'compromiso' ? compromisos.find((c) => c.id === referencia.id) : undefined
  const registro = actividad ?? compromiso

  if (!registro) {
    return (
      <>
        <Cabecera titulo="Registro no disponible" onVolver={onVolver} />
        <div className="contenido">
          <div className="card tarjeta">
            <div className="card-body small texto-suave">
              Este registro ya no aparece en tu cuenta del SGR. Vuelve a la lista para ver los actuales.
            </div>
          </div>
        </div>
      </>
    )
  }

  const estado = actividad ? actividad.estado : compromiso!.semaforo
  const estadoTexto = actividad ? actividad.estadoTexto : compromiso!.estadoTexto
  const motivo = registro.motivo
  const puedeFoto = actividad ? actividad.puedeSubirEvidencia || actividad.puedeReenviarFoto : compromiso!.puedeSubirFoto
  const esRechazoDeDatos = actividad?.tipoRechazo === 'datos'

  const datos: Array<[string, string]> = actividad
    ? [
        ['Código', actividad.codigo],
        ['Ítem', actividad.item],
        ['Fecha', formatearFecha(actividad.fecha)],
        ['Acción realizada', actividad.accion],
        ['Persona de contacto', actividad.contacto],
        ['Teléfono', actividad.telefono],
        ['Organización', actividad.organizacion],
        ['Territorio', actividad.territorio],
      ]
    : [
        ['Código', compromiso!.codigo],
        ['Ítem', compromiso!.item],
        ['Fecha límite', formatearFecha(compromiso!.fechaLimite)],
        ['Plazo', PLAZO[compromiso!.plazo] ?? ''],
        ['Estado en el Tubo', compromiso!.estadoTexto],
        ['Persona de contacto', compromiso!.contacto],
        ['Teléfono', compromiso!.telefono],
        ['Organización', compromiso!.organizacion],
        ['Territorio', compromiso!.territorio],
        ['Dependencia / qué falta', compromiso!.dependencia],
        ['Actividad generada', compromiso!.actividadCodigo],
      ]

  return (
    <>
      <Cabecera
        antetitulo={actividad ? 'SGR · Actividad' : 'SGR · Compromiso del Tubo'}
        titulo={registro.nombre}
        onVolver={onVolver}
      >
        <div className="mt-2">
          <Semaforo estado={estado} texto={estadoTexto} />
        </div>
      </Cabecera>

      <div className="contenido d-grid gap-4">
        {estado === 'rechazada' && motivo && (
          <section className="aviso-rechazo" aria-labelledby="rechazo-titulo">
            <p id="rechazo-titulo" className="aviso-rechazo__titulo">
              <IconoAlerta size={18} />
              {esRechazoDeDatos ? 'El delegado/a pidió corregir esta actividad' : 'El delegado/a rechazó la foto'}
            </p>
            <p className="mb-2">
              <strong>Motivo:</strong> {motivo}
            </p>
            {esRechazoDeDatos ? (
              <p className="small mb-0">
                La corrección es de los datos de la actividad, no de la foto. Corrígela desde «Mis actividades» en la web
                del SGR; la app te mostrará aquí el nuevo estado.
              </p>
            ) : (
              <p className="small mb-0">Sube una foto nueva que muestre bien el resultado. Volverá a revisión.</p>
            )}
          </section>
        )}

        {puedeFoto && (
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onSubirFoto(referencia)}>
            <IconoCamara size={20} />
            <span className="ms-2">{estado === 'rechazada' ? 'Subir nueva foto' : 'Subir foto de evidencia'}</span>
          </button>
        )}

        <section aria-labelledby="datos-registro">
          <TituloSeccion id="datos-registro">{actividad ? 'Actividad realizada' : 'Compromiso'}</TituloSeccion>
          <div className="card tarjeta">
            <div className="card-body pb-0">
              <p className="detalle-descripcion">{registro.nombre}</p>
            </div>
            <dl className="lista-datos mb-0">
              {datos
                .filter(([, valor]) => valor)
                .map(([etiqueta, valor]) => (
                  <div key={etiqueta} className="lista-datos__fila">
                    <dt>{etiqueta}</dt>
                    <dd className="text-break">{valor}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </section>

        {registro.tieneFoto && <FotoEnviada referencia={referencia} />}

        <Historial eventos={registro.historial} />
      </div>
    </>
  )
}

function Cabecera({
  antetitulo = 'SGR',
  titulo,
  onVolver,
  children,
}: {
  antetitulo?: string
  titulo: string
  onVolver: () => void
  children?: ReactNode
}) {
  return (
    <header className="app-header">
      <button type="button" className="btn-volver mb-2" onClick={onVolver}>
        <IconoFlecha atras />
        Volver
      </button>
      <p className="app-header__ante mb-1">{antetitulo}</p>
      <TituloPantalla className="app-header__titulo app-header__titulo--detalle mb-0">{titulo}</TituloPantalla>
      {children}
    </header>
  )
}

function FotoEnviada({ referencia }: { referencia: Referencia }) {
  const [url, setUrl] = useState<string | null>(null)
  const [estado, setEstado] = useState<'inicial' | 'cargando' | 'error'>('inicial')
  const [error, setError] = useState('')

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  async function ver() {
    setEstado('cargando')
    try {
      const blob = await api.obtenerFoto(referencia)
      setUrl(URL.createObjectURL(blob))
      setEstado('inicial')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la foto.')
      setEstado('error')
    }
  }

  return (
    <section aria-labelledby="foto-titulo">
      <TituloSeccion id="foto-titulo">Foto enviada</TituloSeccion>
      <div className="card tarjeta">
        <div className="card-body">
          {url ? (
            <img src={url} alt="Foto enviada como evidencia" className="foto-enviada" />
          ) : (
            <>
              <button
                type="button"
                className="btn btn-outline-primary w-100"
                onClick={ver}
                disabled={estado === 'cargando'}
              >
                {estado === 'cargando' ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    <span role="status">Cargando foto…</span>
                  </>
                ) : (
                  'Ver la foto enviada'
                )}
              </button>
              {estado === 'error' && (
                <p className="texto-error small mt-2 mb-0" role="alert">
                  {error}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function Historial({ eventos }: { eventos: Evento[] }) {
  if (eventos.length === 0) return null
  return (
    <section aria-labelledby="historial-titulo">
      <TituloSeccion id="historial-titulo">Historial</TituloSeccion>
      <ol className="historial list-unstyled mb-0">
        {eventos.map((e, i) => (
          <li key={`${e.fecha}-${i}`} className="historial__evento">
            <p className="historial__fecha mb-0">{formatearFechaHora(e.fecha)}</p>
            <p className="historial__texto mb-0">{e.texto}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
