import React from 'react'
import ReactDOM from 'react-dom/client'
// Fuentes de la web del SGR (Inter para el texto, Fraunces para títulos),
// empaquetadas con la app: funcionan sin conexión en Android.
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/fraunces/600.css'
import '@fontsource/fraunces/700.css'
import 'bootstrap/dist/css/bootstrap.min.css'
import './index.css'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
