import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MERCHANTS } from './data/merchants.js';
import { runUnderwriting, activatePolicy, explainPolicy, triageClaim } from './engine/underwriting.js';
import { getMcpCatalog } from './mcp/mcp-client.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf'
};

/**
 * Loads .env if present in repo root without overriding pre-set process.env vars.
 */
async function loadDotEnv() {
  try {
    const envPath = path.resolve(__dirname, '../.env');
    const content = await fs.readFile(envPath, 'utf8');
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (key && !process.env[key]) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env is optional
  }
}

function getLanAddresses(port) {
  const urls = [];
  try {
    const nets = os.networkInterfaces();
    for (const entries of Object.values(nets)) {
      if (!entries) continue;
      for (const info of entries) {
        if (info.family === 'IPv4' && !info.internal) {
          urls.push(`http://${info.address}:${port}`);
        }
      }
    }
  } catch {
    // Some sandboxed environments restrict interface enumeration
  }
  return urls;
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('Request payload too large');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

const SPA_ROUTES = new Set(['/', '/architecture', '/compliance', '/pilot']);

async function serveStatic(reqPath, res) {
  const rawPath = reqPath.split('?')[0];
  const cleanPath = SPA_ROUTES.has(rawPath) ? '/index.html' : rawPath;
  const resolved = path.resolve(PUBLIC_DIR, `.${cleanPath}`);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  try {
    const stat = await fs.stat(resolved);
    if (!stat.isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const data = await fs.readFile(resolved);
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': data.length,
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}

export async function requestHandler(req, res) {
  const urlPath = (req.url || '/').split('?')[0];
  const headerApiKey = req.headers['x-gemini-api-key'] ? String(req.headers['x-gemini-api-key']) : '';

  try {
    if (req.method === 'GET' && urlPath === '/api/health') {
      return sendJson(res, 200, {
        status: 'ok',
        service: 'kavachpulse-ai',
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
        mcpEnabled: true
      });
    }

    if (req.method === 'GET' && urlPath === '/api/merchants') {
      return sendJson(res, 200, { merchants: MERCHANTS });
    }

    if (req.method === 'GET' && urlPath === '/api/mcp/tools') {
      return sendJson(res, 200, getMcpCatalog());
    }

    if (req.method === 'GET' && urlPath === '/api/network') {
      const port = Number(process.env.PORT) || 3000;
      const lanUrls = getLanAddresses(port);
      return sendJson(res, 200, {
        localUrl: `http://127.0.0.1:${port}`,
        mobileUrls: lanUrls
      });
    }

    if (req.method === 'POST' && urlPath === '/api/underwrite') {
      const body = await readJsonBody(req);
      const result = await runUnderwriting({
        merchantId: body.merchantId,
        imageDataUrl: body.imageDataUrl,
        customNote: body.customNote,
        shopHint: body.shopHint,
        apiKey: headerApiKey
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && urlPath === '/api/activate') {
      const body = await readJsonBody(req);
      const result = await activatePolicy({
        merchantId: body.merchantId,
        weeklyPremium: body.weeklyPremium,
        sumInsured: body.sumInsured
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && urlPath === '/api/explain') {
      const body = await readJsonBody(req);
      const result = await explainPolicy({
        merchantId: body.merchantId,
        language: body.language,
        question: body.question,
        apiKey: headerApiKey
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'POST' && urlPath === '/api/claim') {
      const body = await readJsonBody(req);
      const result = await triageClaim({
        merchantId: body.merchantId,
        claimedAmount: body.claimedAmount,
        description: body.description,
        imageDataUrl: body.imageDataUrl,
        scenarioHint: body.scenarioHint,
        apiKey: headerApiKey
      });
      return sendJson(res, 200, result);
    }

    if (req.method === 'GET') {
      return await serveStatic(urlPath, res);
    }

    return sendJson(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Bad request' });
  }
}

export function createAppServer() {
  return http.createServer(requestHandler);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  await loadDotEnv();
  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';
  const server = createAppServer();
  server.listen(port, host, () => {
    console.log(`Paytm KavachPulse AI running locally at http://127.0.0.1:${port}`);
    for (const url of getLanAddresses(port)) {
      console.log(`Open on your phone (same Wi-Fi): ${url}`);
    }
  });
}
