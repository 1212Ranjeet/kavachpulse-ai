const state = {
  merchants: [],
  activeMerchant: null,
  activePage: 'prototype',
  shopImageDataUrl: '',
  shopHint: '',
  claimImageDataUrl: '',
  claimScenarioHint: '',
  language: 'en',
  policyActiveMap: {},
  geminiKey: sessionStorage.getItem('ptm_gemini_key') || '',
  lastSpeechText: '',
  diTimer: null,
  tourAbort: null
};

const ROUTE_TO_PAGE = {
  '/': 'prototype',
  '/architecture': 'architecture',
  '/compliance': 'compliance',
  '/pilot': 'pilot'
};

const PAGE_TO_ROUTE = {
  prototype: '/',
  architecture: '/architecture',
  compliance: '/compliance',
  pilot: '/pilot'
};

const PIPELINE_DETAILS = {
  ingest: {
    title: 'Stage 01 — Shop Photos + Paytm Soundbox Signal',
    summary: 'Captures 3 quick shop images via Paytm for Business and joins them with verified merchant KYC, MCC, and 30-day QR/Soundbox settlement stability.',
    inputs: '3 shop photos, MCC, Pin code, 30d settlement band',
    aiJob: 'Extracts visual context & checks merchant trading continuity without paper forms',
    withoutAi: 'Requires manual KYC/shop verification forms and drop-heavy agent visits'
  },
  vision: {
    title: 'Stage 02 — Zero-Surveyor Vision Underwriter (<60s)',
    summary: 'Multimodal Vision AI identifies racks, chillers, deep freezers, and Paytm Soundbox hardware to estimate inventory exposure and price a ₹49/wk sachet.',
    inputs: 'Shop image features + hyperlocal IMD flood/outage risk',
    aiJob: 'Replaces ₹1,500+ physical surveyor inspection with automated asset & risk scoring',
    withoutAi: 'Surveyor cost exceeds annual micro-premium—making ₹49/wk policies impossible'
  },
  voice: {
    title: 'Stage 03 — Vernacular No-Jargon Truth Card & Voice Q&A',
    summary: 'Translates dense insurer PDFs into 3 Hindi or English audio bullets anchored to the merchant’s actual scanned assets and answers tough exclusions honestly.',
    inputs: 'Insurer policy rules + detected assets + Hindi/English query',
    aiJob: 'Generates plain-language Covered/Excluded rules playable directly on AI Soundbox',
    withoutAi: 'Shopkeepers ignore 30-page English contracts and distrust hidden claim rejections'
  },
  claims: {
    title: 'Stage 04 — Multimodal Claim Triage + Soundbox Fraud Check',
    summary: 'Validates damage photos against Paytm QR/Soundbox volume drops and IMD alerts to auto-approve claims ≤ ₹5,000 in hours while escalating anomalies.',
    inputs: 'Damage photo + claim description + 7d QR settlement drop %',
    aiJob: 'Verifies damage consistency & catches uncorroborated disaster claims automatically',
    withoutAi: 'Manual claim adjustment costs ₹600+ per ticket and takes weeks for tiny payouts'
  }
};

