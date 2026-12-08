import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { api, ErrorSGR, type Actividad, type Item } from '../services'
import {
  EncabezadoModulo,
  fechaLocal,
  formatearFecha,
  formatearTamano,
  hoyISO,
  IconoCamara,
  IconoCheck,
  problemaFoto,
  Semaforo,
  type Pantalla,
} from '../ui'

type Modo = 'existente' | 'nueva'
type Campo = 'actividad' | 'item' | 'fecha' | 'descripcion' | 'accion' | 'foto' | 'general'
type Errores = Partial<Record<Campo, string>>

const MAX_DESCRIPCION = 500
const ACEPTA_FOTO = 'image/jpeg,image/png,image/webp'

/** Primer día que el SGR acepta para cargar: lunes de esta semana (o el anterior si hoy es lunes). */
function fechaMinimaISO(): string {
  const hoy = fechaLocal(hoyISO())
  const dia = (hoy.getDay() + 6) % 7 // 0 = lunes
  const lunes = new Date(hoy)
  lunes.setDate(hoy.getDate() - dia - (dia === 0 ? 7 : 0))
  return `${lunes.getFullYear()}-${String(lunes.getMonth() + 1).padStart(2, '0')}-${String(lunes.getDate()).padStart(2, '0')}`
}

/** Traduce los errores por campo del SGR a los campos de esta pantalla. */
function erroresDesdeSGR(err: unknown, modo: Modo): Errores {
  if (!(err instanceof ErrorSGR)) return { general: 'No se pudo enviar la evidencia. Intenta nuevamente.' }
  const errores: Errores = {}
  const mapa: Record<string, Campo> = {
    foto: 'foto', fecha: 'fecha', item: 'item', descripcion: 'descripcion', accion: 'accion',
  }
  for (const [campo, mensajes] of Object.entries(err.campos)) {
    const destino = mapa[campo] ?? 'general'
    errores[destino] = [errores[destino], ...mensajes].filter(Boolean).join(' ')
  }
  if (Object.keys(errores).length === 0) {
    errores[err.codigo === 'no_encontrado' && modo === 'existente' ? 'actividad' : 'general'] = err.message
  }
  return errores
}

