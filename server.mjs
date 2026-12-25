import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST_DIR = path.resolve(__dirname, 'dist')
const PORT = Number(process.env.PORT) || 8080
const HOST = process.env.HOST || '0.0.0.0'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
}

function getRuntimeConfigScript() {
  const apiBaseUrl = (process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || '').trim()
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim()
  const supabasePublishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim()

  const payload = {}
  if (apiBaseUrl) payload.apiBaseUrl = apiBaseUrl
  if (supabaseUrl) payload.supabaseUrl = supabaseUrl
  if (supabasePublishableKey) payload.supabasePublishableKey = supabasePublishableKey

  return `window.__APP_CONFIG__ = ${JSON.stringify(payload)};\n`
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
}

async function resolveStaticFile(pathname) {
  let decodedPath
  try {
    decodedPath = decodeURIComponent(pathname)
  } catch {
    return null
  }

  const relativePath = decodedPath.replace(/^\/+/, '') || 'index.html'
  const candidate = path.resolve(DIST_DIR, relativePath)

  // Prevent directory traversal outside dist/
  if (candidate !== DIST_DIR && !candidate.startsWith(`${DIST_DIR}${path.sep}`)) {
    return null
  }

  try {
    const info = await stat(candidate)
    if (info.isFile()) {
      return { filePath: candidate, size: info.size }
    }
  } catch {
    // Fall through to SPA fallback check
  }

  return null
}

const server = http.createServer(async (req, res) => {
  setSecurityHeaders(res)

  const method = req.method || 'GET'
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ error: 'Method Not Allowed' }))
    return
  }

  const requestUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  const pathname = requestUrl.pathname

  // Portable health check for Cloud Run, AWS ALB / App Runner / ECS, Fly.io, etc.
  if (pathname === '/healthz') {
    const body = JSON.stringify({
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      apiBaseUrlConfigured: Boolean((process.env.API_BASE_URL || process.env.VITE_API_BASE_URL || '').trim()),
    })
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    if (method === 'HEAD') {
      res.end()
    } else {
      res.end(body)
    }
    return
  }

  // Runtime config endpoint so API_BASE_URL can be switched without rebuilding dist/
  if (pathname === '/config.js') {
    const script = getRuntimeConfigScript()
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    if (method === 'HEAD') {
      res.end()
    } else {
      res.end(script)
    }
    return
  }

  let match = await resolveStaticFile(pathname)

  // SPA fallback for client routes (avoid masking missing /assets/* files)
  if (!match && !pathname.startsWith('/assets/')) {
    match = await resolveStaticFile('/index.html')
  }

  if (!match) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Not Found')
    return
  }

  const ext = path.extname(match.filePath).toLowerCase()
  const contentType = MIME_TYPES[ext] || 'application/octet-stream'
  const isImmutableAsset = pathname.startsWith('/assets/')

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': match.size,
    'Cache-Control': isImmutableAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  })

  if (method === 'HEAD') {
    res.end()
    return
  }

  const stream = createReadStream(match.filePath)
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    }
    res.end('Internal Server Error')
  })
  stream.pipe(res)
})

server.listen(PORT, HOST, () => {
  console.log(`Game Theory Calculator listening on http://${HOST}:${PORT}`)
})
