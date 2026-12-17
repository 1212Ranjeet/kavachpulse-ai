/**
 * Curated merchant archetypes grounded in Paytm Soundbox / QR business profiles.
 * Settlement histories include localized weather/outage windows to demonstrate
 * Soundbox anomaly cross-checking during micro-claim triage.
 */
export const MERCHANTS = [
  {
    id: 'sharma-kirana',
    name: 'Sharma Kirana & Cold Drinks',
    owner: 'Rajesh Sharma',
    city: 'Sector 14, Gurugram',
    pinCode: '122001',
    mcc: '5411',
    category: 'Kirana & General Store',
    kycStatus: 'Verified (PAN + GST + Bank)',
    kycToken: 'PTM-KYC-9482A',
    device: 'Paytm Soundbox Pro (4G)',
    activeDays30d: 29,
    avgDailySettlement: 4850,
    totalTxnsToday: 38,
    todaySettlement: 5120,
    weatherAlert: {
      source: 'IMD Gurugram Hyperlocal Feed',
      level: 'MODERATE',
      summary: 'Heavy monsoon shower & localized feeder trip reported (15:00–17:30 IST yesterday)'
    },
    settlementHistory7d: [
      { day: 'Thu', amount: 4620, txns: 34, event: null },
      { day: 'Fri', amount: 5180, txns: 41, event: null },
      { day: 'Sat', amount: 5640, txns: 45, event: null },
      { day: 'Sun', amount: 5390, txns: 42, event: null },
      { day: 'Mon', amount: 4710, txns: 36, event: null },
      { day: 'Tue', amount: 940, txns: 7, event: '81% QR drop during storm/outage window' },
      { day: 'Wed', amount: 5120, txns: 38, event: 'Partial recovery' }
    ],
    defaultSampleShop: '/samples/kirana-shop.png',
    defaultSampleClaim: '/samples/kirana-water-damage.png',
    defaultClaimDesc: 'Monsoon waterlogging soaked lower kirana grocery racks yesterday afternoon.',
    baselineScan: {
      detectedAssets: [
        { name: 'Dry Grocery & Packaged Stock Racks', estValue: 95000, confidence: 0.94 },
        { name: 'Visi-Cooler / Beverage Chiller', estValue: 38000, confidence: 0.92 },
        { name: 'Paytm Soundbox Pro + Counter POS', estValue: 6500, confidence: 0.98 },
        { name: 'Overhead Wiring & Inverter Setup', estValue: 18500, confidence: 0.87 }
      ],
      estimatedExposure: 158000,
      recommendedSumInsured: 150000,
      weeklyPremium: 49,
      riskScore: 42,
      riskBand: 'LOW_MODERATE',
      coveredItemsEn: [
        'Stock damage up to ₹1,00,000 from fire, flood/waterlogging, or short-circuit',
        'Visi-cooler & Paytm Soundbox/POS hardware breakdown up to ₹40,000',
        '24-hr business interruption micro-grant (₹750) if IMD storm drops QR flow >70%'
      ],
      notCoveredEn: [
        'Cash-in-drawer theft without forced entry / broken lock proof',
        'Natural expiry of packaged snacks, dairy, or unsold seasonal goods',
        'Claims exceeding ₹5,000 without insurer video/surveyor sign-off'
      ],
      coveredItemsHi: [
        'आग, बारिश के पानी या शॉर्ट-सर्किट से ₹1,00,000 तक के किराना स्टॉक का नुकसान कवर है',
        'विज़ी-कूलर/फ्रिज और Paytm Soundbox/POS की खराबी पर ₹40,000 तक सुरक्षा',
        'मौसम/बिजली संकट में QR बिक्री 70% से ज्यादा गिरने पर ₹750 तुरंत राहत सहायता'
      ],
      notCoveredHi: [
        'ताला टूटे बिना गल्ले से नकदी चोरी होने पर कवर लागू नहीं होगा',
        'सामान की एक्सपायरी डेट निकलने या खराब होने पर क्लेम नहीं मिलेगा',
        '₹5,000 से बड़े क्लेम के लिए बीमा पार्टनर का वीडियो वेरिफिकेशन जरूरी होगा'
      ]
    }
  },
  {
    id: 'metro-medicos',
    name: 'Metro Medicos Pharmacy',
    owner: 'Dr. Kavita Verma',
    city: 'Sohna Road, Gurugram',
    pinCode: '122018',
    mcc: '5912',
    category: 'Retail Pharmacy & Cold-Chain',
    kycStatus: 'Verified (PAN + Drug Licence + GST)',
    kycToken: 'PTM-KYC-3107M',
    device: 'Paytm Dynamic QR + Soundbox',
    activeDays30d: 30,
    avgDailySettlement: 8420,
    totalTxnsToday: 52,
    todaySettlement: 8910,
    weatherAlert: {
      source: 'IMD + DHBVN Grid Feed',
      level: 'ELEVATED',
      summary: 'Voltage fluctuation & transformer maintenance alert in Sector 48–49'
    },
    settlementHistory7d: [
      { day: 'Thu', amount: 8100, txns: 49, event: null },
      { day: 'Fri', amount: 8650, txns: 54, event: null },
      { day: 'Sat', amount: 9120, txns: 58, event: null },
      { day: 'Sun', amount: 7850, txns: 47, event: null },
      { day: 'Mon', amount: 8490, txns: 51, event: null },
      { day: 'Tue', amount: 1620, txns: 10, event: '80% QR drop during cold-chain outage' },
      { day: 'Wed', amount: 8910, txns: 52, event: 'Recovered after backup restore' }
    ],
    defaultSampleShop: '/samples/pharmacy-shop.png',
    defaultSampleClaim: '/samples/freezer-shortcircuit.png',
    defaultClaimDesc: 'Voltage spike damaged cold-chain fridge compressor and insulin stock.',
    baselineScan: {
      detectedAssets: [
        { name: 'Medicine Shelving & Prescription Stock', estValue: 185000, confidence: 0.95 },
        { name: 'Insulin / Vaccine Cold-Chain Fridge', estValue: 52000, confidence: 0.93 },
        { name: 'Billing Terminal & Paytm Soundbox', estValue: 22000, confidence: 0.97 },
        { name: 'Glass Facade & Stabilizer Unit', estValue: 26000, confidence: 0.89 }
      ],
      estimatedExposure: 285000,
      recommendedSumInsured: 250000,
      weeklyPremium: 69,
      riskScore: 54,
      riskBand: 'MODERATE',
      coveredItemsEn: [
        'Medicine stock loss up to ₹1,80,000 from fire, flooding, or power-surge spoilage',
        'Cold-chain refrigerator compressor & billing hardware damage up to ₹55,000',
        'Up to ₹5,000 fast AI auto-triage payouts with verified grid/weather corroboration'
      ],
      notCoveredEn: [
        'Routine expired medicines or improper manual temperature shutoff',
        'Unlicensed/unbilled stock without purchase invoice or GST trail',
        'Third-party malpractice liability (covered under separate professional policy)'
      ],
      coveredItemsHi: [
        'आग, पानी या वोल्टेज सर्ज से खराब हुई दवाइयों के स्टॉक पर ₹1,80,000 तक सुरक्षा',
        'इंसुलिन/वैक्सीन फ्रिज कंप्रेसर और बिलिंग मशीन पर ₹55,000 तक कवर',
        'बिजली/मौसम अलर्ट मैच होने पर ₹5,000 तक के छोटे क्लेम की तेज़ AI मंजूरी'
      ],
      notCoveredHi: [
        'एक्सपायरी डेट वाली दवाइयां या जानबूझकर फ्रिज बंद करने पर कवर नहीं मिलेगा',
        'बिना पक्के बिल/जीएसटी रिकॉर्ड वाले स्टॉक पर क्लेम मान्य नहीं होगा',
        'मेडिकल सलाह से जुड़ी देनदारी इस दुकान पॉलिसी में शामिल नहीं है'
      ]
    }
  },
  {
    id: 'gupta-dairy',
    name: 'Gupta Dairy & Milk Booth',
    owner: 'Manoj Gupta',
    city: 'DLF Phase 3, Gurugram',
    pinCode: '122002',
    mcc: '5451',
    category: 'Perishables & Morning Dairy',
    kycStatus: 'Verified (PAN + Bank + Shop Photo)',
    kycToken: 'PTM-KYC-7721D',
    device: 'Paytm Soundbox 3.0',
    activeDays30d: 30,
    avgDailySettlement: 6150,
    totalTxnsToday: 74,
    todaySettlement: 6380,
    weatherAlert: {
      source: 'IMD Gurugram Hyperlocal Feed',
      level: 'LOW',
      summary: 'Normal ambient temperature; peak morning dairy rush 06:00–10:30 IST'
    },
    settlementHistory7d: [
      { day: 'Thu', amount: 6020, txns: 71, event: null },
      { day: 'Fri', amount: 6290, txns: 75, event: null },
      { day: 'Sat', amount: 6780, txns: 81, event: null },
      { day: 'Sun', amount: 6910, txns: 83, event: null },
      { day: 'Mon', amount: 5980, txns: 69, event: null },
      { day: 'Tue', amount: 5890, txns: 68, event: 'Normal trading day (NO outage drop)' },
      { day: 'Wed', amount: 6380, txns: 74, event: null }
    ],
    defaultSampleShop: '/samples/kirana-shop.png',
    defaultSampleClaim: '/samples/freezer-shortcircuit.png',
    defaultClaimDesc: 'Power surge damaged deep freezer unit and spoiled dairy inventory yesterday.',
    baselineScan: {
      detectedAssets: [
        { name: 'Deep Freezer & Milk Chilling Cabinet', estValue: 64000, confidence: 0.94 },
        { name: 'Daily Dairy, Paneer & Confectionery Stock', estValue: 45000, confidence: 0.91 },
        { name: 'Paytm Soundbox 3.0 & Digital Scale', estValue: 11000, confidence: 0.96 }
      ],
      estimatedExposure: 120000,
      recommendedSumInsured: 120000,
      weeklyPremium: 49,
      riskScore: 38,
      riskBand: 'LOW',
      coveredItemsEn: [
        'Deep freezer short-circuit/compressor failure & spoiled dairy stock up to ₹1,00,000',
        'Counter equipment, digital scale & Paytm Soundbox hardware up to ₹20,000',
        'Instant UPI payout under ₹5,000 when damage + settlement dip corroborate'
      ],
      notCoveredEn: [
        'Unsold daily milk left unrefrigerated due to shop closure without power failure',
        'Wear-and-tear maintenance or gas refilling of old compressors',
        'External street vendor carts outside registered shop geo-tag'
      ],
      coveredItemsHi: [
        'डीप फ्रीज़र में शॉर्ट-सर्किट या खराबी से दूध/पनीर खराब होने पर ₹1,00,000 तक कवर',
        'डिजिटल कांटा और Paytm Soundbox उपकरण की सुरक्षा ₹20,000 तक',
        'नुकसान व बिक्री में गिरावट मैच होने पर ₹5,000 तक तुरंत UPI क्लेम सहायता'
      ],
      notCoveredHi: [
        'बिना बिजली फॉल्ट के दुकान बंद रखने से बचा दूध खराब होने पर कवर नहीं मिलेगा',
        'पुराने कंप्रेसर की सामान्य सर्विस या गैस रिफिलिंग इसमें शामिल नहीं है',
        'पंजीकृत दुकान के पते के बाहर के ठेले या स्टॉल पर यह पॉलिसी लागू नहीं होगी'
      ]
    }
  }
];

export function getMerchantById(id) {
  return MERCHANTS.find((m) => m.id === id) || MERCHANTS[0];
}
