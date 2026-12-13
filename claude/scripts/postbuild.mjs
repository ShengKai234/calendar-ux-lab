// Makes static/index.html work from file://. Vite always writes type="module" and crossorigin, and
// browsers block both there. The script is a classic one, so it needs `defer` to wait for #root.
import { readFileSync, writeFileSync } from 'node:fs'

const file = new URL('../static/index.html', import.meta.url)
const html = readFileSync(file, 'utf8')
  .replace(/<script type="module" crossorigin /g, '<script defer ')
  .replace(/(<link rel="stylesheet") crossorigin /g, '$1 ')

// Stop the build if a Vite update changes the tags, instead of shipping a blank page.
const scripts = html.match(/<script[^>]*>/g) ?? []
if (scripts.length !== 1 || !/^<script defer src="\.\/assets\/[^"]+\.js">$/.test(scripts[0])) throw new Error(`Unexpected script tags: ${scripts.join(' ')}`)
if (/type="module"|crossorigin|modulepreload|(?:src|href)="(?:\/|https?:)/.test(html)) throw new Error(`static/index.html would not work from file://\n${html}`)

writeFileSync(file, html)
console.log('static/index.html is ready to open from disk')
