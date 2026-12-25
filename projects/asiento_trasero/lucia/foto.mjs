// SVG → PNG con el Chromium de la máquina:  node lucia/foto.mjs [carpeta] [ancho alto]
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright')
import fs from 'fs'; import path from 'path'
const d = process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'out', 'lucia'), W = +(process.argv[3] || 1536), H = +(process.argv[4] || 2048)
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } })
for (const f of fs.readdirSync(d).filter(f => f.endsWith('.svg'))) { await p.setContent('<body style="margin:0;background:transparent">' + fs.readFileSync(path.join(d, f), 'utf8')); await p.screenshot({ path: path.join(d, f.replace('.svg', '.png')), omitBackground: true }) }
await b.close()
