import { readFile, writeFile } from 'node:fs/promises'
import { expandedModules } from './expanded-guide'
import { uiModules } from './ui-guide'
import { uxModules } from './ux-guide'
import { localDBModules } from './localdb-guide'
import { membershipReportModule } from './membership-report-guide'

const roleNames = { guest: 'Guest', student: 'Student', coach: 'Coach', admin: 'Admin', guardian: 'Guardian', free: 'Free student', manager: 'Branch manager' }
const htmlEscape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const start = '<!-- BEGIN expanded academy checks -->'
const end = '<!-- END expanded academy checks -->'
const cases = expandedModules.flatMap(({ checks }) => checks)
const signatures = new Set(cases.map(({ role, route, action, expected }) => JSON.stringify([role, route, action, expected])))
if (cases.length < 401 || signatures.size !== cases.length) throw Error('The expanded guide requires at least 401 distinct observations.')
if (uiModules.map(({ number, checks }) => `${number}:${checks.length}`).join(',') !== '46:56,47:48,48:48,49:48,50:16') {
  throw Error('UI guide modules 46–50 must contain their 216 numbered checks.')
}
if (uxModules.map(({ number, checks }) => `${number}:${checks.length}`).join(',') !== '51:42,52:42,53:42,54:42,55:42') {
  throw Error('UX guide modules 51–55 must contain their 210 numbered checks.')
}

if (localDBModules.map(({ number, checks }) => `${number}:${checks.length}`).join(',') !== '56:12,57:12,58:10,59:12,60:12,61:12') {
  throw Error('LocalDB guide modules 56–61 must contain their 70 numbered checks.')
}

if (membershipReportModule.checks.length !== 18) throw Error('Module 62 must contain 18 Admin report checks.')

const html = expandedModules.map(group => {
  const items = group.checks.map(check => `
            <label class="checklist-item" id="item-${check.id}" data-role="${roleNames[check.role]}" data-route="${htmlEscape(check.route)}">
              <input type="checkbox" class="step-subcheck" data-step="step-mod-${group.number}" id="chk-${check.id}" onchange="onSubCheckChange(this)">
              <div class="checklist-content">
                <div class="checklist-title-row"><span class="checklist-title">${htmlEscape(check.title)}</span></div>
                <div class="checklist-action"><strong>Action:</strong> ${htmlEscape(check.action)}</div>
                <div class="checklist-expected"><strong>Expected Result:</strong> ${htmlEscape(check.expected)}</div>
                <div class="checklist-evidence"><strong>Evidence:</strong> ${htmlEscape(check.evidence)}</div>
              </div>
            </label>`).join('')
  return `
      <div class="step-card" id="step-mod-${group.number}" data-cat="${group.category}">
        <div class="step-header">
          <div class="step-title-wrap" onclick="toggleStep('step-mod-${group.number}')">
            <div class="step-number">${group.number}</div>
            <div><div class="step-title">${htmlEscape(group.title)} <span class="role-badge role-${group.role}">${roleNames[group.role]}</span></div></div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <a href="/test-guide/session?step=${group.checks[0].id}" class="link-out-btn">Open guided checks ↗</a>
            <span class="step-counter" id="counter-step-mod-${group.number}">0 / ${group.checks.length}</span>
            <button class="step-check-btn" onclick="toggleStepBatch('step-mod-${group.number}', event)">✓ Mark Step</button>
          </div>
        </div>
        <div class="step-body">
          <div class="checklist-list">${items}
          </div>
        </div>
      </div>`
}).join('\n')

const markdown = expandedModules.map(group => `\n### Module ${group.number} — ${group.title}\n\n` + group.checks.map(check => `**[${check.id}](http://localhost:${group.number >= 56 && group.number <= 61 ? 3106 : group.number >= 46 && group.number < 65 ? 3105 : 3000}/test-guide/session?step=${check.id}) ${check.title}**

- **Role and start.** ${roleNames[check.role]} at \`${check.route}\`.
- **Action.** ${check.action}
- **Expected.** ${check.expected}
- **Evidence.** ${check.evidence}
`).join('\n')).join('\n')

async function sync(file: string, body: string, initial: (text: string, block: string) => string) {
  const source = await readFile(file, 'utf8')
  const block = `${start}\n${body.trimEnd()}\n${end}`
  const output = source.includes(start) ? source.replace(/<!-- BEGIN expanded academy checks -->[\s\S]*?<!-- END expanded academy checks -->/, () => source.includes(start+'\r\n') ? block.replaceAll('\n','\r\n') : block) : initial(source, block)
  if (process.argv.includes('--check')) {
    if (source !== output) throw Error(`${file} is out of date. Run pnpm exec tsx scripts/walkthrough/sync-expanded-guide.ts`)
  } else if (source !== output) await writeFile(file, output)
}

await sync('scripts/walkthrough/guide.html', html, (source, block) => {
  const marker = '    <!-- TAB 2: LOGIN CREDENTIALS -->'
  const location = source.lastIndexOf('    </div>', source.indexOf(marker))
  if (location < 0) throw Error('The workflow checklist container could not be located.')
  return source.slice(0, location) + block + '\n' + source.slice(location)
})
await sync('TEST_GUIDE.md', markdown, (source, block) => source.trimEnd() + '\n\n' + block + '\n')
