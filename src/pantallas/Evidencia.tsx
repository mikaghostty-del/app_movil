import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api, ErrorSGR, type Actividad, type Compromiso, type Referencia } from '../services'
import {
  claveDe,
  destinosDeFoto,
  EncabezadoModulo,
  formatearFecha,
  formatearTamano,
  IconoCamara,
  IconoCheck,
  problemaFoto,
  Semaforo,
  type Pantalla,
} from '../ui'

type Campo = 'actividad' | 'foto' | 'general'
type Errores = Partial<Record<Campo, string>>

const ACEPTA_FOTO = 'image/jpeg,image/png,image/webp'
// La cámara de Android solo se abre si se pide «image/*»; con tipos concretos
// el WebView ofrece la galería. La foto de la cámara es JPEG.
const ACEPTA_CAMARA = 'image/*'

/** Resultado que se muestra tras enviar: la ficha actualizada que devolvió el SGR. */
interface Enviado {
  codigo: string
  nombre: string
  item: string
  fecha: string
  etiquetaFecha: string
  estado: Actividad['estado']
  estadoTexto: string
  clave: string
}

/** Traduce los errores por campo del SGR a los campos de esta pantalla. */
function erroresDesdeSGR(err: unknown): Errores {
  if (!(err instanceof ErrorSGR)) return { general: 'No se pudo enviar la evidencia. Intenta nuevamente.' }
  const errores: Errores = {}
  for (const [campo, mensajes] of Object.entries(err.campos)) {
    const destino: Campo = campo === 'foto' ? 'foto' : 'general'
    errores[destino] = [errores[destino], ...mensajes].filter(Boolean).join(' ')
  }
  if (Object.keys(errores).length === 0) {
    errores[err.codigo === 'no_encontrado' ? 'actividad' : 'general'] = err.message
  }
  return errores
}

