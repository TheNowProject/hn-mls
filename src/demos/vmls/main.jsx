import React from 'react'
import { createRoot } from 'react-dom/client'
import '../../styles/tokens.css'
import '../../styles/app.css'
import '../shared/tutorial.css'
import './styles.css'
import { VmlsTutorialDemo } from './VmlsTutorialDemo.jsx'

createRoot(document.getElementById('vmls-demo-root')).render(
  <React.StrictMode>
    <VmlsTutorialDemo />
  </React.StrictMode>,
)
