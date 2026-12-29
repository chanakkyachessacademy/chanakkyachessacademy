import { readFileSync } from 'node:fs'
import { TextDecoder } from 'node:util'

const [seconds, ...files] = process.argv.slice(2)
const duration = Number(seconds) * 1000
if (!Number.isFinite(duration) || duration <= 0 || !files.length) {
  throw new Error('Usage: node check-captions.mjs durationSeconds file.srt [translation.srt ...]')
}

function milliseconds(time) {
  const [h, m, s, ms] = time.split(/[:,]/).map(Number)
  return ((h * 60 + m) * 60 + s) * 1000 + ms
}

const timing = /^(\d{2,}:[0-5]\d:[0-5]\d,\d{3}) --> (\d{2,}:[0-5]\d:[0-5]\d,\d{3})$/
let reference
for (const file of files) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file))
  const cues = text.replace(/\r\n?/g, '\n').trim().split(/\n(?:[ \t]*\n)+/)
  let previousEnd = 0
  const timeline = cues.map((cue, i) => {
    const [index, line, ...body] = cue.split('\n')
    const match = timing.exec(line?.trim())
    const label = file + ' cue ' + (i + 1)
    if (index.trim() !== String(i + 1) || !match || !body.join('').trim() ||
        body.some(part => timing.test(part.trim()))) {
      throw new Error(label + ' has malformed numbering, timing or text')
    }
    const start = milliseconds(match[1])
    const end = milliseconds(match[2])
    if (start < previousEnd || end <= start || end > Math.round(duration)) {
      throw new Error(label + ' overlaps, is empty or exceeds the video')
    }
    previousEnd = end
    if (reference && reference[i] !== match[0]) throw new Error(label + ' differs from original timing')
    return match[0]
  })
  if (reference && reference.length !== cues.length) throw new Error(file + ' has missing cues')
  reference ??= timeline
  console.log(file, cues.length, 'cues checked')
}