export default function PantallaEvidencia({
  actividades,
  compromisos,
  inicial,
  onActividad,
  onCompromiso,
  onIr,
}: {
  actividades: Actividad[]
  compromisos: Compromiso[]
  inicial?: Referencia
  onActividad: (a: Actividad) => void
  onCompromiso: (c: Compromiso) => void
  onIr: (p: Pantalla) => void
}) {
  const pendientes = destinosDeFoto(actividades, compromisos)
  const claveInicial = inicial ? claveDe(inicial) : ''

  const [actividadId, setActividadId] = useState(
    pendientes.some((d) => d.clave === claveInicial) ? claveInicial : (pendientes[0]?.clave ?? ''),
  )
  const [foto, setFoto] = useState<File | null>(null)
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null)
  const [errores, setErrores] = useState<Errores>({})
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<Enviado | null>(null)

  const inputCamara = useRef<HTMLInputElement>(null)
  const inputGaleria = useRef<HTMLInputElement>(null)
  const refs = {
    actividad: useRef<HTMLSelectElement>(null),
    foto: useRef<HTMLButtonElement>(null),
  }
  const exitoRef = useRef<HTMLHeadingElement>(null)

  const actividad = pendientes.find((d) => d.clave === actividadId)

  // Vista previa local: la imagen no sale del dispositivo hasta confirmar.
  useEffect(() => {
    if (!foto) {
      setVistaPrevia(null)
      return
    }
    const url = URL.createObjectURL(foto)
    setVistaPrevia(url)
    return () => URL.revokeObjectURL(url)
  }, [foto])

  useEffect(() => {
    if (resultado) exitoRef.current?.focus()
  }, [resultado])

  function limpiarError(campo: Campo) {
    setErrores((e) => ({ ...e, [campo]: undefined, general: undefined }))
  }

  function alSeleccionar(input: HTMLInputElement) {
    const f = input.files?.[0]
    input.value = ''
    if (!f) return
    const problema = problemaFoto(f)
    if (problema) {
      setErrores((e) => ({ ...e, foto: problema }))
      return
    }
    setFoto(f)
    limpiarError('foto')
  }

  function quitarFoto() {
    setFoto(null)
    requestAnimationFrame(() => refs.foto.current?.focus())
  }

  function validar(): Errores {
    const nuevos: Errores = {}
    if (!actividad) nuevos.actividad = 'Selecciona la actividad o el compromiso al que corresponde la foto.'
    if (!foto) nuevos.foto = 'Adjunta una foto como evidencia.'
    return nuevos
  }

  function enfocarPrimerError(e: Errores) {
    const orden: Array<keyof typeof refs> = ['actividad', 'foto']
    const primero = orden.find((c) => e[c])
    if (primero) refs[primero].current?.focus()
  }

  async function confirmar(ev: FormEvent) {
    ev.preventDefault()
    const nuevos = validar()
    setErrores(nuevos)
    if (Object.keys(nuevos).length > 0 || !foto || !actividad) {
      enfocarPrimerError(nuevos)
      return
    }
    setEnviando(true)
    try {
      if (actividad.ref.tipo === 'actividad') {
        const a = await api.subirEvidencia(actividad.ref.id, foto)
        onActividad(a)
        setResultado({ codigo: a.codigo, nombre: a.nombre, item: a.item, fecha: a.fecha, etiquetaFecha: 'Fecha', estado: a.estado, estadoTexto: a.estadoTexto, clave: actividad.clave })
      } else {
        const compromiso = compromisos.find((c) => c.id === actividad.ref.id)
        if (!compromiso) throw new ErrorSGR('no_encontrado', 'El compromiso ya no está disponible.')
        const c = await api.subirFotoCompromiso(compromiso, foto)
        onCompromiso(c)
        setResultado({ codigo: c.codigo, nombre: c.nombre, item: c.item, fecha: c.fechaLimite, etiquetaFecha: 'Fecha límite', estado: c.semaforo, estadoTexto: c.estadoTexto, clave: actividad.clave })
      }
    } catch (err) {
      const e = erroresDesdeSGR(err)
      setErrores(e)
      enfocarPrimerError(e)
    } finally {
      setEnviando(false)
    }
  }

  function otraEvidencia() {
    setResultado(null)
    setFoto(null)
    setErrores({})
    const restantes = pendientes.filter((d) => d.clave !== resultado?.clave)
    setActividadId(restantes[0]?.clave ?? '')
  }

  if (resultado) {
    return (
      <>
        <EncabezadoModulo titulo="Evidencia de actividad" subtitulo="Foto para la revisión del delegado/a" />
        <div className="contenido">
          <div className="card tarjeta text-center">
            <div className="card-body p-4">
              <div className="exito-icono mx-auto mb-3" aria-hidden="true">
                <IconoCheck size={30} />
              </div>
              <h2 ref={exitoRef} tabIndex={-1} className="h5 fw-bold text-navy">
                {api.modo === 'sgr' ? 'Evidencia enviada al SGR' : 'Registro simulado'}
              </h2>
              {api.modo === 'sgr' ? (
                <p className="small texto-suave">Quedó en revisión. Tu delegado/a la aprobará o rechazará en el SGR.</p>
              ) : (
                <div className="alert alert-warning text-start small mt-3" role="status">
                  <strong>Modo simulado:</strong> la foto no se envió a ningún servidor.
                </div>
              )}
              <dl className="resumen-registro text-start small mb-4">
                {resultado.codigo && (
                  <>
                    <dt>Código</dt>
                    <dd>{resultado.codigo}</dd>
                  </>
                )}
                <dt>Actividad</dt>
                <dd>{resultado.nombre}</dd>
                <dt>Ítem</dt>
                <dd>{resultado.item}</dd>
                <dt>{resultado.etiquetaFecha}</dt>
                <dd>{formatearFecha(resultado.fecha)}</dd>
                <dt>Estado</dt>
                <dd>
                  <Semaforo estado={resultado.estado} texto={resultado.estadoTexto} />
                </dd>
              </dl>
              <div className="d-grid gap-2">
                <button type="button" className="btn btn-primary btn-lg" onClick={() => onIr('estado')}>
                  Ver en Estado
                </button>
                <button type="button" className="btn btn-outline-primary btn-lg" onClick={otraEvidencia}>
                  Subir otra evidencia
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <EncabezadoModulo titulo="Evidencia de actividad" subtitulo="Foto para la revisión del delegado/a" />

      <div className="contenido">
        <form noValidate onSubmit={confirmar} className="d-grid gap-3">
          {errores.general && (
            <div className="alert alert-danger small mb-0" role="alert">
              {errores.general}
            </div>
          )}

          <div className="card tarjeta">
            <div className="card-body">
              {pendientes.length === 0 ? (
                <div className="text-center py-2">
                  <p className="fw-semibold text-navy mb-1">No tienes nada esperando foto</p>
                  <p className="small texto-suave mb-0">
                    Aquí aparecen tus actividades sin evidencia, las fotos rechazadas y los compromisos del Tubo que
                    esperan su foto.
                  </p>
                </div>
              ) : (
                <div>
                  <label htmlFor="actividad" className="etiqueta">
                    Actividad o compromiso
                  </label>
                  <select
                    ref={refs.actividad}
                    id="actividad"
                    className={`form-select form-select-lg ${errores.actividad ? 'is-invalid' : ''}`}
                    value={actividadId}
                    onChange={(e) => {
                      setActividadId(e.target.value)
                      limpiarError('actividad')
                    }}
                    aria-invalid={!!errores.actividad}
                    aria-describedby={errores.actividad ? 'actividad-error' : 'actividad-ayuda'}
                  >
                    <option value="">Selecciona una opción</option>
                    {[
                      { tipo: 'actividad', etiqueta: 'Actividades' },
                      { tipo: 'compromiso', etiqueta: 'Compromisos del Tubo' },
                    ].map((grupo) => {
                      const opciones = pendientes.filter((d) => d.ref.tipo === grupo.tipo)
                      if (opciones.length === 0) return null
                      return (
                        <optgroup key={grupo.tipo} label={grupo.etiqueta}>
                          {opciones.map((d) => (
                            <option key={d.clave} value={d.clave}>
                              {d.motivo ? '[Foto rechazada] ' : ''}
                              {d.nombre} — {formatearFecha(d.fecha)}
                            </option>
                          ))}
                        </optgroup>
                      )
                    })}
                  </select>
                  {errores.actividad ? (
                    <div id="actividad-error" className="invalid-feedback">
                      {errores.actividad}
                    </div>
                  ) : (
                    actividad && (
                      <div id="actividad-ayuda">
                        <p className="form-text mb-0">
                          {actividad.codigo && <>{actividad.codigo} · </>}
                          {actividad.item}
                          {actividad.ref.tipo === 'compromiso' && <> · vence {formatearFecha(actividad.fecha)}</>}
                        </p>
                        {actividad.motivo && (
                          <p className="motivo-rechazo small mt-2 mb-0">
                            <strong>Foto anterior rechazada:</strong> {actividad.motivo}
                          </p>
                        )}
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Foto de evidencia */}
          {pendientes.length > 0 && (
            <fieldset className="card tarjeta">
              <div className="card-body">
                <legend className="etiqueta float-none">Foto de evidencia</legend>
                <input
                  ref={inputCamara}
                  type="file"
                  accept={ACEPTA_CAMARA}
                  capture="environment"
                  className="d-none"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(e) => alSeleccionar(e.currentTarget)}
                />
                <input
                  ref={inputGaleria}
                  type="file"
                  accept={ACEPTA_FOTO}
                  className="d-none"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(e) => alSeleccionar(e.currentTarget)}
                />

                {foto ? (
                  <div className={`archivo ${errores.foto ? 'archivo--error' : ''}`}>
                    {vistaPrevia && (
                      <img src={vistaPrevia} alt={`Vista previa de ${foto.name}`} className="archivo__preview" />
                    )}
                    <div className="archivo__info">
                      <p className="archivo__nombre mb-0" title={foto.name}>
                        {foto.name}
                      </p>
                      <p className="small texto-suave mb-2">{formatearTamano(foto.size)}</p>
                      <div className="d-flex gap-2 flex-wrap">
                        <button
                          type="button"
                          className="btn btn-outline-primary btn-sm btn-tactil"
                          onClick={() => inputGaleria.current?.click()}
                        >
                          Reemplazar
                        </button>
                        <button type="button" className="btn btn-outline-danger btn-sm btn-tactil" onClick={quitarFoto}>
                          Quitar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={`zona-adjuntar ${errores.foto ? 'zona-adjuntar--error' : ''}`}>
                    <span className="zona-adjuntar__icono" aria-hidden="true">
                      <IconoCamara size={26} />
                    </span>
                    <span id="foto-ayuda" className="small texto-suave">
                      JPG, PNG o WEBP · máx. 5 MB
                    </span>
                    <div className="d-grid gap-2 w-100 mt-2">
                      <button
                        ref={refs.foto}
                        type="button"
                        className="btn btn-primary"
                        onClick={() => inputCamara.current?.click()}
                        aria-describedby={errores.foto ? 'foto-ayuda foto-error' : 'foto-ayuda'}
                      >
                        Tomar foto
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => inputGaleria.current?.click()}
                        aria-describedby="foto-ayuda"
                      >
                        Elegir de la galería
                      </button>
                    </div>
                  </div>
                )}
                {errores.foto && (
                  <div id="foto-error" className="texto-error small mt-2" role="alert">
                    {errores.foto}
                  </div>
                )}
              </div>
            </fieldset>
          )}

          {pendientes.length > 0 && (
            <div>
              <button
                type="submit"
                className={`btn btn-lg w-100 ${foto ? 'btn-primary' : 'btn-pendiente'}`}
                disabled={enviando}
              >
                {enviando ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    <span role="status">Enviando…</span>
                  </>
                ) : !foto ? (
                  'Adjunta una foto primero'
                ) : (
                  'Enviar evidencia para revisión'
                )}
              </button>
              <p className="small texto-suave text-center mt-2 mb-0">
                {api.modo === 'sgr'
                  ? 'La foto se envía al SGR y queda en revisión del delegado/a.'
                  : 'Modo simulado: la foto no se enviará a ningún servidor.'}
              </p>
            </div>
          )}
        </form>
      </div>
    </>
  )
}
