import { Chess } from 'chess.js'
import { expect } from '@playwright/test'
import { analyzeBoard } from '../../src/lib/ai/stockfish'
import { blocked, button, pass, verifiedChessAnswer, verify, type Check } from './context'

export const coachCurriculum: Check = async r => {
  const p = await r.visit('/coach/ai-tools','coach')
  await p.getByPlaceholder('e.g. King & Pawn Endgames').fill('Pawn Endgames')
  await p.getByPlaceholder('e.g. Intermediate (1200-1400 Elo)').fill('Intermediate (1200-1600)')
  const [response] = await Promise.all([
    p.waitForResponse(x=>x.url().endsWith('/api/admin/ai/generate-curriculum') && x.request().method()==='POST',{timeout:190000}),
    button(p,/generate structured course/i).click(),
  ])
  if (r.fixtures.has('OFFLINE_AI') && response.status() === 503) {
    return blocked('The coach reached the curriculum endpoint. Verifying generated drills requires a configured test AI model.')
  }
  verify(response.ok(),'Curriculum returned HTTP ' + response.status())
  const {curriculum} = await response.json()
  const result = p.getByTestId('ai-markdown')
  await expect(result).toBeVisible()
  const weeks = String(curriculum).split(/(?=Week \d+ —)/).filter(Boolean)
  verify(weeks.length === 4,'Expected four weeks.')
  for (const [i,week] of weeks.entries()) {
    const fen = week.match(/Training position: (.+)/)?.[1]
    verify(Boolean(fen) && week.startsWith('Week ' + (i+1)) && week.includes('Homework:'),'Week is missing a position or assignment.')
    const engine = await analyzeBoard(fen!)
    verify(Boolean(engine.line) && week.includes(engine.line),'Weekly drill differs from the independently replayed Stockfish line.')
    await expect(result).toContainText(week.split('\n')[0])
    await expect(result).toContainText(`Training position: ${fen}`)
    await expect(result).toContainText(engine.line)
  }
  return verifiedChessAnswer(curriculum, 'All four visible pawn endgame positions and drill lines matched independent depth-12 Stockfish analysis.')
}

export const coachAnnotation: Check = r => verifyAnnotation(r, 'coach')

export const staffAnnotation: Check = async r => {
  if (!r.fixtures.has('QA_AI_MODEL')) return blocked('Requires a configured test AI model.')
  for (const role of ['coach', 'admin'] as const) {
    const result = await verifyAnnotation(r, role, true)
    if (result.outcome !== 'Pass') return result
  }
  return pass('Coach and Admin both saw all four moves from the submitted PGN, including 2...Nc6 and the engine-confirmed missed Qh4#.')
}

async function verifyAnnotation(r: Parameters<Check>[0], role: 'coach' | 'admin', requireProvider = false) {
  const p = await r.visit(`/${role}/ai-tools`, role)
  await button(p,/PGN Annotator/i).click()
  const pgn = '1. f3 e5 2. g4 Nc6 *'
  await p.getByPlaceholder(/Paste PGN moves/).fill(pgn)
  const [response] = await Promise.all([
    p.waitForResponse(x=>x.url().endsWith('/api/admin/ai/annotate-game') && x.request().method()==='POST',{timeout:190000}),
    button(p,/annotate.*audit game/i).click(),
  ])
  if (r.fixtures.has('OFFLINE_AI') && response.status() === 503) {
    return blocked('The coach reached the annotation endpoint. Verifying annotations requires a configured test AI model.')
  }
  verify(response.ok(),'Annotation returned HTTP ' + response.status())
  verify(response.request().postDataJSON().pgn === pgn, 'The tool submitted a different game than the PGN entered in the form.')
  const {annotation} = await response.json()
  if (requireProvider && annotation.includes('AI provider unavailable.')) return blocked(`The ${role} only received the engine-verified fallback.`)
  const result = p.getByTestId('ai-markdown')
  await expect(result).toBeVisible()
  const game = new Chess()
  game.loadPgn(pgn)
  game.undo()
  const engine = await analyzeBoard(game.fen())
  verify(engine.score==='mate 1' && annotation.includes('2... Nc6') && annotation.includes('Missed mate in one: ' + engine.line),'Missing engine-confirmed missed mate.')
  for (const [move, squares] of [['f3', 'f2 to f3'], ['e5', 'e7 to e5'], ['g4', 'g2 to g4'], ['Nc6', 'b8 to c6']]) {
    await expect(result).toContainText(`${move} — Moved from ${squares}.`)
  }
  await expect(result).toContainText('Missed mate in one: ' + engine.line)
  await expect(result).toContainText('Practice:')
  return verifiedChessAnswer(annotation, `${role === 'coach' ? 'Coach' : 'Admin'} saw the played 2...Nc6 and missed Qh4#, verified independently as mate in one.`)
}
