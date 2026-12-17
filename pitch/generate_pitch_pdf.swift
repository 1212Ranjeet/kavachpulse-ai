import Foundation
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

struct TeamInfo: Codable {
    let teamName: String
    let memberName: String
    let theme: String
}

let baseDir = URL(fileURLWithPath: "/Users/ranjeetsingh/.gemini/antigravity/scratch/paytm-dukaan-shield-ai/pitch")
let teamInfoURL = baseDir.appendingPathComponent("team_info.json")
let pdfOutURL = baseDir.appendingPathComponent("Paytm_Dukaan_Shield_AI_Pitch.pdf")
let previewOutURL = URL(fileURLWithPath: "/tmp/pitch_preview.png")

let teamData = try Data(contentsOf: teamInfoURL)
let teamInfo = try JSONDecoder().decode(TeamInfo.self, from: teamData)

let pageW: CGFloat = 595.28
let pageH: CGFloat = 841.89
var mediaBox = CGRect(x: 0, y: 0, width: pageW, height: pageH)

func topRect(_ x: CGFloat, _ topY: CGFloat, _ w: CGFloat, _ h: CGFloat) -> CGRect {
    CGRect(x: x, y: pageH - topY - h, width: w, height: h)
}

func rgb(_ r: CGFloat, _ g: CGFloat, _ b: CGFloat, _ a: CGFloat = 1.0) -> CGColor {
    CGColor(srgbRed: r/255.0, green: g/255.0, blue: b/255.0, alpha: a)
}

let navy = rgb(0, 41, 112)
let royal = rgb(0, 78, 173)
let cyan = rgb(0, 186, 242)
let skyBg = rgb(240, 249, 255)
let skyBorder = rgb(125, 211, 252)
let cardBg = rgb(255, 255, 255)
let cardBorder = rgb(213, 224, 238)
let slate900 = rgb(15, 23, 42)
let slate700 = rgb(51, 65, 85)
let slate500 = rgb(100, 116, 139)
let dividerCol = rgb(226, 232, 240)
let deepSky = rgb(3, 105, 161)
let orangeBg = rgb(255, 247, 237)
let orangeBorder = rgb(234, 88, 12)
let orangeText = rgb(124, 45, 18)
let white = rgb(255, 255, 255)
let iceText = rgb(219, 234, 254)
let cyanLight = rgb(103, 232, 249)
let pillBorder = rgb(186, 230, 253)

func font(_ name: String, _ size: CGFloat) -> CTFont {
    CTFontCreateWithName(name as CFString, size, nil)
}

let fRegular = font("HelveticaNeue", 8.2)
let fBold = font("HelveticaNeue-Bold", 8.2)
let fSmall = font("HelveticaNeue", 7.4)
let fSmallBold = font("HelveticaNeue-Bold", 7.4)
let fTitle = font("HelveticaNeue-Bold", 15.0)
let fSubtitle = font("HelveticaNeue-Medium", 8.2)
let fSecTitle = font("HelveticaNeue-Bold", 9.1)
let fPillTitle = font("HelveticaNeue-Bold", 8.0)
let fPillBody = font("HelveticaNeue", 7.55)
let fMetricVal = font("HelveticaNeue-Bold", 10.2)
let fMetricLbl = font("HelveticaNeue", 6.9)

func drawRoundedRect(_ ctx: CGContext, _ rect: CGRect, radius: CGFloat, fill: CGColor?, stroke: CGColor?, lineWidth: CGFloat = 1.0) {
    let path = CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil)
    if let fill = fill {
        ctx.saveGState()
        ctx.addPath(path)
        ctx.setFillColor(fill)
        ctx.fillPath()
        ctx.restoreGState()
    }
    if let stroke = stroke {
        ctx.saveGState()
        ctx.addPath(path)
        ctx.setStrokeColor(stroke)
        ctx.setLineWidth(lineWidth)
        ctx.strokePath()
        ctx.restoreGState()
    }
}

