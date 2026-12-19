import crypto from 'node:crypto';
import readline from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getMerchantById } from '../data/merchants.js';

const AUTO_PAYOUT_CAP_INR = 5000;

export const MCP_SERVER_INFO = {
  name: 'paytm-kavachpulse-mcp',
  version: '1.0.0',
  protocolVersion: '2024-11-05'
};

export const MCP_TOOLS = [
  {
    name: 'paytm_get_merchant_kyc_token',
    namespace: 'paytm-merchant-mcp',
    description: 'Returns DPDP-safe tokenized merchant KYC, MCC, and pin code without exposing raw PAN/Aadhaar or personal contact details.',
    inputSchema: {
      type: 'object',
      properties: {
        merchantId: { type: 'string', description: 'Paytm merchant identifier' }
      },
      required: ['merchantId']
    }
  },
  {
    name: 'paytm_get_soundbox_pulse',
    namespace: 'paytm-merchant-mcp',
    description: 'Reads aggregated 7-day Soundbox/QR settlement pulse and detects anomalous revenue drops for underwriting & claim corroboration. Never returns raw customer UPI VPAs.',
    inputSchema: {
      type: 'object',
      properties: {
        merchantId: { type: 'string', description: 'Paytm merchant identifier' }
      },
      required: ['merchantId']
    }
  },
  {
    name: 'paytm_debit_sec64vb_tranche',
    namespace: 'paytm-merchant-mcp',
    description: 'Executes a pre-paid weekly UPI Autopay / settlement holdback tranche to satisfy Insurance Act Section 64VB before risk attaches.',
    inputSchema: {
      type: 'object',
      properties: {
        merchantId: { type: 'string' },
        amountInr: { type: 'number' },
        sumInsuredInr: { type: 'number' }
      },
      required: ['merchantId', 'amountInr']
    }
  },
  {
    name: 'weather_get_hyperlocal_alert',
    namespace: 'weather-risk-mcp',
    description: 'Retrieves hyperlocal weather/outage risk alert for the merchant pin code using live Open-Meteo telemetry with IMD feed fallback.',
    inputSchema: {
      type: 'object',
      properties: {
        merchantId: { type: 'string' },
        pinCode: { type: 'string' }
      },
      required: ['merchantId']
    }
  },
  {
    name: 'pibpl_calculate_micro_quote',
    namespace: 'insurer-pibpl-mcp',
    description: 'Computes an IRDAI-filed micro-sachet quote and plain-language exclusions via Paytm Insurance Broking Pvt. Ltd. (IRDA/DB 795/19).',
    inputSchema: {
      type: 'object',
      properties: {
        merchantId: { type: 'string' },
        estimatedExposureInr: { type: 'number' },
        weatherLevel: { type: 'string' }
      },
      required: ['merchantId']
    }
  },
  {
    name: 'pibpl_submit_claim_triage',
    namespace: 'insurer-pibpl-mcp',
    description: 'Audits claim amount, visual damage summary, and Soundbox anomaly drop to authorize instant payout (<= INR 5,000) or escalate to a 3-min video surveyor.',
    inputSchema: {
      type: 'object',
      properties: {
        merchantId: { type: 'string' },
        claimedAmountInr: { type: 'number' },
        dropPct: { type: 'number' },
        damageSummary: { type: 'string' },
        isExcluded: { type: 'boolean' }
      },
      required: ['merchantId', 'claimedAmountInr']
    }
  }
];

export const MCP_RESOURCES = [
  {
    uri: 'paytm://dpdp/boundary-spec',
    name: 'DPDP Act 2023 Vault Boundary Specification',
    mimeType: 'application/json',
    description: 'Defines strict PII exclusion rules enforced by paytm-merchant-mcp.'
  },
  {
    uri: 'paytm://policy/sachet-wording',
    name: 'KavachPulse Weekly Sachet Wordings',
    mimeType: 'application/json',
    description: 'Standard covered perils, exclusions, and Section 64VB tranche terms.'
  }
];

