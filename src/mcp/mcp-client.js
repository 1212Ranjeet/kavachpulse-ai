import { MCP_TOOLS, MCP_RESOURCES, handleJsonRpcMessage } from './paytm-mcp-server.js';

/**
 * In-process MCP Host/Client that speaks JSON-RPC 2.0 against paytm-kavachpulse-mcp
 * and collects an auditable tool-call trace for the UI & Judge Inspector.
 */
export class McpTraceClient {
  constructor() {
    this.nextId = 1;
    this.trace = [];
  }

  async callTool(toolName, args = {}) {
    const meta = MCP_TOOLS.find((t) => t.name === toolName);
    const id = this.nextId++;
    const request = {
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: { name: toolName, arguments: args }
    };

    const start = performance.now();
    const response = await handleJsonRpcMessage(request);
    const durationMs = Math.max(1, Math.round(performance.now() - start));

    if (response?.error) {
      this.trace.push({
        id,
        server: meta?.namespace || 'paytm-kavachpulse-mcp',
        tool: toolName,
        args,
        error: response.error.message,
        durationMs,
        request,
        response
      });
      throw new Error(response.error.message);
    }

    const structured = response?.result?.structuredContent ?? {};
    this.trace.push({
      id,
      server: meta?.namespace || 'paytm-kavachpulse-mcp',
      tool: toolName,
      args,
      output: structured,
      durationMs,
      request,
      response
    });

    return structured;
  }

  getTrace() {
    return this.trace;
  }
}

export function getMcpCatalog() {
  const servers = {};
  for (const tool of MCP_TOOLS) {
    if (!servers[tool.namespace]) {
      servers[tool.namespace] = [];
    }
    servers[tool.namespace].push({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema
    });
  }
  return {
    protocolVersion: '2024-11-05',
    transport: ['in-process-jsonrpc', 'stdio'],
    stdioCommand: 'node src/mcp/paytm-mcp-server.js',
    servers,
    tools: MCP_TOOLS,
    resources: MCP_RESOURCES
  };
}