export default function PantallaEvidencia({
  actividades,
  items,
  actividadInicial,
  onRegistrada,
  onIr,
}: {
  actividades: Actividad[]
  items: Item[]
  actividadInicial?: string
  onRegistrada: (a: Actividad) => void
  onIr: (p: Pantalla) => void
}) {
  const hoy = hoyISO()
  const pendientes = actividades.filter((a) => a.puedeSubirEvidencia)
  const [modo, setModo] = useState<Modo>(actividadInicial || pendientes.length > 0 ? 'existente' : 'nueva')

  const [actividadId, setActividadId] = useState(
    actividadInicial && pendientes.some((a) => a.id === actividadInicial) ? actividadInicial : (pendientes[0]?.id ?? ''),
  )
  const [itemId, setItemId] = useState(items.length === 1 ? items[0].id : '')
  const [fecha, setFecha] = useState(hoy)
  const [descripcion, setDescripcion] = useState('')
  const [accion, setAccion] = useState('')
  const [foto, setFoto] = useState<File | null>(null)
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null)
  const [errores, setErrores] = useState<Errores>({})
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<Actividad | null>(null)

  const inputCamara = useRef<HTMLInputElement>(null)
  const inputGaleria = useRef<HTMLInputElement>(null)
  const refs = {
    actividad: useRef<HTMLSelectElement>(null),
    item: useRef<HTMLSelectElement>(null),
    fecha: useRef<HTMLInputElement>(null),
    descripcion: useRef<HTMLTextAreaElement>(null),
    foto: useRef<HTMLButtonElement>(null),
  }
  const exitoRef = useRef<HTMLHeadingElement>(null)
  const idDesc = useId()
  const idAccion = useId()

  const actividad = pendientes.find((a) => a.id === actividadId)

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
    if (modo === 'existente') {
      if (!actividadId) nuevos.actividad = 'Selecciona la actividad a la que corresponde la foto.'
    } else {
      if (!itemId) nuevos.item = 'Selecciona el ítem del indicador.'
      if (!fecha) nuevos.fecha = 'Indica la fecha en que realizaste la actividad.'
      else if (fecha > hoy) nuevos.fecha = 'La actividad realizada no admite fechas futuras.'
      else if (fecha < fechaMinimaISO()) nuevos.fecha = 'La semana de realización cerró el lunes siguiente inclusive.'
      if (!descripcion.trim()) nuevos.descripcion = 'Describe la actividad realizada.'
    }
    if (!foto) nuevos.foto = 'Adjunta una foto como evidencia.'
    return nuevos
  }

  function enfocarPrimerError(e: Errores) {
    const orden: Array<keyof typeof refs> = ['actividad', 'item', 'fecha', 'descripcion', 'foto']
    const primero = orden.find((c) => e[c])
    if (primero) refs[primero].current?.focus()
  }

  async function confirmar(ev: FormEvent) {
    ev.preventDefault()
    const nuevos = validar()
    setErrores(nuevos)
    if (Object.keys(nuevos).length > 0 || !foto) {
      enfocarPrimerError(nuevos)
      return
    }
    setEnviando(true)
    try {
      const registrada =
        modo === 'existente'
          ? await api.subirEvidencia(actividadId, foto)
          : await api.registrarActividad({ itemId, fecha, descripcion: descripcion.trim(), accion: accion.trim(), foto })
      onRegistrada(registrada)
      setResultado(registrada)
    } catch (err) {
      const e = erroresDesdeSGR(err, modo)
      setErrores(e)
      enfocarPrimerError(e)
    } finally {
      setEnviando(false)
    }
  }

  function otraEvidencia() {
    setResultado(null)
    setFoto(null)
    setDescripcion('')
    setAccion('')
    setFecha(hoy)
    setErrores({})
    const restantes = pendientes.filter((a) => a.id !== resultado?.id)
    setActividadId(restantes[0]?.id ?? '')
    setModo(restantes.length > 0 ? 'existente' : 'nueva')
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
                <dt>Fecha</dt>
                <dd>{formatearFecha(resultado.fecha)}</dd>
                <dt>Estado</dt>
                <dd>
                  <Semaforo estado={resultado.estado} />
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
        <div className="segmentos mb-3" role="group" aria-label="Tipo de carga">
          <button
            type="button"
            className={`segmento ${modo === 'existente' ? 'segmento--activo' : ''}`}
            aria-pressed={modo === 'existente'}
            onClick={() => {
              setModo('existente')
              setErrores({})
            }}
          >
            Actividad registrada
            <span className="segmento__total">{pendientes.length}</span>
          </button>
          <button
            type="button"
            className={`segmento ${modo === 'nueva' ? 'segmento--activo' : ''}`}
            aria-pressed={modo === 'nueva'}
            onClick={() => {
              setModo('nueva')
              setErrores({})
            }}
          >
            Nueva actividad
          </button>
        </div>

        <form noValidate onSubmit={confirmar} className="d-grid gap-3">
          {errores.general && (
            <div className="alert alert-danger small mb-0" role="alert">
              {errores.general}
            </div>
          )}

          <div className="card tarjeta">
            <div className="card-body">
              {modo === 'existente' ? (
                pendientes.length === 0 ? (
                  <div className="text-center py-2">
                    <p className="fw-semibold text-navy mb-1">No tienes actividades esperando foto</p>
                    <p className="small texto-suave mb-3">Puedes registrar una actividad realizada con su foto.</p>
                    <button type="button" className="btn btn-outline-primary" onClick={() => setModo('nueva')}>
                      Registrar nueva actividad
                    </button>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="actividad" className="etiqueta">
                      Actividad sin evidencia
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
                      <option value="">Selecciona una actividad</option>
                      {pendientes.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.nombre} — {formatearFecha(a.fecha)}
                        </option>
                      ))}
                    </select>
                    {errores.actividad ? (
                      <div id="actividad-error" className="invalid-feedback">
                        {errores.actividad}
                      </div>
                    ) : (
                      actividad && (
                        <p id="actividad-ayuda" className="form-text mb-0">
                          {actividad.codigo && <>{actividad.codigo} · </>}
                          {actividad.item}
                        </p>
                      )
                    )}
                  </div>
                )
              ) : (
                <>
                  <div className="mb-3">
                    <label htmlFor="item" className="etiqueta">
                      Ítem del indicador
                    </label>
                    <select
                      ref={refs.item}
                      id="item"
                      className={`form-select form-select-lg ${errores.item ? 'is-invalid' : ''}`}
                      value={itemId}
                      onChange={(e) => {
                        setItemId(e.target.value)
                        limpiarError('item')
                      }}
                      aria-invalid={!!errores.item}
                      aria-describedby={errores.item ? 'item-error' : undefined}
                    >
                      <option value="">{items.length ? 'Selecciona un ítem' : 'No tienes ítems activos'}</option>
                      {items.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.nombre}
                        </option>
                      ))}
                    </select>
                    {errores.item && (
                      <div id="item-error" className="invalid-feedback">
                        {errores.item}
                      </div>
                    )}
                  </div>

                  <div className="mb-3">
                    <label htmlFor="fecha" className="etiqueta">
                      Fecha de realización
                    </label>
                    <input
                      ref={refs.fecha}
                      id="fecha"
                      type="date"
                      min={fechaMinimaISO()}
                      max={hoy}
                      className={`form-control form-control-lg ${errores.fecha ? 'is-invalid' : ''}`}
                      value={fecha}
                      onChange={(e) => {
                        setFecha(e.target.value)
                        limpiarError('fecha')
                      }}
                      aria-invalid={!!errores.fecha}
                      aria-describedby={errores.fecha ? 'fecha-error' : 'fecha-ayuda'}
                    />
                    {errores.fecha ? (
                      <div id="fecha-error" className="invalid-feedback">
                        {errores.fecha}
                      </div>
                    ) : (
                      <p id="fecha-ayuda" className="form-text mb-0">
                        Semana de lunes a domingo: puedes cargarla hasta el lunes siguiente.
                      </p>
                    )}
                  </div>

                  <div className="mb-3">
                    <label htmlFor={idDesc} className="etiqueta">
                      Descripción
                    </label>
                    <textarea
                      ref={refs.descripcion}
                      id={idDesc}
                      className={`form-control ${errores.descripcion ? 'is-invalid' : ''}`}
                      rows={3}
                      maxLength={MAX_DESCRIPCION}
                      placeholder="¿Qué actividad realizaste?"
                      value={descripcion}
                      onChange={(e) => {
                        setDescripcion(e.target.value)
                        limpiarError('descripcion')
                      }}
                      aria-invalid={!!errores.descripcion}
                      aria-describedby={errores.descripcion ? `${idDesc}-error` : undefined}
                    />
                    {errores.descripcion && (
                      <div id={`${idDesc}-error`} className="invalid-feedback">
                        {errores.descripcion}
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor={idAccion} className="etiqueta">
                      Acción realizada <span className="etiqueta__opcional">(opcional)</span>
                    </label>
                    <textarea
                      id={idAccion}
                      className={`form-control ${errores.accion ? 'is-invalid' : ''}`}
                      rows={2}
                      placeholder="Ej.: derivación, levantamiento, reunión"
                      value={accion}
                      onChange={(e) => {
                        setAccion(e.target.value)
                        limpiarError('accion')
                      }}
                      aria-invalid={!!errores.accion}
                      aria-describedby={errores.accion ? `${idAccion}-error` : undefined}
                    />
                    {errores.accion && (
                      <div id={`${idAccion}-error`} className="invalid-feedback">
                        {errores.accion}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Foto de evidencia */}
          {(modo === 'nueva' || pendientes.length > 0) && (
            <fieldset className="card tarjeta">
              <div className="card-body">
                <legend className="etiqueta float-none">Foto de evidencia</legend>
                <input
                  ref={inputCamara}
                  type="file"
                  accept={ACEPTA_FOTO}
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

          {(modo === 'nueva' || pendientes.length > 0) && (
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
                ) : modo === 'existente' ? (
                  'Enviar evidencia para revisión'
                ) : (
                  'Registrar actividad y enviar foto'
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
