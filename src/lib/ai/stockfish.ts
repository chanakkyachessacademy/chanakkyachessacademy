import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import path from 'node:path'
import { Chess } from 'chess.js'

/** Scores are from the side to move, at fixed depth for reproducible lessons. */
export async function analyzeBoard(fen: string) {
  const board = new Chess(fen)
  if (board.isGameOver()) return { line: '', score: board.isCheckmate() ? 'mate 0' : 'cp 0' }
  const script = path.join(process.cwd(), 'node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.js')
  return new Promise<{line: string; score: string}>((resolve, reject) => {
    const proc = spawn(process.execPath, [script], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })
    const timeout = setTimeout(() => { proc.kill(); reject(new Error('Stockfish timed out')) }, 20000)
    let score = '', line = ''
    proc.on('error', reject)
    proc.stdin.on('error', reject)
    proc.on('close', () => { clearTimeout(timeout); reject(new Error('Stockfish stopped before analysis completed')) })
    createInterface({ input: proc.stdout }).on('line', message => {
      if (message === 'uciok') proc.stdin.write('isready\n')
      if (message === 'readyok') proc.stdin.write('position fen ' + board.fen() + '\ngo depth 12\n')
      const info = message.match(/^info depth 12 .*?score (cp -?\d+|mate -?\d+).*? pv (.+)$/)
      if (info) {
        score = info[1]
        const replay = new Chess(fen)
        try { line = info[2].trim().split(/\s+/).slice(0,6).map(move => replay.move(move).san).join(' ') }
        catch (error) { proc.kill(); reject(error) }
      }
      if (message.startsWith('bestmove ')) {
        if (score && line) resolve({score,line})
        else reject(new Error('Missing Stockfish evaluation'))
        proc.kill()
      }
    })
    proc.stdin.write('uci\n')
  })
}
