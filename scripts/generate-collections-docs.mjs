import fs from 'fs'
import path from 'path'

const typesPath = path.resolve('src/payload-types.ts')
const outPath = path.resolve('docs/collections-auto.md')

const content = fs.readFileSync(typesPath, 'utf8')

const collectionsMatch = content.match(/collections:\s*{([\s\S]*?)\n\s*};/m)
if (!collectionsMatch) {
  console.error('Could not find collections block in payload-types.ts')
  process.exit(1)
}

const body = collectionsMatch[1]
const lines = body.split(/\r?\n/)

const entries = []
for (const line of lines) {
  const m = line.match(/\s*(['"]?)([\w-]+)\1\s*:\s*([A-Za-z0-9_<>\[\]']+)\s*;?/) || line.match(/\s*([\w-]+)\s*:\s*([A-Za-z0-9_<>\[\]']+)\s*;?/) 
  if (m) {
    const key = m[2] || m[1]
    const type = m[3] || m[2]
    entries.push({ key, type })
  }
}

let out = '# Collections (auto-generated)\n\n'
out += 'This file is generated from `src/payload-types.ts`. It lists collection slugs and their corresponding generated TypeScript types.\n\n'
for (const e of entries) {
  out += `- **${e.key}** — Type: \`${e.type}\`\n`
}

out += '\nFor full field definitions, open `src/payload-types.ts`.\n'

fs.writeFileSync(outPath, out, 'utf8')
console.log('Wrote', outPath)