func makeAttr(_ segments: [(String, CTFont, CGColor)], lineHeight: CGFloat = 10.8, paraSpacing: CGFloat = 2.4, alignment: CTTextAlignment = .left) -> NSAttributedString {
    let result = NSMutableAttributedString()
    var align = alignment
    var lineSpacing = lineHeight
    var pSpacing = paraSpacing
    let pStyle: CTParagraphStyle = withUnsafePointer(to: &align) { alignPtr in
        withUnsafePointer(to: &lineSpacing) { linePtr in
            withUnsafePointer(to: &pSpacing) { spacePtr in
                let settings = [
                    CTParagraphStyleSetting(spec: .alignment, valueSize: MemoryLayout<CTTextAlignment>.size, value: alignPtr),
                    CTParagraphStyleSetting(spec: .minimumLineHeight, valueSize: MemoryLayout<CGFloat>.size, value: linePtr),
                    CTParagraphStyleSetting(spec: .maximumLineHeight, valueSize: MemoryLayout<CGFloat>.size, value: linePtr),
                    CTParagraphStyleSetting(spec: .paragraphSpacing, valueSize: MemoryLayout<CGFloat>.size, value: spacePtr)
                ]
                return CTParagraphStyleCreate(settings, settings.count)
            }
        }
    }
    for (text, fnt, col) in segments {
        let attrs: [NSAttributedString.Key: Any] = [
            NSAttributedString.Key(kCTFontAttributeName as String): fnt,
            NSAttributedString.Key(kCTForegroundColorAttributeName as String): col,
            NSAttributedString.Key(kCTParagraphStyleAttributeName as String): pStyle
        ]
        result.append(NSAttributedString(string: text, attributes: attrs))
    }
    return result
}

func drawText(_ ctx: CGContext, _ attr: NSAttributedString, in rect: CGRect) {
    let framesetter = CTFramesetterCreateWithAttributedString(attr)
    let path = CGPath(rect: rect, transform: nil)
    let frame = CTFramesetterCreateFrame(framesetter, CFRangeMake(0, 0), path, nil)
    ctx.saveGState()
    ctx.textMatrix = .identity
    CTFrameDraw(frame, ctx)
    ctx.restoreGState()
}

func drawSectionCard(_ ctx: CGContext, x: CGFloat, topY: CGFloat, w: CGFloat, h: CGFloat, num: String, title: String, note: String? = nil, highlight: Bool = false) {
    let rect = topRect(x, topY, w, h)
    drawRoundedRect(ctx, rect, radius: 6, fill: highlight ? skyBg : cardBg, stroke: highlight ? skyBorder : cardBorder, lineWidth: 1.0)

    let badgeRect = topRect(x + 9, topY + 6.5, 15, 15)
    drawRoundedRect(ctx, badgeRect, radius: 3.5, fill: highlight ? deepSky : navy, stroke: nil)
    let numAttr = makeAttr([(num, fSmallBold, white)], lineHeight: 11, paraSpacing: 0, alignment: .center)
    drawText(ctx, numAttr, in: topRect(x + 9, topY + 8.5, 15, 13))

    let titleAttr = makeAttr([(title, fSecTitle, navy)], lineHeight: 12, paraSpacing: 0)
    drawText(ctx, titleAttr, in: topRect(x + 29, topY + 7.5, w - 38, 15))

    if let note = note {
        let noteAttr = makeAttr([(note, fSmall, deepSky)], lineHeight: 10, paraSpacing: 0, alignment: .right)
        drawText(ctx, noteAttr, in: topRect(x + 29, topY + 8.8, w - 39, 13))
    }

    ctx.saveGState()
    ctx.setStrokeColor(dividerCol)
    ctx.setLineWidth(0.8)
    let lineY = pageH - (topY + 24.5)
    ctx.move(to: CGPoint(x: x + 9, y: lineY))
    ctx.addLine(to: CGPoint(x: x + w - 9, y: lineY))
    ctx.strokePath()
    ctx.restoreGState()
}

guard let pdfCtx = CGContext(pdfOutURL as CFURL, mediaBox: &mediaBox, nil) else {
    fatalError("Could not create PDF context")
}

pdfCtx.beginPDFPage(nil)
pdfCtx.setFillColor(white)
pdfCtx.fill(CGRect(x: 0, y: 0, width: pageW, height: pageH))

