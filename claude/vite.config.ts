import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// The brief allows no websocket at all. Even with HMR off, Vite's dev client still tries to open one,
// so in dev it is replaced by the few exports that CSS modules need. Reload the page to see code changes.
const silentClient: Plugin = {
  name: 'silent-vite-client',
  apply: 'serve',
  enforce: 'pre',
  transform(_code, id) {
    if (!/\/vite\/dist\/client\/client\.mjs$/.test(id.split('?')[0])) return
    return {
      map: null,
      code: `
        const styles = new Map()
        export function updateStyle(id, css) {
          let el = styles.get(id)
          if (!el) { el = document.createElement('style'); document.head.append(el); styles.set(id, el) }
          el.textContent = css
        }
        export function removeStyle(id) { styles.get(id)?.remove(); styles.delete(id) }
        export const injectQuery = (url) => url
        const noop = () => {}
        export const createHotContext = () => ({ data: {}, accept: noop, acceptExports: noop, dispose: noop, prune: noop, invalidate: noop, on: noop, off: noop, send: noop })
      `,
    }
  },
}

export default defineConfig({
  plugins: [silentClient, react()],
  // Keep Vite's cache inside this folder.
  cacheDir: '.tmp/vite',
  // Relative paths, so static/index.html can be opened straight from disk.
  base: './',
  build: {
    outDir: 'static',
    emptyOutDir: true,
    // Browsers block module scripts on file://, so build one classic script. scripts/postbuild.mjs fixes its tag.
    modulePreload: false,
    // Keep CSS in its own file with relative font URLs. Otherwise the script injects it with absolute
    // URLs, and the fonts break in a folder named like "static (1)".
    cssCodeSplit: false,
    rolldownOptions: { output: { format: 'iife', codeSplitting: false } },
  },
  server: { port: 5174, strictPort: true, hmr: false, ws: false },
  preview: { port: 5174, strictPort: true },
})
