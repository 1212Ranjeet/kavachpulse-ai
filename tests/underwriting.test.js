import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { requestHandler } from '../src/server.js';

function invokeRoute(method, url, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const raw = body ? Buffer.from(JSON.stringify(body), 'utf8') : null;
    const req = Readable.from(raw ? [raw] : []);
    req.method = method;
    req.url = url;
    req.headers = headers;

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
          // static asset
        }
        resolve({ status: this.statusCode, headers: this.headers, text, json });
      }
    };

    requestHandler(req, res).catch(reject);
  });
}

test('GET /api/health and /api/merchants return valid payloads', async () => {
  const healthRes = await invokeRoute('GET', '/api/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.json.status, 'ok');

  const mRes = await invokeRoute('GET', '/api/merchants');
  assert.equal(mRes.status, 200);
  assert.equal(mRes.json.merchants.length, 3);
  for (const m of mRes.json.merchants) {
    assert.ok(m.defaultClaimDesc && m.defaultClaimDesc.length > 10);
  }
});

test('POST /api/underwrite produces quote, Sec 64VB and DPDP split', async () => {
  const res = await invokeRoute('POST', '/api/underwrite', { merchantId: 'sharma-kirana' });
  assert.equal(res.status, 200);
  const data = res.json;

  assert.equal(data.mode, 'simulation');
  assert.ok(data.underwriting.detectedAssets.length >= 3);
  assert.equal(data.underwriting.weeklyPremium, 49);
  assert.equal(data.section64VB.compliant, true);
  assert.ok(data.dpdpCompliance.keptInsidePaytm.length >= 2);
  assert.equal(data.dpdpCompliance.sharedWithPartnerInsurer.kycToken, 'PTM-KYC-9482A');

  // Selecting Pharmacy Photo updates detected assets to pharmacy cold-chain
  const pharmRes = await invokeRoute('POST', '/api/underwrite', {
    merchantId: 'sharma-kirana',
    shopHint: '/samples/pharmacy-shop.png'
  });
  assert.equal(pharmRes.status, 200);
  assert.ok(pharmRes.json.underwriting.detectedAssets.some((a) => /Cold-Chain|Medicine/i.test(a.name)));
});

test('POST /api/explain returns Hindi truth card and accurate cash-theft exclusion', async () => {
  const res = await invokeRoute('POST', '/api/explain', {
    merchantId: 'sharma-kirana',
    language: 'hi',
    question: 'Cash stolen from drawer?'
  });
  assert.equal(res.status, 200);
  const data = res.json;
  assert.equal(data.covered.length, 3);
  assert.equal(data.notCovered.length, 3);
  assert.match(data.answer, /नकदी|कवर नहीं/);
  assert.ok(data.speechScript.includes('Sharma Kirana'));
});

test('POST /api/claim auto-approves small corroborated claim and escalates >cap or no-drop claims', async () => {
  // 1. Valid micro-claim with Soundbox 81% drop -> AUTO_APPROVED
  const okRes = await invokeRoute('POST', '/api/claim', {
    merchantId: 'sharma-kirana',
    claimedAmount: 3800,
    description: 'Waterlogging damaged lower grocery racks during storm.'
  });
  assert.equal(okRes.status, 200);
  assert.equal(okRes.json.decision, 'AUTO_APPROVED');
  assert.equal(okRes.json.approvedAmount, 3800);
  assert.equal(okRes.json.settlementCorroboration.passed, true);

  // 2. Claim over ₹5,000 auto-cap -> VIDEO_SURVEYOR_ESCALATION
  const capRes = await invokeRoute('POST', '/api/claim', {
    merchantId: 'sharma-kirana',
    claimedAmount: 8500,
    description: 'Heavy chiller damage'
  });
  assert.equal(capRes.json.decision, 'VIDEO_SURVEYOR_ESCALATION');
  assert.equal(capRes.json.approvedAmount, 0);

  // 3. Gupta Dairy has NO Soundbox drop -> anti-fraud escalation + freezer surge vision recognition
  const fraudRes = await invokeRoute('POST', '/api/claim', {
    merchantId: 'gupta-dairy',
    claimedAmount: 3500,
    description: 'Power surge damaged deep freezer unit and spoiled dairy inventory yesterday.',
    scenarioHint: '/samples/freezer-shortcircuit.png'
  });
  assert.equal(fraudRes.json.decision, 'VIDEO_SURVEYOR_ESCALATION');
  assert.equal(fraudRes.json.settlementCorroboration.passed, false);
  assert.match(fraudRes.json.reasoningSteps[0], /compressor|electrical scorching/i);

  // 4. Excluded cash-in-drawer claim -> EXCLUSION_REVIEW
  const exclRes = await invokeRoute('POST', '/api/claim', {
    merchantId: 'sharma-kirana',
    claimedAmount: 2000,
    description: 'Cash missing from open galla drawer'
  });
  assert.equal(exclRes.json.decision, 'EXCLUSION_REVIEW');
  assert.equal(exclRes.json.approvedAmount, 0);
});

test('Static file server serves multi-page SPA routes and blocks traversal', async () => {
  for (const route of ['/', '/architecture', '/compliance', '/pilot']) {
    const res = await invokeRoute('GET', route);
    assert.equal(res.status, 200);
    assert.match(res.headers['Cache-Control'] || '', /no-store/);
    assert.match(res.text, /Paytm KavachPulse AI/);
    assert.match(res.text, /id="dpdpSharedRows"/);
  }

  const missingRes = await invokeRoute('GET', '/nonexistent-page');
  assert.equal(missingRes.status, 404);

  const badRes = await invokeRoute('GET', '/../../etc/passwd');
  assert.ok(badRes.status === 403 || badRes.status === 404);
});