// HEADER BANNER
let headerRect = topRect(24, 16, 547, 54)
drawRoundedRect(pdfCtx, headerRect, radius: 8, fill: navy, stroke: nil)
pdfCtx.saveGState()
pdfCtx.addPath(CGPath(roundedRect: headerRect, cornerWidth: 8, cornerHeight: 8, transform: nil))
pdfCtx.clip()
if let grad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: [navy, royal] as CFArray, locations: [0.0, 1.0]) {
    pdfCtx.drawLinearGradient(grad, start: CGPoint(x: 24, y: pageH - 16), end: CGPoint(x: 571, y: pageH - 70), options: [])
}
pdfCtx.setFillColor(cyan)
pdfCtx.fill(topRect(24, 67, 547, 3))
pdfCtx.restoreGState()

drawText(pdfCtx, makeAttr([
    ("Paytm ", fTitle, white),
    ("Dukaan Shield AI", fTitle, cyanLight)
], lineHeight: 18, paraSpacing: 0), in: topRect(36, 23, 330, 20))

drawText(pdfCtx, makeAttr([
    ("Zero-Surveyor, ₹49/Week Embedded Business Insurance for India's Small Merchants", fSubtitle, iceText)
], lineHeight: 12, paraSpacing: 0), in: topRect(36, 44, 360, 16))

let pillRect = topRect(386, 22, 173, 17)
drawRoundedRect(pdfCtx, pillRect, radius: 8.5, fill: rgb(0, 186, 242, 0.22), stroke: cyanLight, lineWidth: 0.8)
drawText(pdfCtx, makeAttr([("INSURANCE: AFTERTHOUGHT TO DEFAULT", font("HelveticaNeue-Bold", 6.8), white)], lineHeight: 10, paraSpacing: 0, alignment: .center), in: topRect(386, 25.5, 173, 12))
drawText(pdfCtx, makeAttr([("Paytm Build for India AI Hackathon — Gurugram", font("HelveticaNeue", 7.1), iceText)], lineHeight: 10, paraSpacing: 0, alignment: .right), in: topRect(360, 44, 199, 14))

// 1. TEAM AND THEME (topY=77, h=53)
drawSectionCard(pdfCtx, x: 24, topY: 77, w: 547, h: 53, num: "1", title: "Team and Theme")
drawText(pdfCtx, makeAttr([
    ("Team Name: ", fBold, slate900),
    ("\(teamInfo.teamName)     |     ", fRegular, slate700),
    ("Member: ", fBold, slate900),
    ("\(teamInfo.memberName)\n", fRegular, slate700),
    ("Theme: ", fBold, slate900),
    ("\(teamInfo.theme)", fRegular, slate700)
], lineHeight: 11.2, paraSpacing: 1.5), in: topRect(33, 105, 529, 25))

// 2. CUSTOMER AND PROBLEM (topY=137, h=134)
drawSectionCard(pdfCtx, x: 24, topY: 137, w: 268.5, h: 134, num: "2", title: "Customer and Problem")
drawText(pdfCtx, makeAttr([
    ("• Who: ", fBold, slate900),
    ("Small neighborhood merchants (kiranas, pharmacies, dairies, repair shops, eateries) using Paytm QR & Soundbox across Tier 1–4 India.\n", fRegular, slate700),
    ("• Current Coping: ", fBold, slate900),
    ("Virtually uninsured; absorb monsoon waterlogging, fire, short-circuits, and freezer/POS damage via personal savings or high-interest informal credit.\n", fRegular, slate700),
    ("• What Is Broken: ", fBold, slate900),
    ("Field surveyor inspections (₹1,500+/shop) make ₹1–2L policies unprofitable; ₹4k–₹8k annual lump sums deter cashflow-tight shops; dense English PDFs kill claim trust.", fRegular, slate700)
], lineHeight: 10.6, paraSpacing: 2.5), in: topRect(33, 165, 250.5, 102))

