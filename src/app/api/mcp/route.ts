import { NextRequest, NextResponse } from 'next/server'
import {
  handleMcpRequest,
  JsonRpcRequest,
  MCP_SERVER_INFO,
  MCP_TOOLS,
  MCP_RESOURCES,
  MCP_PROMPTS,
} from '@/lib/mcp/chess-mcp-core'

/**
 * GET /api/mcp
 * Returns server discovery info, available tools, resources, and prompt templates.
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    server: MCP_SERVER_INFO,
    protocolVersion: '2024-11-05',
    capabilities: {
      tools: MCP_TOOLS,
      resources: MCP_RESOURCES,
      prompts: MCP_PROMPTS,
    },
    usage: {
      transport: 'JSON-RPC 2.0 over HTTP POST',
      endpoint: '/api/mcp',
      sampleRequest: {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'get_daily_puzzle',
          arguments: {},
        },
      },
    },
  })
}

/**
 * POST /api/mcp
 * Standard MCP JSON-RPC 2.0 request handler.
 */
export async function POST(req: NextRequest) {
  try {
    const json: JsonRpcRequest = await req.json()

    if (!json || json.jsonrpc !== '2.0' || !json.method) {
      return NextResponse.json(
        {
          jsonrpc: '2.0',
          id: json?.id ?? null,
          error: {
            code: -32600,
            message: 'Invalid JSON-RPC 2.0 Request. Must include jsonrpc: "2.0" and a valid method.',
          },
        },
        { status: 400 },
      )
    }

    const response = await handleMcpRequest(json)
    return NextResponse.json(response)
  } catch (error: any) {
    console.error('[MCP Route Error]:', error)
    return NextResponse.json(
      {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: error.message || 'Parse error / Internal server error',
        },
      },
      { status: 500 },
    )
  }
}
