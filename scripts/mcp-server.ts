#!/usr/bin/env node
/**
 * Maheswaran Chess Academy - Model Context Protocol (MCP) CLI Stdio Server
 *
 * Runs over standard input/output (stdio) for native integration with:
 * - Claude Desktop
 * - Cursor IDE
 * - Antigravity Agent
 * - Any MCP-compliant client
 *
 * Usage:
 *   npx tsx scripts/mcp-server.ts
 */

import readline from 'readline'
import { handleMcpRequest, JsonRpcRequest } from '../src/lib/mcp/chess-mcp-core'

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
})

rl.on('line', async (line) => {
  const trimmed = line.trim()
  if (!trimmed) return

  try {
    const parsed: JsonRpcRequest = JSON.parse(trimmed)
    const response = await handleMcpRequest(parsed)
    // Send single-line JSON-RPC response to stdout
    process.stdout.write(JSON.stringify(response) + '\n')
  } catch (err: any) {
    const errorResponse = {
      jsonrpc: '2.0',
      id: null,
      error: {
        code: -32700,
        message: `Parse error: ${err.message}`,
      },
    }
    process.stdout.write(JSON.stringify(errorResponse) + '\n')
  }
})

process.stderr.write('[MCP Server] Maheswaran Chess Academy MCP Server is listening on stdio...\n')