// 4. MARKET AND CAPTURE (topY=137, h=134)
drawSectionCard(pdfCtx, x: 302.5, topY: 137, w: 268.5, h: 134, num: "4", title: "Market and Capture", note: "(Bottom-up estimates)")
drawText(pdfCtx, makeAttr([
    ("• Target & TAM: ", fBold, slate900),
    ("Out of India’s ~100M merchants, Paytm already serves ", fRegular, slate700),
    ("15.1M active device/Soundbox merchants", fBold, slate900),
    (" (Q4 FY26). ~10M retail/food/pharmacy device shops at ₹49/wk (~₹2,548/yr) = ", fRegular, slate700),
    ("~₹2,548 Cr annual GWP TAM", fBold, slate900),
    (" inside Paytm alone.\n", fRegular, slate700),
    ("• 12-Month Share: ", fBold, slate900),
    ("2% of device base (~300K shops) → ~₹76 Cr annualized GWP.\n", fRegular, slate700),
    ("• 24-Month Share: ", fBold, slate900),
    ("6–8% (~0.9M–1.2M shops) → ~₹230–305 Cr GWP (~₹35–60 Cr high-margin broking revenue at 15–20% take-rate).", fRegular, slate700)
], lineHeight: 10.6, paraSpacing: 2.5), in: topRect(311.5, 165, 250.5, 102))

// 3. THE IDEA (topY=278, h=152)
drawSectionCard(pdfCtx, x: 24, topY: 278, w: 547, h: 152, num: "3", title: "The Idea — Product & Core AI Engine", note: "(Remove AI and economics break)", highlight: true)
drawText(pdfCtx, makeAttr([
    ("Paytm Dukaan Shield AI ", fBold, slate900),
    ("embeds sachet-sized shop, stock, and equipment cover (", fRegular, slate700),
    ("₹49/week", fBold, slate900),
    (", pre-paid via weekly UPI Autopay / settlement holdback) natively inside ", fRegular, slate700),
    ("Paytm for Business", fBold, slate700),
    (" & ", fRegular, slate700),
    ("AI Soundbox", fBold, slate700),
    (". Without AI, underwriting and settling micro-policies below ₹50/wk collapses under manual inspection and claim ops costs:", fRegular, slate700)
], lineHeight: 10.5, paraSpacing: 0), in: topRect(33, 306, 529, 34))

let pillW: CGFloat = 171
let pillGap: CGFloat = 8
let pillTop: CGFloat = 342
let pillH: CGFloat = 80

let aiPillars = [
    ("1. Vision Micro-Underwriting", "Merchant snaps 3 shop photos. Vision AI detects shop type, stock density, freezers & Soundbox, fusing MCC, settlement stability & flood risk to quote in <60s—zero field inspector."),
    ("2. Vernacular Truth Card", "Voice/text LLM translates dense policy wordings into 3 Hindi/regional audio bullets tied to the shop's scanned assets—showing exact Covered vs. Not-Covered rules upfront."),
    ("3. Multimodal Claim Triage", "On loss, merchant uploads damage photos + voice note. AI checks visual consistency & cross-validates against Paytm QR/Soundbox volume drops to auto-clear micro-claims in hours.")
]

for (idx, item) in aiPillars.enumerated() {
    let px = 33 + CGFloat(idx) * (pillW + pillGap)
    drawRoundedRect(pdfCtx, topRect(px, pillTop, pillW, pillH), radius: 5, fill: white, stroke: pillBorder, lineWidth: 0.9)
    drawText(pdfCtx, makeAttr([(item.0, fPillTitle, deepSky)], lineHeight: 10.5, paraSpacing: 0), in: topRect(px + 7, pillTop + 6, pillW - 14, 13))
    drawText(pdfCtx, makeAttr([(item.1, fPillBody, slate700)], lineHeight: 9.8, paraSpacing: 0), in: topRect(px + 7, pillTop + 20, pillW - 14, 56))
}

// 5. WHY PAYTM (topY=437, h=162)
drawSectionCard(pdfCtx, x: 24, topY: 437, w: 268.5, h: 162, num: "5", title: "Why Paytm")
drawText(pdfCtx, makeAttr([
    ("• Unmatched Merchant Habit: ", fBold, slate900),
    ("15.1M Soundbox/POS merchants already open Paytm for Business daily—zero external CAC plus voice nudges on AI Soundbox.\n", fRegular, slate700),
    ("• Proprietary Underwriting & Fraud Signal: ", fBold, slate900),
    ("Verified merchant KYC (PAN/GST/shop geo), MCC, and real-time QR settlement velocity prove active shop operations and catch fabricated downtime claims.\n", fRegular, slate700),
    ("• Frictionless Collection Rail: ", fBold, slate900),
    ("Pre-paid ₹49 weekly deduction via UPI Autopay or settlement holdback eliminates annual lump-sum drop-off and boosts Soundbox stickiness.", fRegular, slate700)
], lineHeight: 10.6, paraSpacing: 3.0), in: topRect(33, 465, 250.5, 130))

