import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requestHandler } from '../src/server.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MCP_SERVER_PATH = path.resolve(__dirname, '../src/mcp/paytm-mcp-server.js');

function invokeRoute(method, url, body = null) {
  return new Promise((resolve, reject) => {
    const raw = body ? Buffer.from(JSON.stringify(body), 'utf8') : null;
    const req = Readable.from(raw ? [raw] : []);
    req.method = method;
    req.url = url;
    req.headers = {};

    const chunks = [];
    const res = {
      statusCode: 200,
      headers: {},
      writeHead(status, hdrs = {}) {
        this.statusCode = status;
        this.headers = { ...this.headers, ...hdrs };
      },
      end(chunk) {
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try {
          json = JSON.parse(text);
        } catch {
          // non-JSON
        }
        resolve({ status: this.statusCode, text, json });
      }
    };

    requestHandler(req, res).catch(reject);
  });
}

test('Real stdio MCP server handles initialize, tools/list, tools/call, and resources/read', async () => {
  const child = spawn(process.execPath, [MCP_SERVER_PATH], {
    stdio: ['pipe', 'pipe', 'pipe']
  });

  const responses = [];
  let buffer = '';
  child.stdout.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (line.trim()) responses.push(JSON.parse(line));
    }
  });

  const send = (msg) => child.stdin.write(`${JSON.stringify(msg)}\n`);
  send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });
  send({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  send({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'paytm_get_soundbox_pulse', arguments: { merchantId: 'sharma-kirana' } }
  });
  send({ jsonrpc: '2.0', id: 4, method: 'resources/read', params: { uri: 'paytm://dpdp/boundary-spec' } });

  const deadline = Date.now() + 4000;
  while (responses.length < 4 && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 30));
  }
  child.kill();

  assert.equal(responses.length, 4);
  const initRes = responses.find((r) => r.id === 1);
  assert.equal(initRes.result.serverInfo.name, 'paytm-kavachpulse-mcp');

  const listRes = responses.find((r) => r.id === 2);
  assert.equal(listRes.result.tools.length, 6);

  const callRes = responses.find((r) => r.id === 3);
  assert.equal(callRes.result.structuredContent.rawCustomerVpasShared, false);
  assert.equal(callRes.result.structuredContent.anomalyCheck.dropPct, 81);

  const readRes = responses.find((r) => r.id === 4);
  assert.match(readRes.result.contents[0].text, /Digital Personal Data Protection Act/);
});

test('MCP catalog, network discovery, and Sec 64VB /api/activate endpoints work end-to-end', async () => {
  const toolsRes = await invokeRoute('GET', '/api/mcp/tools');
  assert.equal(toolsRes.status, 200);
  assert.equal(toolsRes.json.tools.length, 6);
  assert.equal(toolsRes.json.resources.length, 2);

  const netRes = await invokeRoute('GET', '/api/network');
  assert.equal(netRes.status, 200);
  assert.ok(netRes.json.localUrl.includes('http://127.0.0.1'));
  assert.ok(Array.isArray(netRes.json.mobileUrls));

  const actRes = await invokeRoute('POST', '/api/activate', {
    merchantId: 'sharma-kirana',
    weeklyPremium: 49,
    sumInsured: 150000
  });
  assert.equal(actRes.status, 200);
  assert.equal(actRes.json.activated, true);
  assert.match(actRes.json.transactionId, /^TXN-64VB-/);
  assert.match(actRes.json.policyNumber, /^PTM-KP-/);
  assert.ok(actRes.json.mcpTrace.length >= 2);

  const uwRes = await invokeRoute('POST', '/api/underwrite', { merchantId: 'sharma-kirana' });
  assert.equal(uwRes.status, 200);
  assert.ok(uwRes.json.mcpTrace.length >= 4);
});
