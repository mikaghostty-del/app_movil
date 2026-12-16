import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { api, ErrorSGR, type Actividad, type Compromiso, type Directivo, type Funcionario, type Referencia } from './services'
import { configurarBarras, escucharBotonAtras } from './nativo'
import { IconoCalendario, IconoCamara, IconoInicio, IconoUsuario, type FiltroEstado, type Pantalla } from './ui'
import PantallaIngreso from './pantallas/Ingreso'
import PantallaInicio from './pantallas/Inicio'
import PantallaEvidencia from './pantallas/Evidencia'
import PantallaEstado, { type Lista } from './pantallas/Estado'
import PantallaDetalle from './pantallas/Detalle'
import PantallaPerfil from './pantallas/Perfil'

// ─── Barra inferior ──────────────────────────────────────────────────────────

function BarraInferior({ activa, onIr }: { activa: Pantalla; onIr: (p: Pantalla) => void }) {
  const items: Array<{ id: Pantalla; etiqueta: string; icono: (activo: boolean) => ReactNode }> = [
    { id: 'inicio', etiqueta: 'Inicio', icono: (a) => <IconoInicio activo={a} /> },
    { id: 'evidencia', etiqueta: 'Evidencia', icono: () => <IconoCamara /> },
    { id: 'estado', etiqueta: 'Estado', icono: () => <IconoCalendario /> },
    { id: 'perfil', etiqueta: 'Perfil', icono: () => <IconoUsuario /> },
  ]
  return (
    <nav className="barra-inferior" aria-label="Navegación principal">
      <ul className="barra-inferior__lista">
        {items.map((it) => {
          const activo = it.id === activa
          return (
            <li key={it.id}>
              <button
                type="button"
                className={`barra-inferior__item ${activo ? 'is-activo' : ''}`}
                aria-current={activo ? 'page' : undefined}
                onClick={() => onIr(it.id)}
              >
                {it.icono(activo)}
                <span>{it.etiqueta}</span>
                <span className="barra-inferior__punto" aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

// ─── Raíz ────────────────────────────────────────────────────────────────────

export default function App() {
  const [funcionario, setFuncionario] = useState<Funcionario | null>(null)
  const [pantalla, setPantalla] = useState<Pantalla>('inicio')
  const [filtro, setFiltro] = useState<FiltroEstado>('todas')
  const [actividades, setActividades] = useState<Actividad[]>([])
  const [compromisos, setCompromisos] = useState<Compromiso[]>([])
  const [lista, setLista] = useState<Lista>('actividades')
  const [detalle, setDetalle] = useState<Referencia | null>(null)
  // Pantalla a la que vuelve «Volver» desde el detalle.
  const [origenDetalle, setOrigenDetalle] = useState<Pantalla>('estado')
  const [directivos, setDirectivos] = useState<Directivo[]>([])
  const [cargando, setCargando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [destinoFoto, setDestinoFoto] = useState<Referencia | undefined>()
  // Cambia en cada navegación para remontar la pantalla y enfocar su título.
  const [visita, setVisita] = useState(0)

  useEffect(configurarBarras, [])

  // Si el SGR invalida el token (expiró, se desactivó la cuenta…), volver a Ingreso.
  useEffect(() => {
    api.alExpirarSesion(() => {
      setFuncionario(null)
      setActividades([])
      setCompromisos([])
      setPantalla('inicio')
      setAviso('Tu sesión del SGR expiró. Vuelve a ingresar.')
    })
  }, [])

  const informarError = useCallback((err: unknown) => {
    if (err instanceof ErrorSGR && err.codigo === 'sesion_invalida') return
    setAviso(err instanceof Error ? err.message : 'No se pudieron cargar los datos.')
  }, [])

  const recargarActividades = useCallback(() => {
    Promise.all([api.listarActividades(), api.listarCompromisos()])
      .then(([acts, comps]) => {
        setActividades(acts)
        setCompromisos(comps)
      })
      .catch(informarError)
  }, [informarError])

  // Carga inicial al ingresar.
  useEffect(() => {
    if (!funcionario) return
    let vigente = true
    setCargando(true)
    Promise.all([api.listarActividades(), api.listarCompromisos(), api.listarDirectivos()])
      .then(([acts, comps, dirs]) => {
        if (!vigente) return
        setActividades(acts)
        setCompromisos(comps)
        setDirectivos(dirs)
      })
      .catch((err) => vigente && informarError(err))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [funcionario, informarError])

  // El aviso se oculta solo después de unos segundos.
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 5000)
    return () => clearTimeout(t)
  }, [aviso])

  const ir = useCallback(
    (p: Pantalla, f?: FiltroEstado) => {
      if (f) setFiltro(f)
      else if (p === 'estado') setFiltro('todas')
      if (p !== 'evidencia') setDestinoFoto(undefined)
      // El delegado puede haber revisado evidencias: refrescar al volver a las listas.
      if (api.modo === 'sgr' && (p === 'estado' || p === 'inicio')) recargarActividades()
      setPantalla(p)
      setVisita((v) => v + 1)
      window.scrollTo({ top: 0 })
    },
    [recargarActividades],
  )

  function subirFotoDe(ref: Referencia) {
    setDestinoFoto(ref)
    setPantalla('evidencia')
    setVisita((v) => v + 1)
    window.scrollTo({ top: 0 })
  }

  function abrirDetalle(ref: Referencia) {
    setOrigenDetalle(pantalla === 'detalle' ? origenDetalle : pantalla)
    setDetalle(ref)
    setPantalla('detalle')
    setVisita((v) => v + 1)
    window.scrollTo({ top: 0 })
  }

  function verCompromisos() {
    setLista('compromisos')
    ir('estado', 'todas')
  }

  // Botón «Atrás» de Android: vuelve a Inicio; desde Inicio o Ingreso, cierra la app.
  const estadoAtras = useRef({ conSesion: false, pantalla: 'inicio' as Pantalla, origen: 'estado' as Pantalla })
  estadoAtras.current = { conSesion: !!funcionario, pantalla, origen: origenDetalle }
  useEffect(
    () =>
      escucharBotonAtras(() => {
        const { conSesion, pantalla: actual, origen } = estadoAtras.current
        if (conSesion && actual === 'detalle') {
          ir(origen)
          return true
        }
        if (conSesion && actual !== 'inicio') {
          ir('inicio')
          return true
        }
        return false
      }),
    [ir],
  )

  async function cerrarSesion() {
    await api.cerrarSesion().catch(() => undefined)
    setFuncionario(null)
    setActividades([])
    setCompromisos([])
    setDirectivos([])
    setDetalle(null)
    setLista('actividades')
    setPantalla('inicio')
    setFiltro('todas')
  }

  function alActualizarActividad(a: Actividad) {
    setActividades((prev) => (prev.some((x) => x.id === a.id) ? prev.map((x) => (x.id === a.id ? a : x)) : [a, ...prev]))
  }

  function alActualizarCompromiso(c: Compromiso) {
    setCompromisos((prev) => prev.map((x) => (x.id === c.id ? c : x)))
  }

  const avisoVisible = aviso && (
    <div className={`aviso ${funcionario ? '' : 'aviso--sin-barra'}`} role="status">
      <span>{aviso}</span>
      <button type="button" className="aviso__cerrar" onClick={() => setAviso(null)} aria-label="Cerrar aviso">
        ×
      </button>
    </div>
  )

  if (!funcionario) {
    return (
      <div className="app-shell">
        <PantallaIngreso
          onIngreso={(f) => {
            setAviso(null)
            setFuncionario(f)
            ir('inicio')
          }}
        />
        {avisoVisible}
      </div>
    )
  }

  return (
    <div className="app-shell app-shell--con-barra">
      <div key={`${pantalla}-${visita}`}>
        {pantalla === 'inicio' && (
          <PantallaInicio
            funcionario={funcionario}
            actividades={actividades}
            compromisos={compromisos}
            directivos={directivos}
            cargando={cargando}
            onIr={ir}
            onVerEstado={(f) => {
              setLista('actividades')
              ir('estado', f)
            }}
            onVerCompromisos={verCompromisos}
            onSubirEvidencia={subirFotoDe}
            onAbrir={abrirDetalle}
            onAviso={setAviso}
          />
        )}
        {pantalla === 'evidencia' && (
          <PantallaEvidencia
            actividades={actividades}
            compromisos={compromisos}
            inicial={destinoFoto}
            onActividad={alActualizarActividad}
            onCompromiso={alActualizarCompromiso}
            onIr={ir}
          />
        )}
        {pantalla === 'estado' && (
          <PantallaEstado
            actividades={actividades}
            compromisos={compromisos}
            cargando={cargando}
            lista={lista}
            filtro={filtro}
            onLista={(l) => {
              setLista(l)
              setFiltro('todas')
            }}
            onFiltro={setFiltro}
            onAbrir={abrirDetalle}
          />
        )}
        {pantalla === 'detalle' && detalle && (
          <PantallaDetalle
            referencia={detalle}
            actividades={actividades}
            compromisos={compromisos}
            onVolver={() => ir(origenDetalle)}
            onSubirFoto={subirFotoDe}
          />
        )}
        {pantalla === 'perfil' && (
          <PantallaPerfil
            funcionario={funcionario}
            actividades={actividades}
            onVerEstado={(f) => {
              setLista('actividades')
              ir('estado', f)
            }}
            onCerrarSesion={cerrarSesion}
          />
        )}
      </div>
      {avisoVisible}
      <BarraInferior activa={pantalla === 'detalle' ? origenDetalle : pantalla} onIr={ir} />
    </div>
  )
}