// 6. REGULATORY AND PARTNER ROUTE (topY=437, h=162)
drawSectionCard(pdfCtx, x: 302.5, topY: 437, w: 268.5, h: 162, num: "6", title: "Regulatory and Partner Route")
drawText(pdfCtx, makeAttr([
    ("• Active Licence: ", fBold, slate900),
    ("Distributed via ", fRegular, slate700),
    ("Paytm Insurance Broking Pvt. Ltd. (PIBPL)", fBold, slate900),
    (", holding an active IRDAI Direct Broker licence (IRDA/DB 795/19, valid through Feb 2029). Zero balance-sheet risk on Paytm.\n", fRegular, slate700),
    ("• Insurer, 64VB & DPDP: ", fBold, slate900),
    ("Backed by 1–2 IRDAI general insurers (Shopkeeper / Fire / Equipment / Parametric wordings). Pre-paid weekly tranches satisfy Sec. 64VB upfront premium rules. Explicit DPDP Act opt-in shares only risk bands & KYC hashes.\n", fRegular, slate700),
    ("• Open Questions: ", fBold, slate900),
    ("(1) Insurer-approved auto-payout cap (e.g., ≤₹5k vs. ≤₹10k) before video survey; (2) Grace/pause rule if weekly settlements dip below ₹49.", fRegular, slate700)
], lineHeight: 10.4, paraSpacing: 2.6), in: topRect(311.5, 465, 250.5, 130))

// 7. FIRST PILOT (topY=606, h=198)
drawSectionCard(pdfCtx, x: 24, topY: 606, w: 268.5, h: 198, num: "7", title: "First Pilot (45-Day Validation Test)")
drawText(pdfCtx, makeAttr([
    ("Test 1-tap ", fRegular, slate700),
    ("₹49/week Dukaan Shield", fBold, slate900),
    (" (up to ₹1.5L stock + freezer/POS cover) across ", fRegular, slate700),
    ("2,000 active Soundbox kiranas & pharmacies", fBold, slate900),
    (" in Gurugram + 1 outage/flood-prone Tier-2 cluster vs. standard annual pitch control group.", fRegular, slate700)
], lineHeight: 10.5, paraSpacing: 0), in: topRect(33, 634, 250.5, 44))

let mW: CGFloat = 79.5
let mGap: CGFloat = 6
let mTop: CGFloat = 682
let mH: CGFloat = 44
let metrics = [
    ("≥ 8%", "1-Tap Opt-in Rate"),
    ("≥ 70%", "Week-4 Paid Retention\n(North-Star Metric)"),
    ("< 4 hrs", "AI Micro-Claim\nPre-Triage Time")
]
for (idx, m) in metrics.enumerated() {
    let mx = 33 + CGFloat(idx) * (mW + mGap)
    drawRoundedRect(pdfCtx, topRect(mx, mTop, mW, mH), radius: 5, fill: skyBg, stroke: skyBorder, lineWidth: 0.8)
    drawText(pdfCtx, makeAttr([(m.0, fMetricVal, navy)], lineHeight: 12, paraSpacing: 0, alignment: .center), in: topRect(mx + 2, mTop + 5, mW - 4, 14))
    drawText(pdfCtx, makeAttr([(m.1, fMetricLbl, slate700)], lineHeight: 8.8, paraSpacing: 0, alignment: .center), in: topRect(mx + 3, mTop + 21, mW - 6, 20))
}

let killTop: CGFloat = 733
let killH: CGFloat = 61
drawRoundedRect(pdfCtx, topRect(33, killTop, 250.5, killH), radius: 4, fill: orangeBg, stroke: rgb(253, 186, 116), lineWidth: 0.8)
pdfCtx.setFillColor(orangeBorder)
pdfCtx.fill(topRect(33, killTop, 3, killH))
drawText(pdfCtx, makeAttr([
    ("Prove-or-Kill Decision Rule:\n", font("HelveticaNeue-Bold", 7.9), orangeText),
    ("Primary Metric: ", font("HelveticaNeue-Bold", 7.6), slate900),
    ("Week-4 Paid Policy Retention Rate. If opt-in < 3% or Week-4 retention < 45% (or simulated fraud/loss ratio > 85%), kill or re-price the sachet before national rollout.", font("HelveticaNeue", 7.6), orangeText)
], lineHeight: 10.2, paraSpacing: 1.5), in: topRect(41, killTop + 5, 237, 52))

