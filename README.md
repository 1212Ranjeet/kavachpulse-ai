# Paytm KavachPulse AI

**Theme:** `4. Insurance: from afterthought to default` — Paytm Build for India AI Hackathon (Gurugram Edition)

**Paytm KavachPulse AI** is a zero-surveyor, sachet-sized (`₹49/week`) business, stock, and equipment micro-insurance product built natively for *Paytm for Business* and *Paytm AI Soundbox* merchants—combining shop Vision AI with Paytm’s live QR/Soundbox cashflow pulse.

---

## Why Removing AI Breaks the Product
Traditional general insurers cannot profitably sell ₹1–2 lakh policies at ₹49/week to small neighborhood kiranas, pharmacies, and dairies because physical surveyor inspections (₹1,500+ per shop) and manual claim adjustment cost more than the premium.

AI replaces the high fixed-cost layers:
1. **60-Second Vision Micro-Underwriting (`POST /api/underwrite`):** Merchants upload 3 shop photos. Multimodal AI detects stock density, refrigeration units, and Paytm Soundbox/POS hardware, fuses it with Paytm MCC + 30-day QR settlement consistency + hyperlocal weather alerts, and prices a tailored weekly sachet in seconds with **zero field inspector**.
2. **Vernacular "No-Jargon" Truth Card & Voice Q&A (`POST /api/explain`):** Translates policy clauses into plain **Hindi / English** bullets + live Soundbox speech (`Web Speech API`) anchored to the shop's scanned assets, and answers tough coverage/exclusion questions transparently.
3. **Multimodal Claim Triage + Soundbox Anomaly Check (`POST /api/claim`):** Cross-validates uploaded damage photos/descriptions against **Paytm QR/Soundbox daily volume drops** and hyperlocal weather alerts to auto-approve micro-claims (`≤ ₹5,000`) while escalating mismatched or above-cap claims (`> ₹5,000`) to a live video surveyor.

---

## Architecture & Regulatory Realism
- **Distribution:** Structured for **Paytm Insurance Broking Pvt. Ltd. (PIBPL)** (`IRDA/DB 795/19`), carrying zero underwriting risk on Paytm's balance sheet.
- **Section 64VB Compliance:** Weekly micro-tranches (`₹49/week`) are pre-paid via UPI Autopay / Sunday settlement holdback so premium receipt precedes risk coverage.
- **DPDP Act 2023 Data Boundary:** Raw customer UPI VPAs and daily item ledgers never leave Paytm; only explicit-consent risk bands, MCC, and tokenized KYC pass to the partner insurer.

---

## Quick Start (Zero External Dependencies — Node.js >= 20)

```bash
# 1. Start the app (runs out-of-the-box in Local AI Simulation Mode)
npm start
# Open http://127.0.0.1:3000

# 2. (Optional) Enable Live Google Gemini Multimodal Vision & Bilingual Q&A
cp .env.example .env
# Add your GEMINI_API_KEY in .env (or enter it in the UI header drawer)
npm start
```

### Run Automated Tests
```bash
npm test
```

---

## Repository Structure
- `pitch/Paytm_KavachPulse_AI_Pitch.pdf` — 1-page Stage 1 Hackathon Pitch PDF (covering all 8 required sections)
- `src/server.js` — Node.js HTTP server & API router
- `src/engine/underwriting.js` — Gemini Multimodal Vision + deterministic fallback underwriting, vernacular truth card, and Soundbox claim triage engine
- `src/data/merchants.js` — Curated Paytm Soundbox merchant profiles (including outage-corroborated and anti-fraud test cases)
- `public/` — 4-page interactive web experience (`/`, `/architecture`, `/compliance`, `/pilot`):
  - **Live Prototype (`/`):** iPhone 17 Pro Titanium Paytm for Business simulator + live Judge AI & DPDP Inspector
  - **Architecture & AI (`/architecture`):** Animated 4-stage AI pipeline + interactive Unit Economics calculator
  - **Regulatory & DPDP (`/compliance`):** IRDAI PIBPL (`IRDA/DB 795/19`), Sec. 64VB flow, and live DPDP Privacy Firewall simulator
  - **Pilot & Impact (`/pilot`):** TAM capture funnel + interactive 45-day Prove-or-Kill gate evaluator
- `tests/underwriting.test.js` — Automated API & anti-fraud test suite
