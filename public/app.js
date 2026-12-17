const state = {
  merchants: [],
  activeMerchant: null,
  shopImageDataUrl: '',
  shopHint: '',
  claimImageDataUrl: '',
  claimScenarioHint: '',
  language: 'hi',
  policyActiveMap: {},
  geminiKey: sessionStorage.getItem('ptm_gemini_key') || '',
  lastSpeechText: ''
};

const els = {
  merchantSelect: document.getElementById('merchantSelect'),
  modeBadge: document.getElementById('modeBadge'),
  keyToggleBtn: document.getElementById('keyToggleBtn'),
  keyDrawer: document.getElementById('keyDrawer'),
  geminiKeyInput: document.getElementById('geminiKeyInput'),
  saveKeyBtn: document.getElementById('saveKeyBtn'),
  clearKeyBtn: document.getElementById('clearKeyBtn'),
  phoneMerchantName: document.getElementById('phoneMerchantName'),
  phoneMerchantMeta: document.getElementById('phoneMerchantMeta'),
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
  dpdpSharedRows: document.getElementById('dpdpSharedRows')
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

function updateModeBadge(mode) {
  if (mode === 'gemini_live' || state.geminiKey) {
    els.modeBadge.textContent = mode === 'gemini_live' ? 'Live Gemini AI Active' : 'Gemini Key Ready';
    els.modeBadge.className = 'mode-badge live';
  } else if (mode === 'simulation_fallback') {
    els.modeBadge.textContent = 'Demo Simulation (API Fallback)';
    els.modeBadge.className = 'mode-badge sim';
  } else {
    els.modeBadge.textContent = 'Local AI Simulation Mode';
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
    'Original shop photos (auto-purged after 30d audit window)'
  ];
  els.dpdpInsideList.innerHTML = kept.map((item) => `<li>${escapeHtml(item)}</li>`).join('');

  const rows = [
    ['Broker Entity', 'PIBPL (IRDA/DB 795/19)'],
    ['KYC Token', `Verified • ${merchant.kycToken}`],
    ['MCC & Pin Code', `${merchant.mcc} • ${merchant.pinCode}`],
    ['Risk Band', formatRiskBand(riskBand)],
    ['Cover / Premium', `${formatInr(sumInsured)} • ${formatInr(weeklyPremium)}/wk`],
    ['Sec. 64VB Rail', 'Pre-paid weekly UPI / settlement holdback']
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

  els.settlementChart.innerHTML = history
    .map((d) => {
      const pct = Math.max(12, Math.round((d.amount / maxVal) * 76));
      const isAnomaly = d.amount < merchant.avgDailySettlement * 0.5;
      return `
        <div class="bar-col" title="${escapeHtml(d.day)}: ${formatInr(d.amount)} (${d.txns} txns)">
          <div class="bar-val">${formatInr(d.amount)}</div>
          <div class="bar-fill ${isAnomaly ? 'anomaly' : ''}" style="height:${pct}px"></div>
          <div class="bar-day">${escapeHtml(d.day)}</div>
        </div>
      `;
    })
    .join('');

  const dip = history.find((d) => d.amount < merchant.avgDailySettlement * 0.5);
  if (dip) {
    const dropPct = Math.round((1 - dip.amount / merchant.avgDailySettlement) * 100);
    els.anomalyCaption.textContent = `Paytm Soundbox Anomaly Signal: ${dip.day} volume dropped ${dropPct}% (${formatInr(dip.amount)} vs ${formatInr(merchant.avgDailySettlement)} avg) — usable as real-time outage/disaster claim corroboration.`;
  } else {
    els.anomalyCaption.textContent = `Paytm Soundbox Signal: Steady trading every day (~${formatInr(merchant.avgDailySettlement)}/day, no sudden outage drop) — flags uncorroborated disaster claims for video survey.`;
  }
}

function renderMerchantHeader(merchant) {
  els.phoneMerchantName.textContent = merchant.name;
  els.phoneMerchantMeta.textContent = `${merchant.city} • ${merchant.device}`;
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
  els.quoteResultCard.classList.add('hidden');
  els.claimResultCard.classList.add('hidden');
  els.qaAnswerBox.classList.add('hidden');
  els.claimAuditWrap.classList.add('hidden');
  els.assetTableWrap.classList.add('hidden');

  els.engineStatusSub.textContent = 'Tap "Scan Shop & Generate Quote" on the phone to run Vision AI underwriting.';
  els.latencyBadge.textContent = 'Ready';
  els.statExposure.textContent = 'Pending Scan';
  els.statRisk.textContent = 'Pending Scan';
  els.stat64vb.textContent = `₹${merchant.baselineScan.weeklyPremium}/wk Pre-Paid`;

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
    els.statRisk.textContent = `${u.riskScore} / 100 (${formatRiskBand(u.riskBand)})`;
    els.stat64vb.textContent = `₹${data.section64VB.trancheAmountInr}/wk Pre-Paid`;

    els.assetTableWrap.classList.remove('hidden');
    els.claimAuditWrap.classList.add('hidden');
    els.assetTableWrap.innerHTML =
      '<strong>AI-Detected Shop Assets (Zero Field Surveyor):</strong>' +
      u.detectedAssets
        .map(
          (a) => `
          <div class="asset-row">
            <span>${escapeHtml(a.name)}</span>
            <strong>${formatInr(a.estValue)} • ${Math.round(a.confidence * 100)}% confidence</strong>
          </div>`
        )
        .join('');

    renderDpdpSection(
      state.activeMerchant,
      u.recommendedSumInsured,
      u.weeklyPremium,
      u.riskBand
    );

    els.quoteResultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (err) {
    els.scanErrorBox.textContent = err.message || 'Could not complete scan. Please try again.';
    els.scanErrorBox.classList.remove('hidden');
    els.latencyBadge.textContent = 'Error';
  } finally {
    els.scanBeam.classList.add('hidden');
    els.runScanBtn.disabled = false;
    els.runScanBtn.textContent = 'Scan Shop & Generate Quote';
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
    els.speakBtn.textContent = '🔊 Listen on AI Soundbox';
    els.speakBtn.classList.remove('is-speaking');
    return;
  }
  const utter = new SpeechSynthesisUtterance(state.lastSpeechText);
  utter.lang = state.language === 'hi' ? 'hi-IN' : 'en-IN';
  utter.rate = 0.96;
  utter.onend = () => {
    els.speakBtn.textContent = '🔊 Listen on AI Soundbox';
    els.speakBtn.classList.remove('is-speaking');
  };
  els.speakBtn.textContent = '⏹ Stop Soundbox Audio';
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
    els.assetTableWrap.classList.add('hidden');
    els.claimAuditWrap.classList.remove('hidden');
    els.claimAuditWrap.innerHTML =
      `<strong>AI Claim Triage Trail (Fraud Risk Score: ${data.fraudRiskScore}/100):</strong>` +
      data.reasoningSteps.map((s) => `<div class="audit-step">${escapeHtml(s)}</div>`).join('') +
      `<p class="micro-consent" style="text-align:left;margin-top:6px;">${escapeHtml(data.dpdpAuditNote)}</p>`;

    els.claimResultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } finally {
    els.submitClaimBtn.disabled = false;
    els.submitClaimBtn.textContent = 'Submit & Run AI Triage';
  }
}

function bindEvents() {
  document.querySelectorAll('.phone-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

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
}

async function init() {
  bindEvents();
  const [healthRes, merchantsRes] = await Promise.all([fetch('/api/health'), fetch('/api/merchants')]);
  const health = await healthRes.json();
  const { merchants } = await merchantsRes.json();

  state.merchants = merchants;
  els.merchantSelect.innerHTML = merchants
    .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.category)})</option>`)
    .join('');

  if (health.geminiConfigured) {
    els.modeBadge.textContent = 'Live Gemini Key Configured';
    els.modeBadge.className = 'mode-badge live';
  }

  await selectMerchant(merchants[0].id);
}

init();