async function fetchLiveGurugramWeather() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1400);
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=28.4595&longitude=77.0266&current=temperature_2m,precipitation,weather_code&timezone=Asia/Kolkata';
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.current) return null;
    return {
      source: 'Open-Meteo Live + IMD Gurugram Feed',
      temperatureC: data.current.temperature_2m,
      precipitationMm: data.current.precipitation,
      weatherCode: data.current.weather_code
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function computeSettlementDrop(merchant) {
  const history = merchant.settlementHistory7d || [];
  if (!history.length) return { dropPct: 0, anomalyDay: null, minAmount: 0, eventNote: null };
  let minDay = history[0];
  for (const item of history) {
    if (item.amount < minDay.amount) minDay = item;
  }
  const dropPct = Math.max(0, Math.round((1 - minDay.amount / merchant.avgDailySettlement) * 100));
  return {
    dropPct,
    anomalyDay: minDay.day,
    minAmount: minDay.amount,
    eventNote: minDay.event
  };
}

export async function executeMcpTool(name, args = {}) {
  const merchant = getMerchantById(args.merchantId);

  switch (name) {
    case 'paytm_get_merchant_kyc_token': {
      return {
        brokerEntity: 'Paytm Insurance Broking Pvt. Ltd. (PIBPL — IRDA/DB 795/19)',
        kycToken: merchant.kycToken,
        kycVerified: true,
        mcc: merchant.mcc,
        pinCode: merchant.pinCode,
        city: merchant.city,
        rawPiiExposed: false
      };
    }

    case 'paytm_get_soundbox_pulse': {
      const drop = computeSettlementDrop(merchant);
      return {
        device: merchant.device,
        activeDays30d: merchant.activeDays30d,
        avgDailySettlementInr: merchant.avgDailySettlement,
        todaySettlementInr: merchant.todaySettlement,
        todayTxns: merchant.totalTxnsToday,
        anomalyCheck: drop,
        rawCustomerVpasShared: false
      };
    }

    case 'paytm_debit_sec64vb_tranche': {
      const amount = Number(args.amountInr) || merchant.baselineScan.weeklyPremium;
      const sumInsured = Number(args.sumInsuredInr) || merchant.baselineScan.recommendedSumInsured;
      const suffix = crypto.createHash('sha1').update(`${merchant.id}:${amount}`).digest('hex').slice(0, 6).toUpperCase();
      return {
        status: 'DEBITED',
        transactionId: `TXN-64VB-${suffix}`,
        policyNumber: `PTM-KP-${merchant.pinCode.slice(-3)}-${suffix.slice(0, 4)}`,
        debitedAmountInr: amount,
        sumInsuredInr: sumInsured,
        collectionRail: 'Paytm Settlement Holdback / UPI Autopay',
        section64VBCompliant: true,
        coverageValidDays: 7,
        nextDebitLabel: 'Next Sunday 11:00 PM IST'
      };
    }

    case 'weather_get_hyperlocal_alert': {
      const live = await fetchLiveGurugramWeather();
      return {
        pinCode: args.pinCode || merchant.pinCode,
        level: merchant.weatherAlert.level,
        summary: merchant.weatherAlert.summary,
        source: live ? live.source : merchant.weatherAlert.source,
        liveTelemetry: live
          ? {
              temperatureC: live.temperatureC,
              precipitationMm: live.precipitationMm
            }
          : null
      };
    }

    case 'pibpl_calculate_micro_quote': {
      const scan = merchant.baselineScan;
      const exposure = Number(args.estimatedExposureInr) || scan.estimatedExposure;
      const weatherBoost = String(args.weatherLevel || '').toUpperCase() === 'ELEVATED' ? 5 : 0;
      const weeklyPremium = scan.weeklyPremium + weatherBoost;
      return {
        brokerCode: 'IRDA/DB 795/19',
        estimatedExposureInr: exposure,
        recommendedSumInsuredInr: scan.recommendedSumInsured,
        weeklyPremiumInr: weeklyPremium,
        dailyEquivalentInr: Math.round(weeklyPremium / 7),
        riskScore: scan.riskScore,
        riskBand: scan.riskBand,
        autoPayoutCapInr: AUTO_PAYOUT_CAP_INR
      };
    }

    case 'pibpl_submit_claim_triage': {
      const amount = Math.max(100, Number(args.claimedAmountInr) || 0);
      const dropPct = Number(args.dropPct ?? computeSettlementDrop(merchant).dropPct);
      const isExcluded = Boolean(args.isExcluded);
      const hasCorroboration = dropPct >= 50;
      const withinCap = amount <= AUTO_PAYOUT_CAP_INR;

      let decision = 'AUTO_APPROVED';
      let decisionLabel = 'Instant AI Auto-Approved Payout';
      let approvedAmountInr = amount;
      let turnaroundEstimate = '< 2 hours to Paytm Bank Account';

      if (isExcluded) {
        decision = 'EXCLUSION_REVIEW';
        decisionLabel = 'Flagged — Policy Exclusion / Manual Review';
        approvedAmountInr = 0;
        turnaroundEstimate = '24–48 hrs human broker clarification';
      } else if (!hasCorroboration || !withinCap) {
        decision = 'VIDEO_SURVEYOR_ESCALATION';
        decisionLabel = 'Escalated to Insurer 3-Min Video Survey';
        approvedAmountInr = 0;
        turnaroundEstimate = 'Same-day live video inspection link sent';
      }

      const claimId = `CLM-PTM-${Math.floor(100000 + (amount + merchant.avgDailySettlement) % 899999)}`;
      return {
        claimId,
        decision,
        decisionLabel,
        claimedAmountInr: amount,
        approvedAmountInr,
        turnaroundEstimate,
        autoCapInr: AUTO_PAYOUT_CAP_INR,
        soundboxDropPct: dropPct,
        corroborated: hasCorroboration
      };
    }

    default:
      throw new Error(`Unknown MCP tool: ${name}`);
  }
}

export function readMcpResource(uri) {
  if (uri === 'paytm://dpdp/boundary-spec') {
    return {
      uri,
      mimeType: 'application/json',
      text: JSON.stringify(
        {
          act: 'Digital Personal Data Protection Act, 2023 (Sec. 6)',
          vaultBlockedFields: ['payerVpa', 'payerPhone', 'itemLedger', 'rawShopPhotoAfter30d'],
          permittedPartnerFields: ['kycToken', 'mcc', 'pinCode', 'riskBand', 'sumInsured', 'weeklyPremium']
        },
        null,
        2
      )
    };
  }
  if (uri === 'paytm://policy/sachet-wording') {
    return {
      uri,
      mimeType: 'application/json',
      text: JSON.stringify(
        {
          product: 'Paytm KavachPulse Weekly Sachet',
          broker: 'Paytm Insurance Broking Pvt. Ltd. (IRDA/DB 795/19)',
          section64VB: 'Pre-paid weekly tranche required before 7-day coverage attaches',
          autoClaimCapInr: AUTO_PAYOUT_CAP_INR,
          exclusions: ['Cash-in-drawer loss without break-in', 'Expired stock', 'Routine compressor wear']
        },
        null,
        2
      )
    };
  }
  throw new Error(`Unknown MCP resource: ${uri}`);
}

export async function handleJsonRpcMessage(msg) {
  const id = msg?.id ?? null;
  const method = msg?.method;
  const params = msg?.params || {};

  try {
    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: MCP_SERVER_INFO.protocolVersion,
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: MCP_SERVER_INFO.name, version: MCP_SERVER_INFO.version }
        }
      };
    }
    if (method === 'notifications/initialized') {
      return null;
    }
    if (method === 'tools/list') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: MCP_TOOLS.map(({ name, description, inputSchema }) => ({
            name,
            description,
            inputSchema
          }))
        }
      };
    }
    if (method === 'tools/call') {
      const output = await executeMcpTool(params.name, params.arguments || {});
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output) }],
          structuredContent: output,
          isError: false
        }
      };
    }
    if (method === 'resources/list') {
      return {
        jsonrpc: '2.0',
        id,
        result: { resources: MCP_RESOURCES }
      };
    }
    if (method === 'resources/read') {
      const resource = readMcpResource(params.uri);
      return {
        jsonrpc: '2.0',
        id,
        result: { contents: [resource] }
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    };
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32000, message: err.message || 'MCP execution error' }
    };
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const parsed = JSON.parse(trimmed);
      const response = await handleJsonRpcMessage(parsed);
      if (response) {
        process.stdout.write(`${JSON.stringify(response)}\n`);
      }
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: err.message || 'Parse error' }
        })}\n`
      );
    }
  });
}
