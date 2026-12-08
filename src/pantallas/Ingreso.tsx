import { useRef, useState, type FormEvent } from 'react'
import { api, ErrorSGR, USUARIOS_PRUEBA, type Funcionario } from '../services'
import { IconoOjo, Marca, TituloPantalla } from '../ui'

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function PantallaIngreso({ onIngreso }: { onIngreso: (f: Funcionario) => void }) {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [mostrarClave, setMostrarClave] = useState(false)
  const [errores, setErrores] = useState<{ correo?: string; clave?: string }>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const correoRef = useRef<HTMLInputElement>(null)
  const claveRef = useRef<HTMLInputElement>(null)
  const usuarioPrueba = USUARIOS_PRUEBA[0]
  const esSimulado = api.modo === 'mock'

  function validar() {
    const nuevos: typeof errores = {}
    if (!correo.trim()) nuevos.correo = 'Ingresa tu correo institucional.'
    else if (!REGEX_CORREO.test(correo.trim()))
      nuevos.correo = 'Revisa el formato del correo (ej.: nombre@institucion.cl).'
    if (!clave) nuevos.clave = 'Ingresa tu contraseña.'
    setErrores(nuevos)
    if (nuevos.correo) correoRef.current?.focus()
    else if (nuevos.clave) claveRef.current?.focus()
    return Object.keys(nuevos).length === 0
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErrorGeneral(null)
    if (!validar()) return
    setCargando(true)
    try {
      onIngreso(await api.iniciarSesion(correo.trim(), clave))
    } catch (err) {
      if (err instanceof ErrorSGR && err.codigo === 'credenciales') {
        setErrores({ clave: err.message })
        claveRef.current?.focus()
      } else {
        setErrorGeneral(err instanceof Error ? err.message : 'Ocurrió un error inesperado.')
      }
    } finally {
      setCargando(false)
    }
  }

  function usarDatosPrueba() {
    setCorreo(usuarioPrueba.correo)
    setClave(usuarioPrueba.clave)
    setErrores({})
    setErrorGeneral(null)
  }

  return (
    <main className="ingreso">
      <div className="ingreso__cabecera">
        <Marca grande />
        <p className="ingreso__ante mt-3 mb-1">SGR · Funcionario</p>
        <TituloPantalla className="ingreso__titulo mb-1">Sistema de Gestión de Resultados</TituloPantalla>
        <p className="ingreso__sub mb-0">Actividades y evidencias en terreno</p>
      </div>

      <div className="px-3 ingreso__cuerpo">
        <div className="card tarjeta">
          <div className="card-body p-4">
            <h2 className="h5 fw-bold text-navy mb-1">Iniciar sesión</h2>
            <p className="texto-suave small mb-4">
              Usa tu cuenta del SGR. La app es para el rol Funcionario.
            </p>

            {errorGeneral && (
              <div className="alert alert-danger py-2 small" role="alert">
                {errorGeneral}
              </div>
            )}

            <form noValidate onSubmit={enviar}>
              <div className="mb-3">
                <label htmlFor="correo" className="etiqueta">
                  Correo institucional
                </label>
                <input
                  ref={correoRef}
                  id="correo"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  className={`form-control form-control-lg ${errores.correo ? 'is-invalid' : ''}`}
                  placeholder="nombre@institucion.cl"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  aria-invalid={!!errores.correo}
                  aria-describedby={errores.correo ? 'correo-error' : undefined}
                />
                {errores.correo && (
                  <div id="correo-error" className="invalid-feedback">
                    {errores.correo}
                  </div>
                )}
              </div>

              <div className="mb-4">
                <label htmlFor="clave" className="etiqueta">
                  Contraseña
                </label>
                <div className={`input-group input-group-lg ${errores.clave ? 'has-validation' : ''}`}>
                  <input
                    ref={claveRef}
                    id="clave"
                    type={mostrarClave ? 'text' : 'password'}
                    autoComplete="current-password"
                    className={`form-control ${errores.clave ? 'is-invalid' : ''}`}
                    value={clave}
                    onChange={(e) => setClave(e.target.value)}
                    aria-invalid={!!errores.clave}
                    aria-describedby={errores.clave ? 'clave-error' : undefined}
                  />
                  <button
                    type="button"
                    className="btn btn-ojo"
                    onClick={() => setMostrarClave((v) => !v)}
                    aria-pressed={mostrarClave}
                    aria-controls="clave"
                    aria-label={mostrarClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    <IconoOjo tachado={mostrarClave} />
                  </button>
                  {errores.clave && (
                    <div id="clave-error" className="invalid-feedback">
                      {errores.clave}
                    </div>
                  )}
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-lg w-100" disabled={cargando}>
                {cargando ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    <span role="status">Verificando…</span>
                  </>
                ) : (
                  'Ingresar'
                )}
              </button>
            </form>
          </div>
        </div>

        {esSimulado && (
          <section className="datos-prueba mt-3" aria-labelledby="datos-prueba-titulo">
            <h2 id="datos-prueba-titulo" className="h6 fw-bold mb-1">
              Acceso de prueba (simulado)
            </h2>
            <p className="small mb-2">
              Esta versión funciona sin el SGR (modo simulado). Usa estos datos ficticios:
            </p>
            <dl className="small mb-2 datos-prueba__lista">
              <dt>Correo</dt>
              <dd>{usuarioPrueba.correo}</dd>
              <dt>Contraseña</dt>
              <dd>{usuarioPrueba.clave}</dd>
            </dl>
            <button type="button" className="btn btn-outline-primary w-100" onClick={usarDatosPrueba}>
              Usar datos de prueba
            </button>
          </section>
        )}

        <p className="text-center small texto-suave mt-4 mb-0 pb-4">
          ¿No tienes acceso o olvidaste tu contraseña? Usa la web del SGR o pide ayuda a la administración.
        </p>
      </div>
    </main>
  )
}
