import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './styles.css'
import { App } from './App.tsx'
import { StoreProvider } from './state/store.tsx'

createRoot(document.getElementById('root')!).render(<StoreProvider><App /></StoreProvider>)
