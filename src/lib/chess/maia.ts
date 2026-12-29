import { spawn } from 'node:child_process'
import { dirname, isAbsolute } from 'node:path'
import type { Chess } from 'chess.js'

export function maiaPaths() {
  const binary = process.env.MAIA_ENGINE_BINARY
  const weights = process.env.MAIA_NETWORK_FILE
  return binary && weights && isAbsolute(binary) && isAbsolute(weights) ? { binary, weights } : null
}

let running = 0

export async function maiaMove(game: Chess, signal?: AbortSignal): Promise<string> {
  const paths = maiaPaths()
  if (!paths || signal?.aborted || running >= 2) throw new Error('Maia is unavailable.')
  running++
  try {
    const history = game.history({ verbose: true }).map((move) => move.lan)
    return await new Promise<string>((resolve, reject) => {
      const engine = spawn(paths.binary, [`--weights=${paths.weights}`, '--threads=1'], {
        cwd: dirname(paths.binary), windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
      })
      let output = ''
      let settled = false
      function stop(result?: string) {
        if (settled) return
        settled = true
        clearTimeout(timer)
        signal?.removeEventListener('abort', abort)
        engine.kill()
        if (result) resolve(result)
        else reject(new Error('Maia did not return a legal move.'))
      }
      const abort = () => stop()
      const timer = setTimeout(abort, 12_000)
      signal?.addEventListener('abort', abort, { once: true })
      engine.on('error', abort)
      engine.on('exit', abort)
      engine.stdin.on('error', abort)
      engine.stdout.setEncoding('utf8').on('data', (chunk: string) => {
        output += chunk
        if (output.length > 64 * 1024) return abort()
        let newline: number
        while ((newline = output.indexOf('\n')) !== -1) {
          const line = output.slice(0, newline).trim()
          output = output.slice(newline + 1)
          if (line === 'uciok') engine.stdin.write('isready\n')
          else if (line === 'readyok') {
            const position = history.length ? 'position startpos moves ' + history.join(' ') : 'position startpos'
            engine.stdin.write(position + '\ngo nodes 1\n')
          } else if (line.startsWith('bestmove')) {
            const choice = line.split(/\s+/)[1]
            return stop(game.moves({ verbose: true }).some((move) => move.lan === choice) ? choice : undefined)
          }
        }
      })
      engine.stdin.write('uci\n')
    })
  } finally {
    running--
  }
}
