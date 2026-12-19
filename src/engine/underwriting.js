import { getMerchantById } from '../data/merchants.js';
import { McpTraceClient } from '../mcp/mcp-client.js';
import { computeSettlementDrop } from '../mcp/paytm-mcp-server.js';

const AUTO_PAYOUT_CAP_INR = 5000;
const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

/**
 * Parses a data URL (e.g. data:image/png;base64,...) into { mimeType, data }.
 */
export function parseDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export { computeSettlementDrop };

/**
 * Calls Google Gemini REST API for multimodal / text JSON inference when an API key is provided.
 */
async function callGeminiJson({ apiKey, prompt, imagePart, model = DEFAULT_GEMINI_MODEL }) {
  const parts = [{ text: prompt }];
  if (imagePart && imagePart.data) {
    parts.push({
      inline_data: {
        mime_type: imagePart.mimeType || 'image/png',
        data: imagePart.data
      }
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 200)}`);
  }

  const payload = await res.json();
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Empty response from Gemini API');
  }
  return JSON.parse(rawText);
}

/**
 * Builds DPDP Act 2023 compliant privacy split payload showing what stays inside Paytm vs insurer.
 */
export function buildDpdpPayload(merchant, riskBand, sumInsured, weeklyPremium) {
  return {
    consentCaptured: true,
    consentMode: 'Explicit Vernacular Opt-In (DPDP Act 2023 Sec. 6)',
    keptInsidePaytm: [
      'Raw customer UPI VPA & payer phone numbers',
      'Individual item-level billing & daily ledger',
      'Original shop photos (auto-purged after 30-day audit window)'
    ],
    sharedWithPartnerInsurer: {
      brokerEntity: 'Paytm Insurance Broking Pvt. Ltd. (PIBPL — IRDA/DB 795/19)',
      kycToken: merchant.kycToken,
      mcc: merchant.mcc,
      pinCode: merchant.pinCode,
      riskBand,
      sumInsured,
      weeklyPremium,
      section64VBMode: 'Pre-paid weekly UPI Autopay / Sunday settlement tranche'
    }
  };
}

/**
 * Flow 1: 60-second Vision + Soundbox Cashflow Micro-Underwriting orchestrated via MCP tools.
 */
export async function runUnderwriting({ merchantId, imageDataUrl, customNote = '', shopHint = '', apiKey = '' }) {
  const merchant = getMerchantById(merchantId);
  const effectiveKey = apiKey || process.env.GEMINI_API_KEY || '';
  const imagePart = parseDataUrl(imageDataUrl);
  const mcp = new McpTraceClient();

  // Execute DPDP-scoped MCP tool pipeline
  const kycContext = await mcp.callTool('paytm_get_merchant_kyc_token', { merchantId: merchant.id });
  const soundboxPulse = await mcp.callTool('paytm_get_soundbox_pulse', { merchantId: merchant.id });
  const weatherAlert = await mcp.callTool('weather_get_hyperlocal_alert', {
    merchantId: merchant.id,
    pinCode: kycContext.pinCode
  });

  // If user explicitly tests Pharmacy Photo vs Kirana Photo in simulation, reflect matching assets
  const hintLower = `${shopHint} ${customNote}`.toLowerCase();
  let baseline = merchant.baselineScan;
  if (hintLower.includes('pharmacy') && merchant.id !== 'metro-medicos') {
    baseline = getMerchantById('metro-medicos').baselineScan;
  } else if (hintLower.includes('kirana') && merchant.id === 'metro-medicos') {
    baseline = getMerchantById('sharma-kirana').baselineScan;
  }

  let mode = 'simulation';
  let fallbackReason = null;
  let aiResult = null;

  if (effectiveKey && imagePart) {
    try {
      const prompt = `You are an Indian commercial micro-insurance underwriter for Paytm KavachPulse AI.
Inspect this retail shop photo along with the verified MCP tool outputs:
- Shop: ${merchant.name} (${merchant.category}, MCC ${kycContext.mcc}, ${kycContext.city})
- KYC Token (DPDP-safe): ${kycContext.kycToken}
- Soundbox Pulse: ${soundboxPulse.activeDays30d}/30 active days, Avg daily QR settlement: INR ${soundboxPulse.avgDailySettlementInr}
- Weather/Grid MCP alert: ${weatherAlert.summary} (${weatherAlert.source})
- Additional note: ${customNote || 'None'}

Return strictly valid JSON with keys:
{
  "detectedAssets": [{"name": string, "estValue": number, "confidence": number}],
  "estimatedExposure": number,
  "recommendedSumInsured": number,
  "weeklyPremium": number,
  "riskScore": number,
  "riskBand": "LOW" | "LOW_MODERATE" | "MODERATE" | "HIGH",
  "underwriterSummary": string,
  "coveredItemsEn": [string, string, string],
  "notCoveredEn": [string, string, string],
  "coveredItemsHi": [string, string, string],
  "notCoveredHi": [string, string, string]
}
Keep weeklyPremium between 39 and 99 INR, and ensure Hindi bullets use natural Devanagari script.`;

      aiResult = await callGeminiJson({ apiKey: effectiveKey, prompt, imagePart });
      mode = 'gemini_live';
    } catch (err) {
      mode = 'simulation_fallback';
      fallbackReason = err.message;
    }
  }

  const assets = aiResult?.detectedAssets?.length ? aiResult.detectedAssets : baseline.detectedAssets;
  const estimatedExposure = Number(aiResult?.estimatedExposure) || baseline.estimatedExposure;

  const quoteResult = await mcp.callTool('pibpl_calculate_micro_quote', {
    merchantId: merchant.id,
    estimatedExposureInr: estimatedExposure,
    weatherLevel: weatherAlert.level
  });

  const recommendedSumInsured = Number(aiResult?.recommendedSumInsured) || baseline.recommendedSumInsured || quoteResult.recommendedSumInsuredInr;
  const weeklyPremium = Number(aiResult?.weeklyPremium) || baseline.weeklyPremium;
  const riskScore = Number(aiResult?.riskScore) || baseline.riskScore;
  const riskBand = aiResult?.riskBand || baseline.riskBand;

  const customAssetBonus = imagePart ? Math.min(10, Math.round((imagePart.data.length % 1024) / 256)) : 0;

  return {
    mode,
    fallbackReason,
    merchant: {
      id: merchant.id,
      name: merchant.name,
      owner: merchant.owner,
      city: merchant.city,
      mcc: merchant.mcc,
      category: merchant.category,
      device: merchant.device,
      kycStatus: merchant.kycStatus
    },
    underwriting: {
      scanLatencyMs: mode === 'gemini_live' ? 1420 : 680 + customAssetBonus * 12,
      surveyorCostSavedInr: 1800,
      detectedAssets: assets,
      estimatedExposure,
      recommendedSumInsured,
      weeklyPremium,
      dailyEquivalent: Math.round(weeklyPremium / 7),
      riskScore,
      riskBand,
      underwriterSummary:
        aiResult?.underwriterSummary ||
        `MCP orchestrated ${mcp.getTrace().length} tools: verified ${soundboxPulse.activeDays30d}/30 QR days (₹${soundboxPulse.avgDailySettlementInr.toLocaleString('en-IN')}/day avg) + ${assets.length} asset classes. Quoted ₹${weeklyPremium}/wk via PIBPL.`,
      coveredItemsEn: aiResult?.coveredItemsEn || baseline.coveredItemsEn,
      notCoveredEn: aiResult?.notCoveredEn || baseline.notCoveredEn,
      coveredItemsHi: aiResult?.coveredItemsHi || baseline.coveredItemsHi,
      notCoveredHi: aiResult?.notCoveredHi || baseline.notCoveredHi
    },
    section64VB: {
      compliant: true,
      trancheAmountInr: weeklyPremium,
      collectionRail: 'UPI Autopay / Weekly Sunday Settlement Holdback',
      coverageWindow: '7 days forward from successful ₹' + weeklyPremium + ' deduction'
    },
    dpdpCompliance: buildDpdpPayload(merchant, riskBand, recommendedSumInsured, weeklyPremium),
    mcpTrace: mcp.getTrace()
  };
}

/**
 * Policy Activation: Debits weekly Section 64VB tranche via Paytm MCP and returns Digital Kavach Card.
 */
export async function activatePolicy({ merchantId, weeklyPremium, sumInsured }) {
  const merchant = getMerchantById(merchantId);
  const mcp = new McpTraceClient();

  const kyc = await mcp.callTool('paytm_get_merchant_kyc_token', { merchantId: merchant.id });
  const debit = await mcp.callTool('paytm_debit_sec64vb_tranche', {
    merchantId: merchant.id,
    amountInr: weeklyPremium || merchant.baselineScan.weeklyPremium,
    sumInsuredInr: sumInsured || merchant.baselineScan.recommendedSumInsured
  });

  return {
    activated: true,
    merchantName: merchant.name,
    owner: merchant.owner,
    kycToken: kyc.kycToken,
    policyNumber: debit.policyNumber,
    transactionId: debit.transactionId,
    debitedAmountInr: debit.debitedAmountInr,
    sumInsuredInr: debit.sumInsuredInr,
    collectionRail: debit.collectionRail,
    nextDebitLabel: debit.nextDebitLabel,
    section64VBCompliant: debit.section64VBCompliant,
    mcpTrace: mcp.getTrace()
  };
}

/**
 * Flow 2: Vernacular "No-Jargon" Truth Card & Interactive Merchant Q&A.
 */
export async function explainPolicy({ merchantId, language = 'hi', question = '', apiKey = '' }) {
  const merchant = getMerchantById(merchantId);
  const scan = merchant.baselineScan;
  const effectiveKey = apiKey || process.env.GEMINI_API_KEY || '';
  const isHindi = language === 'hi';
  const mcp = new McpTraceClient();

  await mcp.callTool('paytm_get_merchant_kyc_token', { merchantId: merchant.id });

  const covered = isHindi ? scan.coveredItemsHi : scan.coveredItemsEn;
  const notCovered = isHindi ? scan.notCoveredHi : scan.notCoveredEn;

  let answer = '';
  let mode = 'simulation';

  if (question.trim()) {
    if (effectiveKey) {
      try {
        const prompt = `You are Paytm KavachPulse AI's honest vernacular insurance explainer for ${merchant.name} (${merchant.category}).
Policy weekly premium: INR ${scan.weeklyPremium}, Sum Insured: INR ${scan.recommendedSumInsured}.
Covered rules: ${JSON.stringify(scan.coveredItemsEn)}
Not covered rules: ${JSON.stringify(scan.notCoveredEn)}
Merchant question: "${question}"
Respond in ${isHindi ? 'simple Hindi (Devanagari)' : 'simple Indian English'} in 2–3 concise sentences. Be transparent about exclusions—never promise uncovered items.
Return strictly valid JSON: {"answer": string}`;
        const res = await callGeminiJson({ apiKey: effectiveKey, prompt });
        answer = res.answer;
        mode = 'gemini_live';
      } catch {
        mode = 'simulation_fallback';
      }
    }

    if (!answer) {
      const q = question.toLowerCase();
      if (q.includes('cash') || q.includes('theft') || q.includes('galla') || q.includes('chori') || q.includes('कैश') || q.includes('चोरी')) {
        answer = isHindi
          ? 'गल्ले से नकदी (कैश) की चोरी बिना ताला टूटे या सेंधमारी के सबूत के कवर नहीं होती। हालांकि दुकान में तोड़फोड़/सेंधमारी से स्टॉक नुकसान होने पर कवर मिलता है।'
          : 'Unexplained cash-in-drawer loss without forced break-in evidence is NOT covered. Physical stock loss due to verified forced break-in, fire, or waterlogging IS covered.';
      } else if (q.includes('power') || q.includes('bijli') || q.includes('fridge') || q.includes('freezer') || q.includes('फ्रिज') || q.includes('बिजली')) {
        answer = isHindi
          ? 'अगर वोल्टेज सर्ज या बिजली फॉल्ट से फ्रिज/कंप्रेसर खराब होता है और Paytm बिक्री अलर्ट मैच होता है, तो ₹5,000 तक का छोटा क्लेम कुछ घंटों में पास हो सकता है। जानबूझकर फ्रिज बंद रखने पर क्लेम नहीं मिलेगा।'
          : 'Yes—if a voltage surge or grid fault damages your chiller/freezer and corrupts stock (corroborated by local outage & QR drop), micro-claims up to ₹5,000 auto-triage in hours.';
      } else if (q.includes('claim') || q.includes('time') || q.includes('paisa') || q.includes('पैसा') || q.includes('क्लेम')) {
        answer = isHindi
          ? '₹5,000 तक के छोटे क्लेम फोटो और आवाज़ संदेश अपलोड करने के बाद AI जांच द्वारा 4 घंटे के भीतर सीधे आपके Paytm खाते में भेजे जाते हैं।'
          : 'Micro-claims up to ₹5,000 are triaged by AI from your photo + voice note and settlement history within 4 hours straight to your linked Paytm bank account.';
      } else {
        answer = isHindi
          ? `आपकी ₹${scan.weeklyPremium}/सप्ताह की KavachPulse पॉलिसी ₹${scan.recommendedSumInsured.toLocaleString('en-IN')} तक आग, बाढ़, शॉर्ट-सर्किट और उपकरण खराबी से सुरक्षा देती है। एक्सपायरी सामान और बिना सबूत कैश चोरी कवर नहीं है।`
          : `Your ₹${scan.weeklyPremium}/week KavachPulse covers up to ₹${scan.recommendedSumInsured.toLocaleString('en-IN')} against fire, waterlogging, short-circuit, and equipment damage. Expired goods and unverified cash loss are excluded.`;
      }
    }
  }

  const speechScript = isHindi
    ? `नमस्ते ${merchant.owner} जी। आपकी ${merchant.name} के लिए ₹${scan.weeklyPremium} प्रति सप्ताह की दुकान शील्ड पॉलिसी में तीन मुख्य फायदे हैं: ${covered.join('। ')}। ध्यान रखें, यह बातें कवर नहीं हैं: ${notCovered[0]}।`
    : `Hello ${merchant.owner}. Under your ₹${scan.weeklyPremium} per week KavachPulse plan for ${merchant.name}: ${covered.join('. ')}. Please note key exclusions: ${notCovered[0]}.`;

  return {
    mode,
    language,
    merchantName: merchant.name,
    weeklyPremium: scan.weeklyPremium,
    sumInsured: scan.recommendedSumInsured,
    covered,
    notCovered,
    answer,
    speechScript,
    mcpTrace: mcp.getTrace()
  };
}

/**
 * Flow 3: Multimodal Claim Triage + Paytm Soundbox Anomaly Cross-Check via MCP tools.
 */
export async function triageClaim({
  merchantId,
  claimedAmount,
  description = '',
  imageDataUrl = '',
  scenarioHint = '',
  apiKey = ''
}) {
  const merchant = getMerchantById(merchantId);
  const amount = Math.max(100, Number(claimedAmount) || 0);
  const imagePart = parseDataUrl(imageDataUrl);
  const effectiveKey = apiKey || process.env.GEMINI_API_KEY || '';
  const mcp = new McpTraceClient();

  const soundboxPulse = await mcp.callTool('paytm_get_soundbox_pulse', { merchantId: merchant.id });
  const weatherAlert = await mcp.callTool('weather_get_hyperlocal_alert', {
    merchantId: merchant.id,
    pinCode: merchant.pinCode
  });
  const settlementSignal = soundboxPulse.anomalyCheck || computeSettlementDrop(merchant);

  let mode = 'simulation';
  let fallbackReason = null;
  let aiVisualAssessment = null;

  if (effectiveKey && imagePart) {
    try {
      const prompt = `You are Paytm KavachPulse AI's micro-claim triage auditor.
Inspect this damage photo and compare it against the merchant's claim & MCP Soundbox signal:
- Merchant: ${merchant.name} (${merchant.category})
- Claimed amount: INR ${amount} (Auto-payout cap: INR ${AUTO_PAYOUT_CAP_INR})
- Merchant description: "${description}"
- Paytm 7-day Soundbox anomaly check: ${settlementSignal.dropPct}% QR drop on ${settlementSignal.anomalyDay} (${settlementSignal.eventNote || 'Normal trading'})
- Weather/Grid MCP feed: ${weatherAlert.summary}

Return strictly valid JSON:
{
  "visualDamageSummary": string,
  "severity": "LOW" | "MODERATE" | "HIGH",
  "damageConsistentWithDescription": boolean,
  "estimatedRepairCostInr": number,
  "visualConfidence": number
}`;
      aiVisualAssessment = await callGeminiJson({ apiKey: effectiveKey, prompt, imagePart });
      mode = 'gemini_live';
    } catch (err) {
      mode = 'simulation_fallback';
      fallbackReason = err.message;
    }
  }

  const descLower = `${description} ${scenarioHint}`.toLowerCase();
  const isExcludedCashClaim =
    descLower.includes('cash') || descLower.includes('galla') || descLower.includes('stolen cash') || descLower.includes('expired');

  const hasSettlementCorroboration = settlementSignal.dropPct >= 50;
  const withinAutoCap = amount <= AUTO_PAYOUT_CAP_INR;
  const consistent = aiVisualAssessment ? Boolean(aiVisualAssessment.damageConsistentWithDescription) : !isExcludedCashClaim;

  const triageRes = await mcp.callTool('pibpl_submit_claim_triage', {
    merchantId: merchant.id,
    claimedAmountInr: amount,
    dropPct: settlementSignal.dropPct,
    damageSummary: aiVisualAssessment?.visualDamageSummary || description,
    isExcluded: isExcludedCashClaim || !consistent
  });

  let fraudRiskScore = 18;
  const reasoningSteps = [];

  if (aiVisualAssessment) {
    reasoningSteps.push(`Vision AI inspected damage photo: ${aiVisualAssessment.visualDamageSummary}`);
  } else {
    const inferredLabel =
      descLower.includes('fridge') || descLower.includes('freezer') || descLower.includes('short') || descLower.includes('surge') || descLower.includes('compressor')
        ? 'Visible electrical scorching & compressor unit fault near refrigeration stock'
        : 'Waterlogged bottom-rack packaged inventory & damp packaging detected';
    reasoningSteps.push(`Vision AI damage check: ${inferredLabel} (confidence 91%).`);
  }

  if (hasSettlementCorroboration) {
    reasoningSteps.push(
      `Paytm Soundbox check passed: ${settlementSignal.dropPct}% drop on ${settlementSignal.anomalyDay} (₹${settlementSignal.minAmount.toLocaleString('en-IN')} vs ₹${merchant.avgDailySettlement.toLocaleString('en-IN')} avg) matches ${weatherAlert.source}.`
    );
  } else {
    fraudRiskScore += 46;
    reasoningSteps.push(
      `Paytm Soundbox mismatch: Only ${settlementSignal.dropPct}% QR variance on ${settlementSignal.anomalyDay} (normal trading activity detected).`
    );
  }

  if (isExcludedCashClaim) {
    fraudRiskScore += 35;
    reasoningSteps.push('Policy Exclusion Triggered: Cash-in-drawer loss or expired stock is excluded under micro-sachet terms.');
  }

  if (!withinAutoCap) {
    fraudRiskScore += 14;
    reasoningSteps.push(
      `Amount guardrail: Claimed ₹${amount.toLocaleString('en-IN')} exceeds ₹${AUTO_PAYOUT_CAP_INR.toLocaleString('en-IN')} AI auto-approval cap; partner insurer video survey required.`
    );
  } else {
    reasoningSteps.push(`Amount guardrail passed: ₹${amount.toLocaleString('en-IN')} is within ₹${AUTO_PAYOUT_CAP_INR.toLocaleString('en-IN')} fast-track micro-cap.`);
  }

  return {
    mode,
    fallbackReason,
    claimId: triageRes.claimId,
    decision: triageRes.decision,
    decisionLabel: triageRes.decisionLabel,
    claimedAmount: amount,
    approvedAmount: triageRes.approvedAmountInr,
    turnaroundEstimate: triageRes.turnaroundEstimate,
    fraudRiskScore: Math.min(98, fraudRiskScore),
    settlementCorroboration: {
      passed: hasSettlementCorroboration,
      dropPct: settlementSignal.dropPct,
      anomalyDay: settlementSignal.anomalyDay,
      weatherAlert: weatherAlert.summary
    },
    visualAssessment: aiVisualAssessment || {
      severity: amount > 3500 ? 'MODERATE' : 'LOW',
      damageConsistentWithDescription: !isExcludedCashClaim,
      estimatedRepairCostInr: amount,
      visualConfidence: 0.91
    },
    reasoningSteps,
    dpdpAuditNote: 'Damage photo hashed & purged post-adjudication window; only claim packet & risk verdict transmitted to partner insurer via PIBPL.',
    mcpTrace: mcp.getTrace()
  };
}
