import { writeFile } from 'node:fs/promises'
import path from 'node:path'

export async function managementReport(
  dir: string,
  rows: { id: string; title: string; outcome: string; evidence?: string }[],
) {
  const tests = rows.filter((row) => row.id.startsWith('64-'))
  if (!tests.some((row) => row.evidence)) return
  const escape = (s: string) =>
    s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const cards = tests
    .map(
      (row) =>
        '<article><strong>' +
        escape(row.id + ' · ' + row.title) +
        '</strong><p>' +
        escape(row.outcome + ' — ' + (row.evidence || 'No observation')) +
        '</p></article>',
    )
    .join('')
  const html =
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Management checks</title><style>body{font:16px/1.6 system-ui;background:#eef5f6;color:#123447;margin:4% auto;max-width:820px;padding:1rem}article{background:white;border-radius:12px;padding:1rem;margin:1rem 0}strong{color:#08675c}</style><h1>Admin management dashboard</h1>' +
    cards
  await writeFile(path.join(dir, 'results.json'), JSON.stringify(tests, null, 2))
  await writeFile(path.join(dir, 'report.html'), html)
}
