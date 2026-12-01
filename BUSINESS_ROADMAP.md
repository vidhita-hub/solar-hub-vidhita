# Solar Mini-Hub — From College Concept to Viable Business

This roadmap builds directly on the numbers and 5-layer architecture in [index.html](index.html) and pairs with the interactive 3D engineering model in [3d-model.html](3d-model.html).

---

## 1. Unit Economics Reality Check (What Must Change Before Raising Capital)

From the current model in `index.html`:
- **CapEx:** ₹6.75 – ₹7.85 Lakh (midpoint ₹7.30 Lakh)
- **Monthly OpEx:** ₹30,000 – ₹40,000/month
- **Base Revenue Assumption:** 2 MT/day × ₹20/kg × 2% commission × 30 days = ₹24,000/mo + ₹10,000–15,000/mo grading fees = **₹34,000 – ₹39,000/month**

### The Gap
At ₹34,000–₹39,000/month vs. ₹35,000–₹40,000/month OpEx:
- **Operating break-even** is tight (₹0 to ₹4,000/month surplus), and **CapEx payback** at midpoint ₹7.30 L takes 15+ years (or never at ₹40k OpEx).
- Real-world hubs also face seasonal utilization dips (monsoon / off-harvest months) and hardware maintenance reserves.

### 4 Concrete Levers to Make One Hub Investable (< 24-Month Payback)
1. **Target High-Value Perishables First (Not ₹20/kg Staples):**
   - Tomatoes, capsicum, chillies, okra, berries, grapes, mangoes, or cut flowers trade at **₹40–₹120/kg**.
   - At 2.5 MT/day × ₹50/kg × 3% total take-rate = **₹1,12,500/month** in trade commission alone.
2. **Add Tiered Cold-Storage Rental Fees Beyond 24 Hours:**
   - Keep the first 24h included for active auction lots, then charge **₹1.50–₹2.50/kg/day** for multi-day holding when farmers wait out price dips.
3. **Verify CapEx Realism for Solar + 3-MT Cold Room + NIR/Ultrasound:**
   - A 3-MT solar off-grid cold room with LiFePO4 battery backup in India typically costs **₹8–₹14 Lakh** alone unless paired with **thermal phase-change ice banks** instead of oversized batteries.
   - Replace expensive laboratory NIR/ultrasound units in V1 with:
     - **V1 Fast Lane:** Controlled-lighting RGB camera box + weight scale + handheld digital Brix/refractometer (~₹45,000–₹75,000).
     - **V1 Deep Scan:** Sampling destructive cut-check or targeted acoustic/pressure probe on 10–20% of lots until volume justifies custom NIR/ultrasound sensors.
4. **Tap Indian Agricultural Capital Subsidies (35%–50% CapEx Reduction):**
   - **PMFME / MIDH (Mission for Integrated Development of Horticulture)** & **Agriculture Infrastructure Fund (AIF)** provide 35–50% back-ended credit-linked subsidies and 3% interest subvention for cold storage and primary processing units, especially when partnered with an **FPO (Farmer Producer Organization)**.

---

## 2. Recommended Business & Legal Structure (India)

- **Start lean:** Register as a **Pvt. Ltd.** (if raising angel/VC/DST-NIDHI/BIRAC/RKVY-RAFTAAR grants) or partner directly with an existing **FPO** for your first pilot site so you don't spend scarce capital buying land.
- **Compliance Checklist:**
  - **APMC / e-NAM:** Check state mandi fee rules—operating as a **FPO-linked aggregation & grading center** or **direct farm-gate B2B processor** avoids mandi licensing friction in most states.
  - **Payment & Escrow:** Do not hold funds on your own balance sheet without RBI PA/PG compliance. Use a regulated **escrow / split-settlement API** (e.g., Razorpay Route / Cashfree / bank nodal escrow) instead of custom crypto/blockchain custody.
  - **Transit Insurance:** Partner with an existing agri/marine micro-insurance underwriter rather than self-insuring out of a 2% fee on your own balance sheet.

---

## 3. 90-Day Pilot Roadmap (Minimum Viable Hub)

1. **Days 1–30 — Lock One Crop Cluster & One Buyer Anchor:**
   - Pick 1 perishable cluster (e.g., tomato/capsicum belt near Nashik, Kolar, Sonipat, or Indore) and sign a Letter of Intent with 2–3 institutional buyers (quick-commerce, HoReCa, or mandi commission agents) who want graded crates.
2. **Days 31–60 — Build & Bench-Test the V1 Grading + QR Stack:**
   - Build the offline-capable QR intake + RGB grading lightbox + split-payout software.
   - Lease an existing small cold room or deploy a single 2–3 MT solar-thermal unit with a local vendor (e.g., Ecozen / Inficold / Promethean-style thermal storage architecture) instead of custom-building refrigeration from scratch.
3. **Days 61–90 — Run a 30-Day Live Pilot (Target: 1–2 MT/day):**
   - Measure 4 real metrics: (a) spoilage reduction %, (b) price premium earned by farmers vs. local mandi, (c) buyer dispute rate using the 48h sample vault, and (d) true daily kWh & unit economics.