const els = {
  merchantControlGroup: document.getElementById('merchantControlGroup'),
  merchantSelect: document.getElementById('merchantSelect'),
  modeBadge: document.getElementById('modeBadge'),
  modeBadgeText: document.getElementById('modeBadgeText'),
  autoTourBtn: document.getElementById('autoTourBtn'),
  keyToggleBtn: document.getElementById('keyToggleBtn'),
  keyDrawer: document.getElementById('keyDrawer'),
  geminiKeyInput: document.getElementById('geminiKeyInput'),
  saveKeyBtn: document.getElementById('saveKeyBtn'),
  clearKeyBtn: document.getElementById('clearKeyBtn'),
  phoneMerchantName: document.getElementById('phoneMerchantName'),
  phoneMerchantMetaText: document.getElementById('phoneMerchantMetaText'),
  dynamicIsland: document.getElementById('dynamicIsland'),
  diLiveDot: document.getElementById('diLiveDot'),
  diLiveText: document.getElementById('diLiveText'),
  stormNudgeBanner: document.getElementById('stormNudgeBanner'),
  dismissStormBtn: document.getElementById('dismissStormBtn'),
  stormNudgeCopy: document.getElementById('stormNudgeCopy'),
  stormQuickActivateBtn: document.getElementById('stormQuickActivateBtn'),
  triggerStormBtn: document.getElementById('triggerStormBtn'),
  soundboxLiveBanner: document.getElementById('soundboxLiveBanner'),
  removeAiToggle: document.getElementById('removeAiToggle'),
  noAiCollapseBox: document.getElementById('noAiCollapseBox'),
  underwriteDetails: document.getElementById('underwriteDetails'),
  riskGaugeArc: document.getElementById('riskGaugeArc'),
  gaugeScoreNum: document.getElementById('gaugeScoreNum'),
  breakdownPlaceholder: document.getElementById('breakdownPlaceholder'),
  shieldStatusPill: document.getElementById('shieldStatusPill'),
  todayCollection: document.getElementById('todayCollection'),
  todayTxns: document.getElementById('todayTxns'),
  weeklyQuotePill: document.getElementById('weeklyQuotePill'),
  shopPreviewImg: document.getElementById('shopPreviewImg'),
  scanBeam: document.getElementById('scanBeam'),
  shopSampleTag: document.getElementById('shopSampleTag'),
  shopFileInput: document.getElementById('shopFileInput'),
  runScanBtn: document.getElementById('runScanBtn'),
  scanErrorBox: document.getElementById('scanErrorBox'),
  quoteResultCard: document.getElementById('quoteResultCard'),
  quoteSumInsured: document.getElementById('quoteSumInsured'),
  quotePremium: document.getElementById('quotePremium'),
  quoteDaily: document.getElementById('quoteDaily'),
  quoteAssetsChips: document.getElementById('quoteAssetsChips'),
  activatePolicyBtn: document.getElementById('activatePolicyBtn'),
  activationReceipt: document.getElementById('activationReceipt'),
  speakBtn: document.getElementById('speakBtn'),
  speakBtnLabel: document.getElementById('speakBtnLabel'),
  coveredList: document.getElementById('coveredList'),
  notCoveredList: document.getElementById('notCoveredList'),
  questionInput: document.getElementById('questionInput'),
  askBtn: document.getElementById('askBtn'),
  qaAnswerBox: document.getElementById('qaAnswerBox'),
  claimPreviewImg: document.getElementById('claimPreviewImg'),
  claimFileInput: document.getElementById('claimFileInput'),
  claimAmountInput: document.getElementById('claimAmountInput'),
  claimDescInput: document.getElementById('claimDescInput'),
  submitClaimBtn: document.getElementById('submitClaimBtn'),
  claimResultCard: document.getElementById('claimResultCard'),
  claimDecisionBadge: document.getElementById('claimDecisionBadge'),
  claimIdText: document.getElementById('claimIdText'),
  claimPayoutText: document.getElementById('claimPayoutText'),
  claimTurnaroundText: document.getElementById('claimTurnaroundText'),
  weatherSummary: document.getElementById('weatherSummary'),
  weatherBadge: document.getElementById('weatherBadge'),
  settlementChart: document.getElementById('settlementChart'),
  anomalyCaption: document.getElementById('anomalyCaption'),
  engineStatusSub: document.getElementById('engineStatusSub'),
  latencyBadge: document.getElementById('latencyBadge'),
  statExposure: document.getElementById('statExposure'),
  statRisk: document.getElementById('statRisk'),
  stat64vb: document.getElementById('stat64vb'),
  assetTableWrap: document.getElementById('assetTableWrap'),
  claimAuditWrap: document.getElementById('claimAuditWrap'),
  dpdpInsideList: document.getElementById('dpdpInsideList'),
  dpdpSharedRows: document.getElementById('dpdpSharedRows'),
  pipeDetailCard: document.getElementById('pipeDetailCard'),
  econPremSlider: document.getElementById('econPremSlider'),
  econShopsSlider: document.getElementById('econShopsSlider'),
  econPremVal: document.getElementById('econPremVal'),
  econShopsVal: document.getElementById('econShopsVal'),
  econGwpVal: document.getElementById('econGwpVal'),
  econRevVal: document.getElementById('econRevVal'),
  tradCostLbl: document.getElementById('tradCostLbl'),
  aiCostLbl: document.getElementById('aiCostLbl'),
  econVerdictBox: document.getElementById('econVerdictBox'),
  simulateDpdpBtn: document.getElementById('simulateDpdpBtn'),
  fwGateBadge: document.getElementById('fwGateBadge'),
  pilotOptIn: document.getElementById('pilotOptIn'),
  pilotRetention: document.getElementById('pilotRetention'),
  pilotLossRatio: document.getElementById('pilotLossRatio'),
  pilotOptInVal: document.getElementById('pilotOptInVal'),
  pilotRetentionVal: document.getElementById('pilotRetentionVal'),
  pilotLossRatioVal: document.getElementById('pilotLossRatioVal'),
  pilotVerdictPill: document.getElementById('pilotVerdictPill'),
  pilotVerdictBox: document.getElementById('pilotVerdictBox')
};

function formatInr(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const RISK_BAND_LABELS = {
  LOW: 'Low',
  LOW_MODERATE: 'Low–Moderate',
  MODERATE: 'Moderate',
  ELEVATED: 'Elevated',
  HIGH: 'High'
};

const DECISION_LABELS = {
  AUTO_APPROVED: 'Auto-Approved',
  VIDEO_SURVEYOR_ESCALATION: 'Video Survey Required',
  EXCLUSION_REVIEW: 'Exclusion Review'
};

function formatRiskBand(band) {
  if (!band) return '—';
  if (RISK_BAND_LABELS[band]) return RISK_BAND_LABELS[band];
  return String(band)
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDecisionLabel(decision) {
  return DECISION_LABELS[decision] || formatRiskBand(decision);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function showDynamicIsland(message, tone = 'cyan', durationMs = 3400) {
  if (state.diTimer) clearTimeout(state.diTimer);
  els.dynamicIsland.className = `dynamic-island expanded tone-${tone}`;
  els.diLiveDot.classList.remove('hidden');
  els.diLiveText.classList.remove('hidden');
  els.diLiveText.textContent = message;

  if (durationMs > 0) {
    state.diTimer = setTimeout(() => {
      els.dynamicIsland.className = 'dynamic-island';
      els.diLiveDot.classList.add('hidden');
      els.diLiveText.classList.add('hidden');
    }, durationMs);
  }
}

function updateRiskGauge(score) {
  const circumference = 276.46;
  if (score === null || score === undefined) {
    els.riskGaugeArc.style.strokeDashoffset = circumference;
    els.riskGaugeArc.style.stroke = '#cbd5e1';
    els.gaugeScoreNum.textContent = '—';
    return;
  }
  const clamped = Math.max(0, Math.min(100, Number(score)));
  const offset = circumference * (1 - clamped / 100);
  els.riskGaugeArc.style.strokeDashoffset = offset.toFixed(2);
  els.riskGaugeArc.style.stroke = clamped <= 45 ? '#00baf2' : clamped <= 69 ? '#f59e0b' : '#ef4444';
  els.gaugeScoreNum.textContent = String(clamped);
}

function navigateToPage(pageName, pushHistory = true) {
  const validPage = PAGE_TO_ROUTE[pageName] ? pageName : 'prototype';
  state.activePage = validPage;

  document.querySelectorAll('.app-page').forEach((pageEl) => {
    pageEl.classList.toggle('active', pageEl.id === `page-${validPage}`);
  });

  document.querySelectorAll('.nav-pill').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.page === validPage);
  });

  els.merchantControlGroup.classList.toggle('hidden', validPage !== 'prototype');

  if (pushHistory) {
    const targetPath = PAGE_TO_ROUTE[validPage];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ page: validPage }, '', targetPath);
    }
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateModeBadge(mode) {
  if (mode === 'gemini_live' || state.geminiKey) {
    els.modeBadgeText.textContent = mode === 'gemini_live' ? 'Gemini Live' : 'Key Ready';
    els.modeBadge.className = 'mode-badge live';
  } else if (mode === 'simulation_fallback') {
    els.modeBadgeText.textContent = 'Fallback Sim';
    els.modeBadge.className = 'mode-badge sim';
  } else {
    els.modeBadgeText.textContent = 'Simulation';
    els.modeBadge.className = 'mode-badge sim';
  }
}

