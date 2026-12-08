import { api, type Actividad, type Funcionario } from '../services'
import { esNativo } from '../nativo'
import { Avatar, contarPorEstado, IconoSalir, TituloPantalla, TituloSeccion, type FiltroEstado } from '../ui'

const VERSION = '0.3.0'

export default function PantallaPerfil({
  funcionario,
  actividades,
  onVerEstado,
  onCerrarSesion,
}: {
  funcionario: Funcionario
  actividades: Actividad[]
  onVerEstado: (f: FiltroEstado) => void
  onCerrarSesion: () => void
}) {
  const conteo = contarPorEstado(actividades)
  const datos: Array<[string, string]> = [
    ['Correo', funcionario.correo],
    ['Rol', funcionario.rol],
    ['Cargo', funcionario.cargo],
    ['Delegación', funcionario.delegacion],
  ]

  return (
    <>
      <header className="app-header perfil-cabecera">
        <p className="app-header__ante mb-3">SGR · Perfil</p>
        <div className="d-flex align-items-center gap-3">
          <Avatar iniciales={funcionario.iniciales} tamano="lg" enLinea />
          <div className="min-w-0">
            <TituloPantalla className="perfil-cabecera__nombre mb-1">{funcionario.nombre}</TituloPantalla>
            {funcionario.cargo && <p className="app-header__sub mb-1">{funcionario.cargo}</p>}
            <span className="etiqueta-chip etiqueta-chip--oro">{funcionario.rol || 'Funcionario'}</span>
          </div>
        </div>
      </header>

      <div className="contenido d-grid gap-4">
        <section aria-labelledby="datos-titulo">
          <TituloSeccion id="datos-titulo">Datos de la cuenta</TituloSeccion>
          <div className="card tarjeta">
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
          <p className="small texto-suave mt-2 mb-0">
            Estos datos los administra el SGR. Para cambiar tu contraseña o corregir un dato, usa la web del SGR.
          </p>
        </section>

        <section aria-labelledby="mi-actividad-titulo">
          <TituloSeccion id="mi-actividad-titulo">Mi actividad</TituloSeccion>
          <div className="card tarjeta">
            <ul className="list-unstyled mb-0">
              {(
                [
                  ['aprobada', 'Aprobadas'],
                  ['revision', 'En revisión'],
                  ['rechazada', 'Rechazadas'],
                ] as const
              ).map(([estado, etiqueta]) => (
                <li key={estado}>
                  <button type="button" className="fila-accion" onClick={() => onVerEstado(estado)}>
                    <span className={`semaforo__luz semaforo__luz--${estado}`} aria-hidden="true" />
                    <span className="flex-grow-1 text-start">{etiqueta}</span>
                    <strong>{conteo[estado]}</strong>
                    <span className="visually-hidden">. Ver en Estado</span>
                  </button>
                </li>
              ))}
              <li>
                <div className="fila-accion fila-accion--fija">
                  <span className="semaforo__luz semaforo__luz--sin_evidencia" aria-hidden="true" />
                  <span className="flex-grow-1 text-start">Sin evidencia</span>
                  <strong>{conteo.sin_evidencia}</strong>
                </div>
              </li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="app-titulo">
          <TituloSeccion id="app-titulo">Aplicación</TituloSeccion>
          <div className="card tarjeta">
            <dl className="lista-datos mb-0">
              <div className="lista-datos__fila">
                <dt>Conexión</dt>
                <dd>{api.modo === 'mock' ? 'Modo simulado (sin SGR)' : `SGR · ${api.destino}`}</dd>
              </div>
              <div className="lista-datos__fila">
                <dt>Plataforma</dt>
                <dd>{esNativo ? 'App Android' : 'Navegador web'}</dd>
              </div>
              <div className="lista-datos__fila">
                <dt>Versión</dt>
                <dd>{VERSION}</dd>
              </div>
            </dl>
          </div>
        </section>

        <button
          type="button"
          className="btn btn-outline-danger btn-lg w-100 d-inline-flex align-items-center justify-content-center gap-2"
          onClick={onCerrarSesion}
        >
          <IconoSalir />
          Cerrar sesión
        </button>
      </div>
    </>
  )
}
