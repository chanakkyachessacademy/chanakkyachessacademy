import { readFile } from 'node:fs/promises'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'

const reportPath = process.argv[2]
if (!reportPath) throw new Error('Pass the local QA report path as the first argument')

const server = new McpServer({ name: 'business-site-qa', version: '1.0.0' })
server.registerTool('qa_report_summary', {
  description: 'Return counts by outcome from the configured local report.',
  inputSchema: {},
  annotations: { readOnlyHint: true, openWorldHint: false },
}, async () => {
  try {
    const { results } = JSON.parse(await readFile(reportPath, 'utf8'))
    if (!Array.isArray(results)) throw new Error('Missing results')
    const totals = { Pass: 0, Fail: 0, Partial: 0, Blocked: 0 }
    for (const { outcome } of results) {
      if (!Object.hasOwn(totals, outcome)) throw new Error('Invalid outcome')
      totals[outcome]++
    }
    return { content: [{ type: 'text', text: JSON.stringify(totals) }] }
  } catch {
    return { isError: true, content: [{ type: 'text', text: 'The configured QA report could not be read or has an invalid results array.' }] }
  }
})
await server.connect(new StdioServerTransport())
