import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

/**
 * MSW is used in development and in static demo builds
 * (VITE_ENABLE_MOCKS=true, e.g. GitHub Pages) where there is no real API.
 */
const mocksEnabled =
  import.meta.env.MODE === 'development' ||
  import.meta.env.VITE_ENABLE_MOCKS === 'true'

async function enableMocking() {
  if (!mocksEnabled) return
  const { worker } = await import('./test/mocks/browser')
  return worker.start({
    serviceWorker: {
      url: `${import.meta.env.BASE_URL}mockServiceWorker.js`,
      options: { scope: import.meta.env.BASE_URL },
    },
    onUnhandledRequest: 'bypass',
  })
}

enableMocking().then(() => {
  ReactDOM
    .createRoot(document.getElementById('root')!)
    .render(<React.StrictMode><App /></React.StrictMode>)
})
