import React from 'react'
import { createRoot } from 'react-dom/client'
import { MlsUsDemo } from './MlsUsDemo.jsx'
import './styles/demo.css'
import './styles/matrix.css'
import './styles/cma.css'

createRoot(document.getElementById('mls-us-root')).render(
  <React.StrictMode>
    <MlsUsDemo guided={false} />
  </React.StrictMode>,
)
