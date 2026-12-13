import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const INDEX_HTML = path.join(process.cwd(), 'static', 'index.html');

if (!fs.existsSync(INDEX_HTML)) {
  console.error(`postbuild error: missing ${INDEX_HTML}`);
  process.exit(1);
}

let html = fs.readFileSync(INDEX_HTML, 'utf8');

// 1. Strip crossorigin attribute from stylesheet/preload links so file:// never triggers CORS blocks.
html = html.replace(/<link\b([^>]*?)\s+crossorigin(?:="[^"]*")?([^>]*)>/gi, '<link$1$2>');

// 2. Extract the Vite-injected module script tag(s), convert to classic script (no type="module", no crossorigin),
//    and move them right before </body> so #root is guaranteed to exist when the IIFE bundle executes.
const extractedScripts = [];
html = html.replace(
  /<script\b([^>]*?)\bsrc="([^"]+)"([^>]*)><\/script>\s*/gi,
  (_match, before, src, after) => {
    const attrs = `${before} ${after}`
      .replace(/\btype="module"/gi, '')
      .replace(/\bcrossorigin(?:="[^"]*")?/gi, '')
      .replace(/\bdefer\b/gi, '')
      .trim();
    const attrPart = attrs ? ` ${attrs}` : '';
    extractedScripts.push(`<script src="${src}"${attrPart}></script>`);
    return '';
  },
);

if (extractedScripts.length === 0) {
  console.error('postbuild error: no <script src="..."> tag found in static/index.html');
  process.exit(1);
}

html = html.replace(
  /<\/body>/i,
  `    ${extractedScripts.join('\n    ')}\n  </body>`,
);

// 3. Sanity assertions for file:// compatibility
if (/type="module"/i.test(html)) {
  console.error('postbuild error: type="module" still present in static/index.html');
  process.exit(1);
}
if (/\bcrossorigin\b/i.test(html)) {
  console.error('postbuild error: crossorigin attribute still present in static/index.html');
  process.exit(1);
}
if (/(?:src|href)="\/(?!\/)/i.test(html)) {
  console.error('postbuild error: absolute root path found in static/index.html');
  process.exit(1);
}

fs.writeFileSync(INDEX_HTML, html, 'utf8');
console.log(`postbuild: patched ${INDEX_HTML} for file:// compatibility (${extractedScripts.length} classic script)`);