async function fetchAsDataUrl(url) {
  const res = await fetch(url);
  const blob = await res.blob();
  return await new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

function apiHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (state.geminiKey) headers['x-gemini-api-key'] = state.geminiKey;
  return headers;
}

function switchTab(tabName) {
  document.querySelectorAll('.phone-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });
}

function renderDpdpSection(merchant, sumInsured, weeklyPremium, riskBand) {
  const kept = [
    'Raw customer UPI VPA & payer phone numbers',
    'Individual item-level billing & daily ledger',
    'Original shop photos (auto-purged after 30d window)'
  ];
  els.dpdpInsideList.innerHTML = kept.map((item) => `<li>${escapeHtml(item)}</li>`).join('');

  const rows = [
    ['Broker', 'PIBPL (IRDA/DB 795/19)'],
    ['KYC Token', `Verified • ${merchant.kycToken}`],
    ['MCC / Pin', `${merchant.mcc} • ${merchant.pinCode}`],
    ['Risk Band', formatRiskBand(riskBand)],
    ['Cover', `${formatInr(sumInsured)} • ${formatInr(weeklyPremium)}/wk`],
    ['Sec. 64VB', 'Pre-paid weekly holdback']
  ];
  els.dpdpSharedRows.innerHTML = rows
    .map(
      ([label, val]) => `
      <div class="dpdp-kv-row">
        <span class="dpdp-kv-label">${escapeHtml(label)}</span>
        <span class="dpdp-kv-val">${escapeHtml(val)}</span>
      </div>`
    )
    .join('');
}

function renderSettlementChart(merchant) {
  const history = merchant.settlementHistory7d || [];
  const maxVal = Math.max(...history.map((d) => d.amount), 1);

  els.weatherSummary.textContent = `${merchant.weatherAlert.source}: ${merchant.weatherAlert.summary}`;
  els.weatherBadge.textContent = `${formatRiskBand(merchant.weatherAlert.level)} Alert`;

  const w = 420;
  const h = 132;
  const padTop = 22;
  const padBottom = 22;
  const plotH = h - padTop - padBottom;
  const colW = w / Math.max(history.length, 1);
  const avgY = padTop + plotH * (1 - merchant.avgDailySettlement / maxVal);

  const barsSvg = history
    .map((d, idx) => {
      const barH = Math.max(10, (d.amount / maxVal) * plotH);
      const x = idx * colW + colW * 0.22;
      const bw = colW * 0.56;
      const y = padTop + plotH - barH;
      const isAnomaly = d.amount < merchant.avgDailySettlement * 0.5;
      const fill = isAnomaly ? 'url(#anomalyGrad)' : 'url(#paytmBarGrad)';
      const cx = idx * colW + colW / 2;
      return `
        <g>
          <title>${escapeHtml(d.day)}: ${formatInr(d.amount)} (${d.txns} txns)</title>
          <text x="${cx}" y="${y - 5}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${isAnomaly ? '#dc2626' : '#475569'}">${escapeHtml(formatInr(d.amount))}</text>
          <rect x="${x}" y="${y}" width="${bw}" height="${barH}" rx="5" fill="${fill}"></rect>
          <text x="${cx}" y="${h - 6}" text-anchor="middle" font-size="10" font-weight="700" fill="${isAnomaly ? '#dc2626' : '#0f172a'}">${escapeHtml(d.day)}</text>
        </g>
      `;
    })
    .join('');

  els.settlementChart.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="7-day Paytm Soundbox collections">
      <defs>
        <linearGradient id="paytmBarGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#00baf2"/>
          <stop offset="100%" stop-color="#003d99"/>
        </linearGradient>
        <linearGradient id="anomalyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fb923c"/>
          <stop offset="100%" stop-color="#dc2626"/>
        </linearGradient>
      </defs>
      <line x1="8" y1="${avgY.toFixed(1)}" x2="${w - 8}" y2="${avgY.toFixed(1)}" stroke="#94a3b8" stroke-dasharray="4 4" stroke-width="1"/>
      <text x="${w - 10}" y="${Math.max(11, avgY - 4).toFixed(1)}" text-anchor="end" font-size="8.5" font-weight="700" fill="#64748b">Avg ${escapeHtml(formatInr(merchant.avgDailySettlement))}</text>
      ${barsSvg}
    </svg>
  `;

  const dip = history.find((d) => d.amount < merchant.avgDailySettlement * 0.5);
  if (dip) {
    const dropPct = Math.round((1 - dip.amount / merchant.avgDailySettlement) * 100);
    els.anomalyCaption.textContent = `Soundbox Anomaly: ${dip.day} dropped ${dropPct}% (${formatInr(dip.amount)} vs ${formatInr(merchant.avgDailySettlement)} avg) — usable to corroborate outage/storm claims.`;
  } else {
    els.anomalyCaption.textContent = `Soundbox Signal: Steady daily trading (~${formatInr(merchant.avgDailySettlement)}/day, no outage dip) — flags uncorroborated disaster claims.`;
  }
}

function renderMerchantHeader(merchant) {
  els.phoneMerchantName.textContent = merchant.name;
  els.phoneMerchantMetaText.textContent = `${merchant.city} • ${merchant.device}`;
  els.todayCollection.textContent = formatInr(merchant.todaySettlement);
  els.todayTxns.textContent = `${merchant.totalTxnsToday} txns`;
  els.weeklyQuotePill.textContent = `${formatInr(merchant.baselineScan.weeklyPremium)} / wk`;

  const isActive = Boolean(state.policyActiveMap[merchant.id]);
  els.shieldStatusPill.textContent = isActive ? 'Shield Active' : 'Uninsured';
  els.shieldStatusPill.className = `shield-pill ${isActive ? 'active' : 'inactive'}`;
  els.activatePolicyBtn.textContent = isActive
    ? '✓ KavachPulse Active (₹' + merchant.baselineScan.weeklyPremium + '/wk)'
    : '1-Tap Activate via Weekly Settlement';
  els.activatePolicyBtn.classList.toggle('activated', isActive);
  els.activationReceipt.classList.toggle('hidden', !isActive);
}

function highlightShopSampleBtn(samplePath) {
  document.querySelectorAll('[data-sample-shop]').forEach((btn) => {
    btn.classList.toggle('active-chip', btn.dataset.sampleShop === samplePath);
  });
}

async function selectMerchant(merchantId) {
  const merchant = state.merchants.find((m) => m.id === merchantId) || state.merchants[0];
  state.activeMerchant = merchant;
  renderMerchantHeader(merchant);
  renderSettlementChart(merchant);

  els.shopPreviewImg.src = merchant.defaultSampleShop;
  els.shopSampleTag.textContent = 'Sample Shop Photo';
  state.shopHint = merchant.defaultSampleShop;
  highlightShopSampleBtn(merchant.defaultSampleShop);
  state.shopImageDataUrl = await fetchAsDataUrl(merchant.defaultSampleShop);

  els.claimPreviewImg.src = merchant.defaultSampleClaim;
  els.claimDescInput.value = merchant.defaultClaimDesc || '';
  state.claimScenarioHint = merchant.defaultSampleClaim;
  state.claimImageDataUrl = await fetchAsDataUrl(merchant.defaultSampleClaim);

  els.questionInput.value = '';
  els.scanErrorBox.classList.add('hidden');
  els.stormNudgeBanner.classList.add('hidden');
  els.soundboxLiveBanner.classList.add('hidden');
  els.removeAiToggle.checked = false;
  els.noAiCollapseBox.classList.add('hidden');
  els.underwriteDetails.classList.remove('hidden');
  els.runScanBtn.disabled = false;
  els.runScanBtn.textContent = 'Scan Shop & Generate Quote';
  els.quoteResultCard.classList.add('hidden');
  els.claimResultCard.classList.add('hidden');
  els.qaAnswerBox.classList.add('hidden');
  els.claimAuditWrap.classList.add('hidden');
  els.assetTableWrap.classList.add('hidden');
  els.breakdownPlaceholder.classList.remove('hidden');

  els.engineStatusSub.textContent = 'Tap "Scan Shop" on the phone to run Vision AI.';
  els.latencyBadge.textContent = 'Ready';
  els.statExposure.textContent = 'Pending';
  els.statRisk.textContent = 'Pending';
  els.stat64vb.textContent = `₹${merchant.baselineScan.weeklyPremium}/wk`;
  updateRiskGauge(null);

  renderDpdpSection(
    merchant,
    merchant.baselineScan.recommendedSumInsured,
    merchant.baselineScan.weeklyPremium,
    merchant.baselineScan.riskBand
  );

  await loadTruthCard();
}

async function runUnderwriteFlow() {
  if (!state.activeMerchant) return;
  els.scanErrorBox.classList.add('hidden');
  els.quoteResultCard.classList.add('hidden');
  els.scanBeam.classList.remove('hidden');
  els.runScanBtn.disabled = true;
  els.runScanBtn.textContent = 'Scanning Shop with AI...';
  els.engineStatusSub.textContent = 'Running Vision AI asset scan + Paytm settlement check...';
  els.latencyBadge.textContent = 'Scanning...';
  showDynamicIsland('Vision AI Scanning...', 'cyan', 0);

  try {
    const [res] = await Promise.all([
      fetch('/api/underwrite', {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify({
          merchantId: state.activeMerchant.id,
          imageDataUrl: state.shopImageDataUrl,
          shopHint: state.shopHint
        })
      }),
      sleep(550)
    ]);

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Underwriting scan failed');
    }
    updateModeBadge(data.mode);

    const u = data.underwriting;
    els.quoteResultCard.classList.remove('hidden');
    els.quoteSumInsured.textContent = formatInr(u.recommendedSumInsured);
    els.quotePremium.textContent = formatInr(u.weeklyPremium);
    els.quoteDaily.textContent = `~${formatInr(u.dailyEquivalent)}/day holdback`;
    els.weeklyQuotePill.textContent = `${formatInr(u.weeklyPremium)} / wk`;
    els.quoteAssetsChips.innerHTML = u.detectedAssets
      .map((a) => `<span class="asset-chip">${escapeHtml(a.name)} (${Math.round(a.confidence * 100)}%)</span>`)
      .join('');

    els.engineStatusSub.textContent = u.underwriterSummary;
    els.latencyBadge.textContent = `${u.scanLatencyMs} ms`;
    els.statExposure.textContent = formatInr(u.estimatedExposure);
    els.statRisk.textContent = formatRiskBand(u.riskBand);
    els.stat64vb.textContent = `₹${data.section64VB.trancheAmountInr}/wk Pre-Paid`;
    updateRiskGauge(u.riskScore);

    els.breakdownPlaceholder.classList.add('hidden');
    els.claimAuditWrap.classList.add('hidden');
    els.assetTableWrap.classList.remove('hidden');
    els.assetTableWrap.innerHTML =
      '<strong>AI-Detected Shop Assets (Zero Field Surveyor):</strong><div class="asset-bars-grid">' +
      u.detectedAssets
        .map((a) => {
          const pct = Math.round(a.confidence * 100);
          return `
            <div class="asset-bar-card">
              <div class="asset-bar-top">
                <span>${escapeHtml(a.name)}</span>
                <strong>${formatInr(a.estValue)} • ${pct}%</strong>
              </div>
              <div class="conf-track"><div class="conf-fill" style="width:${pct}%"></div></div>
            </div>`;
        })
        .join('') +
      '</div>';

    renderDpdpSection(
      state.activeMerchant,
      u.recommendedSumInsured,
      u.weeklyPremium,
      u.riskBand
    );

    els.quoteResultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    showDynamicIsland(`${formatInr(u.recommendedSumInsured)} • ${formatInr(u.weeklyPremium)}/wk`, 'cyan', 3400);
  } catch (err) {
    els.scanErrorBox.textContent = err.message || 'Could not complete scan. Please try again.';
    els.scanErrorBox.classList.remove('hidden');
    els.latencyBadge.textContent = 'Error';
    showDynamicIsland('Scan Failed', 'amber', 2500);
  } finally {
    els.scanBeam.classList.add('hidden');
    if (!els.removeAiToggle.checked) {
      els.runScanBtn.disabled = false;
      els.runScanBtn.textContent = 'Scan Shop & Generate Quote';
    }
  }
}

async function loadTruthCard(question = '') {
  if (!state.activeMerchant) return;
  const res = await fetch('/api/explain', {
    method: 'POST',
    headers: apiHeaders(),
    body: JSON.stringify({
      merchantId: state.activeMerchant.id,
      language: state.language,
      question
    })
  });
  const data = await res.json();
  if (!res.ok) return;
  updateModeBadge(data.mode);

  els.coveredList.innerHTML = data.covered.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  els.notCoveredList.innerHTML = data.notCovered.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  state.lastSpeechText = data.speechScript;

  if (data.answer) {
    els.qaAnswerBox.classList.remove('hidden');
    els.qaAnswerBox.textContent = data.answer;
  }
}

function speakTruthCard() {
  if (!('speechSynthesis' in window) || !state.lastSpeechText) {
    alert(state.lastSpeechText || 'Speech not supported in this browser.');
    return;
  }
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    els.speakBtnLabel.textContent = '🔊 Listen on AI Soundbox';
    els.speakBtn.classList.remove('is-speaking');
    return;
  }
  const utter = new SpeechSynthesisUtterance(state.lastSpeechText);
  utter.lang = state.language === 'hi' ? 'hi-IN' : 'en-IN';
  utter.rate = 0.96;
  utter.onend = () => {
    els.speakBtnLabel.textContent = '🔊 Listen on AI Soundbox';
    els.speakBtn.classList.remove('is-speaking');
  };
  els.speakBtnLabel.textContent = '⏹ Stop Soundbox Audio';
  els.speakBtn.classList.add('is-speaking');
  window.speechSynthesis.speak(utter);
}

async function runClaimFlow() {
  if (!state.activeMerchant) return;
  els.submitClaimBtn.disabled = true;
  els.submitClaimBtn.textContent = 'Running AI + Soundbox Audit...';

  try {
    const res = await fetch('/api/claim', {
      method: 'POST',
      headers: apiHeaders(),
      body: JSON.stringify({
        merchantId: state.activeMerchant.id,
        claimedAmount: Number(els.claimAmountInput.value),
        description: els.claimDescInput.value,
        imageDataUrl: state.claimImageDataUrl,
        scenarioHint: state.claimScenarioHint
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Claim triage failed');
    }
    updateModeBadge(data.mode);

    els.claimResultCard.classList.remove('hidden');
    els.claimIdText.textContent = data.claimId;
    els.claimPayoutText.textContent = data.approvedAmount > 0 ? formatInr(data.approvedAmount) : 'Pending Review';
    els.claimTurnaroundText.textContent = `ETA: ${data.turnaroundEstimate}`;

    els.claimDecisionBadge.textContent = data.decisionLabel;
    if (data.decision === 'AUTO_APPROVED') {
      els.claimDecisionBadge.className = 'decision-badge approved';
    } else if (data.decision === 'VIDEO_SURVEYOR_ESCALATION') {
      els.claimDecisionBadge.className = 'decision-badge escalated';
    } else {
      els.claimDecisionBadge.className = 'decision-badge rejected';
    }

    els.engineStatusSub.textContent = `Claim ${data.claimId} audited: Fraud Risk Score ${data.fraudRiskScore}/100`;
    els.latencyBadge.textContent = formatDecisionLabel(data.decision);
    updateRiskGauge(data.fraudRiskScore);

    els.breakdownPlaceholder.classList.add('hidden');
    els.assetTableWrap.classList.add('hidden');
    els.claimAuditWrap.classList.remove('hidden');
    els.claimAuditWrap.innerHTML =
      `<strong>AI Claim Triage Trail (Fraud Risk Score: ${data.fraudRiskScore}/100):</strong>` +
      data.reasoningSteps.map((s) => `<div class="audit-step">${escapeHtml(s)}</div>`).join('') +
      `<p class="micro-consent" style="text-align:left;margin-top:6px;">${escapeHtml(data.dpdpAuditNote)}</p>`;

    els.claimResultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (data.decision === 'AUTO_APPROVED') {
      showDynamicIsland(`${formatInr(data.approvedAmount)} Auto-Approved`, 'green', 3800);
    } else {
      showDynamicIsland('Video Survey Required', 'amber', 3800);
    }
  } finally {
    els.submitClaimBtn.disabled = false;
    els.submitClaimBtn.textContent = 'Submit & Run AI Triage';
  }
}

/* ==================== AUTO-TOUR GUIDED WALKTHROUGH ==================== */
async function runAutoTour() {
  if (state.tourAbort) {
    state.tourAbort.aborted = true;
    state.tourAbort = null;
    els.autoTourBtn.classList.remove('running');
    els.autoTourBtn.textContent = '▶ Auto-Tour';
    return;
  }

  const token = { aborted: false };
  state.tourAbort = token;
  els.autoTourBtn.classList.add('running');
  els.autoTourBtn.textContent = '⏹ Stop Tour';

  try {
    navigateToPage('prototype');
    els.merchantSelect.value = 'sharma-kirana';
    await selectMerchant('sharma-kirana');
    switchTab('scan');
    if (token.aborted) return;

    await sleep(500);
    await runUnderwriteFlow();
    if (token.aborted) return;

    await sleep(1100);
    state.policyActiveMap['sharma-kirana'] = true;
    renderMerchantHeader(state.activeMerchant);
    showDynamicIsland('Shield Active • ₹49/wk', 'green', 2600);
    if (token.aborted) return;

    await sleep(1200);
    switchTab('truth');
    els.questionInput.value = 'Cash stolen from drawer?';
    await loadTruthCard('Cash stolen from drawer?');
    if (token.aborted) return;

    await sleep(1600);
    switchTab('claim');
    els.claimAmountInput.value = '3800';
    await runClaimFlow();
    if (token.aborted) return;

    await sleep(1700);
    els.merchantSelect.value = 'gupta-dairy';
    await selectMerchant('gupta-dairy');
    switchTab('claim');
    await runClaimFlow();
  } finally {
    state.tourAbort = null;
    els.autoTourBtn.classList.remove('running');
    els.autoTourBtn.textContent = '▶ Auto-Tour';
  }
}

/* ==================== PAGE 2, 3, 4 LOGIC ==================== */
function renderPipelineStage(stageKey) {
  const info = PIPELINE_DETAILS[stageKey] || PIPELINE_DETAILS.ingest;
  document.querySelectorAll('.pipe-node').forEach((node) => {
    node.classList.toggle('active', node.dataset.pipe === stageKey);
  });
  els.pipeDetailCard.innerHTML = `
    <h3>${escapeHtml(info.title)}</h3>
    <p style="font-size:12.5px;color:var(--muted);">${escapeHtml(info.summary)}</p>
    <div class="pipe-detail-grid">
      <div class="pipe-detail-mini"><strong>Inputs</strong>${escapeHtml(info.inputs)}</div>
      <div class="pipe-detail-mini"><strong>Core AI Job</strong>${escapeHtml(info.aiJob)}</div>
      <div class="pipe-detail-mini"><strong>If AI Removed</strong>${escapeHtml(info.withoutAi)}</div>
    </div>
  `;
}

function updateEconomicsCalculator() {
  const weekly = Number(els.econPremSlider.value) || 49;
  const shops = Number(els.econShopsSlider.value) || 10000;
  const annualPerShop = weekly * 52;
  const gwpInr = annualPerShop * shops;
  const gwpCrore = (gwpInr / 1e7).toFixed(2);
  const brokingRevLakhs = ((gwpInr * 0.18) / 1e5).toFixed(1);
  const aiOpsPct = ((18 / annualPerShop) * 100).toFixed(1);

  els.econPremVal.textContent = `₹${weekly} / week`;
  els.econShopsVal.textContent = `${shops.toLocaleString('en-IN')} shops`;
  els.econGwpVal.textContent = `₹${gwpCrore} Cr`;
  els.econRevVal.textContent = `₹${brokingRevLakhs} L`;
  els.tradCostLbl.textContent = `₹2,100 ops vs ₹${annualPerShop.toLocaleString('en-IN')}/yr premium`;
  els.aiCostLbl.textContent = `₹18 / yr (~${aiOpsPct}% of premium)`;
  els.econVerdictBox.textContent = `At ₹${weekly}/week across ${shops.toLocaleString('en-IN')} Paytm merchants, traditional field inspection + manual claims wipes out ~${Math.round((2100 / annualPerShop) * 100)}% of Year-1 premium, whereas KavachPulse AI keeps underwriting + triage cost under ${aiOpsPct}%.`;
}

async function simulateDpdpFirewall() {
  els.simulateDpdpBtn.disabled = true;
  els.fwGateBadge.classList.add('scanning');
  els.fwGateBadge.textContent = 'Enforcing DPDP Sec. 6...';

  const items = Array.from(document.querySelectorAll('.fw-item'));
  for (const item of items) {
    item.classList.add('flash');
    await sleep(160);
    item.classList.remove('flash');
  }

  els.fwGateBadge.classList.remove('scanning');
  els.fwGateBadge.textContent = '3 PII Blocked • 3 Verified';
  els.simulateDpdpBtn.disabled = false;
}

function updatePilotEvaluator() {
  const optIn = Number(els.pilotOptIn.value);
  const retention = Number(els.pilotRetention.value);
  const lossRatio = Number(els.pilotLossRatio.value);

  els.pilotOptInVal.textContent = `${optIn}%`;
  els.pilotRetentionVal.textContent = `${retention}%`;
  els.pilotLossRatioVal.textContent = `${lossRatio}%`;

  if (optIn < 3 || retention < 45 || lossRatio > 85) {
    els.pilotVerdictPill.textContent = 'KILL GATE TRIGGERED';
    els.pilotVerdictBox.className = 'pilot-verdict-box kill';
    els.pilotVerdictBox.textContent = `Stop & Pivot: Opt-in (${optIn}%), Week-4 retention (${retention}%), or Loss Ratio (${lossRatio}%) breached kill thresholds (<3% opt-in, <45% retention, or >85% loss ratio). Re-price sachet before scaling.`;
  } else if (optIn >= 8 && retention >= 70 && lossRatio <= 65) {
    els.pilotVerdictPill.textContent = 'PROVEN — SCALE TO 300K';
    els.pilotVerdictBox.className = 'pilot-verdict-box pass';
    els.pilotVerdictBox.textContent = `Green Light: ${optIn}% opt-in, ${retention}% Week-4 paid retention, and ${lossRatio}% loss ratio beat all pilot targets. Ready for national rollout across Paytm's Soundbox base.`;
  } else {
    els.pilotVerdictPill.textContent = 'ITERATE COHORT';
    els.pilotVerdictBox.className = 'pilot-verdict-box warn';
    els.pilotVerdictBox.textContent = `Borderline Signal: Above kill floor but below scale bar (≥8% opt-in, ≥70% retention, ≤65% loss ratio). Refine Hindi nudges or weekly peril pricing for 2 more weeks.`;
  }
}