// 8. WHAT YOU NEED (topY=606, h=198)
drawSectionCard(pdfCtx, x: 302.5, topY: 606, w: 268.5, h: 198, num: "8", title: "What You Need (For 45-Day Pilot)")
drawText(pdfCtx, makeAttr([
    ("• People (Lean Pilot Squad): ", fBold, slate900),
    ("1 Product Manager, 2 full-stack/AI engineers, 1 PIBPL insurer partnerships & compliance lead, 1 vernacular UX designer.\n", fRegular, slate700),
    ("• Budget: ", fBold, slate900),
    ("~₹1.5–2.5L for cloud + multimodal LLM inference/evaluation, plus optional ₹2–3L Week-1 trial subsidy pool for the initial 2,000 pilot merchants.\n", fRegular, slate700),
    ("• Data Access: ", fBold, slate900),
    ("Read-only merchant MCC, pin code, KYC verification status, and aggregated daily/weekly settlement stability bands (zero raw consumer PII) + hyperlocal IMD weather/outage feeds.\n", fRegular, slate700),
    ("• External Partners: ", fBold, slate900),
    ("1 IRDAI-licensed general insurer via PIBPL agreeing to pre-set AI claim triage thresholds and weekly Section 64VB tranche settlement.", fRegular, slate700)
], lineHeight: 10.8, paraSpacing: 4.5), in: topRect(311.5, 634, 250.5, 162))

// FOOTER
ctxFooter: do {
    pdfCtx.saveGState()
    pdfCtx.setStrokeColor(dividerCol)
    pdfCtx.setLineWidth(0.7)
    let fy = pageH - 811
    pdfCtx.move(to: CGPoint(x: 24, y: fy))
    pdfCtx.addLine(to: CGPoint(x: 571, y: fy))
    pdfCtx.strokePath()
    pdfCtx.restoreGState()
    drawText(pdfCtx, makeAttr([("Paytm Build for India AI Hackathon — Gurugram Edition  |  Theme: Insurance: from afterthought to default", font("HelveticaNeue", 7.1), slate500)], lineHeight: 10, paraSpacing: 0), in: topRect(24, 815, 420, 14))
    drawText(pdfCtx, makeAttr([("One-Page Proposal (Stage 1)", font("HelveticaNeue-Medium", 7.1), slate500)], lineHeight: 10, paraSpacing: 0, alignment: .right), in: topRect(430, 815, 141, 14))
}

pdfCtx.endPDFPage()
pdfCtx.closePDF()

// Render Page 1 of the generated PDF to PNG for visual inspection
if let pdfDoc = CGPDFDocument(pdfOutURL as CFURL), let page = pdfDoc.page(at: 1) {
    let scale: CGFloat = 2.0
    let imgW = Int(pageW * scale)
    let imgH = Int(pageH * scale)
    let colorSpace = CGColorSpaceCreateDeviceRGB()
    if let imgCtx = CGContext(data: nil, width: imgW, height: imgH, bitsPerComponent: 8, bytesPerRow: 0, space: colorSpace, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) {
        imgCtx.setFillColor(white)
        imgCtx.fill(CGRect(x: 0, y: 0, width: imgW, height: imgH))
        imgCtx.scaleBy(x: scale, y: scale)
        imgCtx.drawPDFPage(page)
        if let cgImg = imgCtx.makeImage(),
           let dest = CGImageDestinationCreateWithURL(previewOutURL as CFURL, UTType.png.identifier as CFString, 1, nil) {
            CGImageDestinationAddImage(dest, cgImg, nil)
            CGImageDestinationFinalize(dest)
        }
    }
    print("Generated PDF pages:", pdfDoc.numberOfPages)
} else {
    fatalError("Failed to read back PDF")
}
