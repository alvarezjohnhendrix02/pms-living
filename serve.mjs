// Test kit server for this folder: shows the pages at http://localhost:4190 and lets prepare.html save a finished test
// into tests/<name>/ (PUT /save/<name>/<file>, from this computer only). GitHub Pages serves the same files online.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT) || 4190
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.mind': 'application/octet-stream', '.md': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml' }
const NAME = /^[A-Za-z0-9][A-Za-z0-9-]{0,39}$/
const FILE = /^(ar\.json|target(-design)?\.mind|strip(-4x6)?\.jpg|strip-clip\.mp4|clip-\d{1,2}\.mp4)$/
const local = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (req.method === 'PUT' && url.pathname.startsWith('/save/')) {
    const [, , name, file] = url.pathname.split('/')
    if (!local(req) || !NAME.test(name ?? '') || !FILE.test(file ?? '')) return res.writeHead(403).end('not allowed')
    const dir = path.join(root, 'tests', name)
    fs.mkdirSync(dir, { recursive: true })
    const out = fs.createWriteStream(path.join(dir, file))
    req.pipe(out)
    out.on('finish', () => res.writeHead(200).end('saved'))
    out.on('error', (e) => res.writeHead(500).end(e.message))
    return
  }
  let p = decodeURIComponent(url.pathname)
  if (p.endsWith('/')) p += 'index.html'
  const file = path.join(root, p)
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end('not found')
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' })
  fs.createReadStream(file).pipe(res)
}).listen(PORT, '127.0.0.1', () => console.log(`Living Photostrips test kit: http://localhost:${PORT}/prepare.html`))