function bindEvents() {
  document.querySelectorAll('.nav-pill').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigateToPage(link.dataset.page);
    });
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => navigateToPage(btn.dataset.goto));
  });

  window.addEventListener('popstate', () => {
    const page = ROUTE_TO_PAGE[window.location.pathname] || 'prototype';
    navigateToPage(page, false);
  });

  document.querySelectorAll('.phone-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  els.autoTourBtn.addEventListener('click', runAutoTour);
  els.merchantSelect.addEventListener('change', (e) => selectMerchant(e.target.value));

  els.keyToggleBtn.addEventListener('click', () => {
    els.keyDrawer.classList.toggle('hidden');
    els.geminiKeyInput.value = state.geminiKey;
  });

  els.saveKeyBtn.addEventListener('click', () => {
    state.geminiKey = els.geminiKeyInput.value.trim();
    if (state.geminiKey) {
      sessionStorage.setItem('ptm_gemini_key', state.geminiKey);
    } else {
      sessionStorage.removeItem('ptm_gemini_key');
    }
    updateModeBadge(state.geminiKey ? 'gemini_live' : 'simulation');
    els.keyDrawer.classList.add('hidden');
  });

  els.clearKeyBtn.addEventListener('click', () => {
    state.geminiKey = '';
    els.geminiKeyInput.value = '';
    sessionStorage.removeItem('ptm_gemini_key');
    updateModeBadge('simulation');
  });

  document.querySelectorAll('[data-sample-shop]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const url = btn.dataset.sampleShop;
      els.shopPreviewImg.src = url;
      els.shopSampleTag.textContent = btn.textContent.trim();
      state.shopHint = url;
      highlightShopSampleBtn(url);
      els.quoteResultCard.classList.add('hidden');
      state.shopImageDataUrl = await fetchAsDataUrl(url);
    });
  });

  els.shopFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.shopHint = file.name;
    highlightShopSampleBtn('');
    const reader = new FileReader();
    reader.onloadend = () => {
      state.shopImageDataUrl = reader.result;
      els.shopPreviewImg.src = reader.result;
      els.shopSampleTag.textContent = file.name;
      runUnderwriteFlow();
    };
    reader.readAsDataURL(file);
  });

  els.runScanBtn.addEventListener('click', runUnderwriteFlow);

  els.activatePolicyBtn.addEventListener('click', () => {
    if (!state.activeMerchant) return;
    state.policyActiveMap[state.activeMerchant.id] = true;
    renderMerchantHeader(state.activeMerchant);
    showDynamicIsland(`Shield Active • ₹${state.activeMerchant.baselineScan.weeklyPremium}/wk`, 'green', 3400);
  });

  els.triggerStormBtn.addEventListener('click', () => {
    if (!state.activeMerchant) return;
    const m = state.activeMerchant;
    const prem = m.baselineScan.weeklyPremium;
    const sum = formatInr(m.baselineScan.recommendedSumInsured);
    const simpleEnglishVoice = `Rain alert in ${m.city}. Protect your ${m.name} stock and fridge worth ${sum} for just ${prem} rupees a week. Tap Protect My Shop on your screen.`;
    const displayLine = `Heavy rain alert in ${m.city} — protect your ${sum} shop stock & fridge for ₹${prem}/week.`;
    const hinglishHint = `Aaj ${m.city} mein baarish ka alert hai — apni dukaan sirf ₹${prem}/hafta mein protect karein.`;

    els.soundboxLiveBanner.classList.remove('hidden');
    els.soundboxLiveBanner.innerHTML =
      `<strong>🔊 Paytm AI Soundbox Voice Alert:</strong> "${escapeHtml(displayLine)}"` +
      `<div style="font-size:11px;color:#bae6fd;margin-top:3px;">Hinglish: "${escapeHtml(hinglishHint)}"</div>`;
    els.stormNudgeCopy.textContent = `Heavy rain expected in ${m.city}. Cover your ${sum} stock & fridge for ₹${prem}/week.`;
    els.stormNudgeBanner.classList.remove('hidden');
    switchTab('scan');
    showDynamicIsland(`Rain Alert • Protect ₹${prem}/wk`, 'amber', 4500);

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(simpleEnglishVoice);
      utter.lang = 'en-IN';
      utter.rate = 0.96;
      window.speechSynthesis.speak(utter);
    }
  });

  els.dismissStormBtn.addEventListener('click', () => {
    els.stormNudgeBanner.classList.add('hidden');
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  els.stormQuickActivateBtn.addEventListener('click', () => {
    if (!state.activeMerchant) return;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    state.policyActiveMap[state.activeMerchant.id] = true;
    renderMerchantHeader(state.activeMerchant);
    els.stormNudgeBanner.classList.add('hidden');
    showDynamicIsland(`Shield Active • ₹${state.activeMerchant.baselineScan.weeklyPremium}/wk`, 'green', 3400);
  });

  els.removeAiToggle.addEventListener('change', (e) => {
    const removed = e.target.checked;
    els.noAiCollapseBox.classList.toggle('hidden', !removed);
    els.underwriteDetails.classList.toggle('hidden', removed);
    if (removed) {
      els.breakdownPlaceholder.classList.add('hidden');
      els.assetTableWrap.classList.add('hidden');
      els.claimAuditWrap.classList.add('hidden');
      els.latencyBadge.textContent = 'AI Offline';
      els.engineStatusSub.textContent = 'AI removed: ₹1,500+ field survey & ₹600+ manual adjuster make ₹49/wk policy unviable.';
      els.runScanBtn.disabled = true;
      els.runScanBtn.textContent = 'AI Disabled — Field Survey Needed';
      showDynamicIsland('AI Removed — Unviable', 'amber', 3200);
    } else {
      els.breakdownPlaceholder.classList.remove('hidden');
      els.latencyBadge.textContent = 'Ready';
      els.engineStatusSub.textContent = 'AI restored: Tap "Scan Shop" on the phone to run Vision AI.';
      els.runScanBtn.disabled = false;
      els.runScanBtn.textContent = 'Scan Shop & Generate Quote';
      showDynamicIsland('AI Engine Restored', 'green', 2400);
    }
  });

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.language = btn.dataset.lang;
      document.querySelectorAll('.lang-btn').forEach((b) => b.classList.toggle('active', b === btn));
      loadTruthCard(els.questionInput.value.trim());
    });
  });

  els.speakBtn.addEventListener('click', speakTruthCard);

  document.querySelectorAll('.q-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.questionInput.value = btn.dataset.q;
      loadTruthCard(btn.dataset.q);
    });
  });

  els.askBtn.addEventListener('click', () => loadTruthCard(els.questionInput.value.trim()));

  document.querySelectorAll('[data-sample-claim]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const url = btn.dataset.sampleClaim;
      els.claimPreviewImg.src = url;
      els.claimDescInput.value = btn.dataset.desc;
      state.claimScenarioHint = url;
      state.claimImageDataUrl = await fetchAsDataUrl(url);
    });
  });

  els.claimFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.claimScenarioHint = file.name;
    const reader = new FileReader();
    reader.onloadend = () => {
      state.claimImageDataUrl = reader.result;
      els.claimPreviewImg.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  document.querySelectorAll('[data-amt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      els.claimAmountInput.value = btn.dataset.amt;
    });
  });

  els.submitClaimBtn.addEventListener('click', runClaimFlow);

  document.querySelectorAll('.pipe-node').forEach((node) => {
    node.addEventListener('click', () => renderPipelineStage(node.dataset.pipe));
  });
  els.econPremSlider.addEventListener('input', updateEconomicsCalculator);
  els.econShopsSlider.addEventListener('input', updateEconomicsCalculator);

  els.simulateDpdpBtn.addEventListener('click', simulateDpdpFirewall);

  els.pilotOptIn.addEventListener('input', updatePilotEvaluator);
  els.pilotRetention.addEventListener('input', updatePilotEvaluator);
  els.pilotLossRatio.addEventListener('input', updatePilotEvaluator);
}

async function init() {
  bindEvents();
  renderPipelineStage('ingest');
  updateEconomicsCalculator();
  updatePilotEvaluator();

  const initialPage = ROUTE_TO_PAGE[window.location.pathname] || 'prototype';
  navigateToPage(initialPage, false);

  const [healthRes, merchantsRes] = await Promise.all([fetch('/api/health'), fetch('/api/merchants')]);
  const health = await healthRes.json();
  const { merchants } = await merchantsRes.json();

  state.merchants = merchants;
  els.merchantSelect.innerHTML = merchants
    .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.category)})</option>`)
    .join('');

  if (health.geminiConfigured) {
    els.modeBadgeText.textContent = 'Key Ready';
    els.modeBadge.className = 'mode-badge live';
  }

  await selectMerchant(merchants[0].id);
}

init();
