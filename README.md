# Paytm KavachPulse AI

**Theme:** `4. Insurance: from afterthought to default` — Paytm Build for India AI Hackathon (Gurugram Edition)

**Paytm KavachPulse AI** is a **mobile-first, MCP-orchestrated** (`Model Context Protocol`) business micro-insurance application built for *Paytm for Business* and *Paytm AI Soundbox* merchants.

---

## Why Removing AI + MCP Breaks the Product
Traditional general insurers cannot profitably sell ₹1–2 lakh policies at ₹49/week to small neighborhood kiranas, pharmacies, and dairies because physical surveyor inspections (₹1,500+ per shop) and manual claim adjustment cost more than the premium.

Our AI + MCP architecture solves both unit economics and DPDP Act compliance:
1. **60-Second Vision Micro-Underwriting (`POST /api/underwrite`):** Phone camera (`capture="environment"`) captures shop photos. Multimodal AI detects stock density, refrigeration units, and Paytm Soundbox hardware, while scoped MCP tools fetch DPDP-safe KYC tokens, Soundbox cashflow pulse, and hyperlocal weather risk.
2. **Mobile-First End-User Experience (`/`):** Full-bleed native mobile layout on smartphones (with Home UPI Feed, Scan & Insure, Digital Kavach Card, Hindi/English Soundbox audio, voice mic input, and a slide-up MCP Trace sheet).
3. **Multimodal Claim Triage + Soundbox Anomaly Check (`POST /api/claim`):** Cross-validates uploaded damage photos/voice notes against **Paytm QR/Soundbox daily volume drops** via MCP to auto-approve micro-claims (`≤ ₹5,000`) while escalating mismatches or above-cap claims (`> ₹5,000`) to a live video surveyor.

---

## MCP Architecture (`JSON-RPC 2.0` — `stdio` & In-Process)
Run the standalone MCP server over `stdio` or inspect it live in the UI (`GET /api/mcp/tools`):
```bash
node src/mcp/paytm-mcp-server.js
```
Scoped MCP namespaces & tools:
- `paytm-merchant-mcp`: `paytm_get_merchant_kyc_token`, `paytm_get_soundbox_pulse`, `paytm_debit_sec64vb_tranche` *(enforces DPDP vault boundary—raw customer VPAs never leave Paytm)*
- `weather-risk-mcp`: `weather_get_hyperlocal_alert` *(live Open-Meteo Gurugram telemetry with IMD offline fallback)*
- `insurer-pibpl-mcp`: `pibpl_calculate_micro_quote`, `pibpl_submit_claim_triage` *(PIBPL `IRDA/DB 795/19`)*

---

## Quick Start (Zero External Dependencies — Node.js >= 20)

```bash
# 1. Start the mobile-accessible server (binds 0.0.0.0 for phone testing over Wi-Fi)
npm start
# Open http://127.0.0.1:3000 on laptop OR click "Open on Phone" to get your Wi-Fi mobile URL

# 2. (Optional) Enable Live Google Gemini Multimodal Vision & Bilingual Q&A
cp .env.example .env
# Add your GEMINI_API_KEY in .env (or via the key button in the UI header)
npm start
```

### Run Automated Tests (Includes Real `stdio` MCP Server Suite)
```bash
npm test
```

---

## Repository Structure
- `pitch/Paytm_KavachPulse_AI_Pitch.pdf` — 1-page Stage 1 Hackathon Pitch PDF (covering all 8 required sections)
- `src/mcp/paytm-mcp-server.js` — JSON-RPC 2.0 MCP Server (`stdio` + in-process) exposing 6 tools & 2 resources
- `src/mcp/mcp-client.js` — MCP trace host/client & tool registry exporter
- `src/server.js` — Node.js HTTP server (`0.0.0.0` mobile-accessible) & API router
- `src/engine/underwriting.js` — Gemini Vision + MCP orchestrator (`underwrite`, `activate`, `explain`, `claim`)
- `src/data/merchants.js` — Curated Paytm Soundbox merchant profiles (including outage-corroborated and anti-fraud cases)
- `public/` — Mobile-first 4-page web experience (`/`, `/architecture`, `/compliance`, `/pilot`)
- `tests/` — Automated API, anti-fraud, and `stdio` MCP server test suites
