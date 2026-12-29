import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const allowedFiles = {
  '/test-guide/session': ['session.html', 'text/html; charset=utf-8'],
  '/checks.json': ['checks.json', 'application/json'],
}
const port = Number(process.env.BUSINESS_GUIDE_PORT || 3071)
const catalog = process.argv[2]
createServer(async (req, res) => {
  const route = new URL(req.url, 'http://localhost').pathname
  const file = Object.hasOwn(allowedFiles, route) && allowedFiles[route]
  if (req.method !== 'GET' || !file) {
    res.writeHead(404).end()
    return
  }
  try {
    const source = route === '/checks.json' && catalog ? catalog : new URL(file[0], import.meta.url)
    const body = await readFile(source)
    res.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-store' }).end(body)
  } catch {
    res.writeHead(500).end('Could not read guide resource')
  }
}).listen(port, '127.0.0.1', () => console.log('Guide at http://127.0.0.1:' + port + '/test-guide/session'))
