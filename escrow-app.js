(function () {
  'use strict';

  var STORAGE_KEY = 'solar_mini_hub_escrow_v2';
  var KG_PER_CRATE = 25;
  var GRADING_FEE_PER_CRATE = 8;
  var COMMISSION_RATE = 0.02;
  var INSURANCE_RATE = 0.02;
  var SAFE_TEMP_MAX = 6.0;

  var $ = function (id) { return document.getElementById(id); };

  function inr(n) {
    return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  }

  function fmtTime(ts) {
    return new Date(ts).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function makeHash(seed) {
    var chars = '0123456789abcdef';
    var h = '0x';
    var s = Math.abs(seed * 2654435761) % 2147483647;
    for (var i = 0; i < 12; i++) {
      s = (s * 16807) % 2147483647;
      h += chars[s % 16];
    }
    return h;
  }

  function makeUtr(id, ts) {
    return 'UTR' + String(id) + String(ts).slice(-6);
  }

  function makeQRsvg(seed, size) {
    var s = Number(seed) || 401;
    var px = size || 68;
    var out = '<svg width="' + px + '" height="' + px + '" viewBox="-1 -1 23 23" role="img" aria-label="QR Batch #' + seed + '">';
    out += '<rect x="-1" y="-1" width="23" height="23" fill="#fff"/>';
    function rnd() {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    }
    function finder(x, y) {
      return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#3e0613"/>' +
             '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/>' +
             '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#3e0613"/>';
    }
    for (var y = 0; y < 21; y++) {
      for (var x = 0; x < 21; x++) {
        if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
        if (rnd() > 0.5) out += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#3e0613"/>';
      }
    }
    return out + finder(0, 0) + finder(14, 0) + finder(0, 14) + '</svg>';
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createSeedState() {
    var now = Date.now();
    var hr = 3600000;
    return {
      nextLotId: 407,
      nextBidId: 908,
      nextTxId: 5007,
      activeRole: 'buyer',
      activeBuyerId: 'B1',
      activeFarmerFilter: 'ALL',
      selectedLotId: 401,
      offlineMode: false,
      syncQueue: [],
      buyers: [
        { id: 'B1', name: 'Zepto Fresh Hub', type: 'Quick-Commerce', upi: 'zepto-nodal@icici', walletTotal: 280000 },
        { id: 'B2', name: 'Reliance Fresh B2B', type: 'Retail Chain', upi: 'rfresh-trade@hdfcbank', walletTotal: 350000 },
        { id: 'B3', name: 'Mother Dairy Safal', type: 'Co-op Buyer', upi: 'safal-escrow@sbi', walletTotal: 220000 },
        { id: 'B4', name: 'Kolar Mandi Lot-8', type: 'Commission Agent', upi: 'kolar-lot8@axisbank', walletTotal: 175000 }
      ],
      farmers: [
        { id: 'F1', name: 'Harpreet Singh', village: 'Kharar Cluster · Plot 14', upi: 'harpreet.fpo@oksbi' },
        { id: 'F2', name: 'Ramesh Patel', village: 'Sonipat · Bakhtawarpur', upi: 'ramesh.patel@ybl' },
        { id: 'F3', name: 'Sukhbir Kaur', village: 'Kharar · Plot 07', upi: 'sukhbir.kaur@okicici' },
        { id: 'F4', name: 'Meena Devi', village: 'Narela FPO · Plot 22', upi: 'meena.devi@paytm' }
      ],
      lots: [
        {
          id: 401,
          farmerId: 'F1',
          crop: 'Tomato (Hybrid)',
          crates: 16,
          lane: 'Fast (LED+NIR)',
          grade: 'A',
          brix: 6.4,
          moisturePct: 91.2,
          defectNotes: 'Color score 96/100 · Firmness pass',
          vaultSealId: 'SV-48H-401',
          reservePerKg: 38,
          coldRoomTemp: 4.1,
          clearanceDeadlineMs: now + 9.5 * hr,
          status: 'OPEN_AUCTION',
          bids: [
            {
              id: 904, buyerId: 'B2', buyerName: 'Reliance Fresh B2B',
              pricePerKg: 46, produceValue: 18400, buyerCommission: 368, transitInsurance: 368,
              totalLocked: 19136, timestamp: now - 14 * 60000, status: 'ESCROW_LOCKED'
            },
            {
              id: 901, buyerId: 'B1', buyerName: 'Zepto Fresh Hub',
              pricePerKg: 42, produceValue: 16800, buyerCommission: 336, transitInsurance: 336,
              totalLocked: 17472, timestamp: now - 35 * 60000, status: 'OUTBID_UNLOCKED'
            }
          ],
          settlement: null,
          transit: null
        },
        {
          id: 402,
          farmerId: 'F2',
          crop: 'Capsicum (Green)',
          crates: 14,
          lane: 'Deep-Scan (Ultrasound)',
          grade: 'A',
          brix: 5.8,
          moisturePct: 89.6,
          defectNotes: 'Ultrasound 0% internal rot · Export grade',
          vaultSealId: 'SV-48H-402',
          reservePerKg: 52,
          coldRoomTemp: 3.9,
          clearanceDeadlineMs: now + 5.2 * hr,
          status: 'OPEN_AUCTION',
          bids: [
            {
              id: 905, buyerId: 'B1', buyerName: 'Zepto Fresh Hub',
              pricePerKg: 62, produceValue: 21700, buyerCommission: 434, transitInsurance: 434,
              totalLocked: 22568, timestamp: now - 8 * 60000, status: 'ESCROW_LOCKED'
            }
          ],
          settlement: null,
          transit: null
        },
        {
          id: 403,
          farmerId: 'F3',
          crop: 'Green Chilli (G4)',
          crates: 12,
          lane: 'Fast (LED+NIR)',
          grade: 'B',
          brix: 7.1,
          moisturePct: 84.5,
          defectNotes: 'NIR capsaicin high · Minor surface scuff',
          vaultSealId: 'SV-48H-403',
          reservePerKg: 58,
          coldRoomTemp: 4.3,
          clearanceDeadlineMs: now + 17.8 * hr,
          status: 'OPEN_AUCTION',
          bids: [],
          settlement: null,
          transit: null
        },
        {
          id: 404,
          farmerId: 'F4',
          crop: 'Alphonso Mango',
          crates: 10,
          lane: 'Deep-Scan (Ultrasound)',
          grade: 'A',
          brix: 17.4,
          moisturePct: 81.0,
          defectNotes: 'Zero spongy tissue (Ultrasound verified)',
          vaultSealId: 'SV-48H-404',
          reservePerKg: 95,
          coldRoomTemp: 4.0,
          clearanceDeadlineMs: now + 12.0 * hr,
          status: 'SETTLED_IN_TRANSIT',
          bids: [
            {
              id: 903, buyerId: 'B3', buyerName: 'Mother Dairy Safal',
              pricePerKg: 112, produceValue: 28000, buyerCommission: 560, transitInsurance: 560,
              totalLocked: 29120, timestamp: now - 52 * 60000, status: 'SETTLED'
            }
          ],
          settlement: {
            settledAt: now - 40 * 60000,
            utr: makeUtr(404, now - 40 * 60000),
            txHash: makeHash(404),
            buyerId: 'B3',
            buyerName: 'Mother Dairy Safal',
            pricePerKg: 112,
            produceValue: 28000,
            buyerCommission: 560,
            gradingFee: 80,
            transitInsurance: 560,
            farmerPayout: 28000,
            farmerPayoutStatus: '100% PAID & PROTECTED',
            insuranceStatus: 'ACTIVE',
            sampleVerified: false
          },
          transit: {
            lockId: 'BT-LOCK-09',
            route: 'Kharar Mini-Hub → Chandigarh Safal Terminal (6.4 km)',
            progressPct: 45,
            tempLog: [
              { t: '01:05', c: 4.0 },
              { t: '01:15', c: 4.1 },
              { t: '01:25', c: 4.3 },
              { t: '01:35', c: 4.2 }
            ],
            breached: false,
            alerts: [
              { ts: now - 38 * 60000, text: 'PCM thermal blankets loaded. BT-LOCK-09 sealed at 4.0°C.', danger: false }
            ]
          }
        },
        {
          id: 405,
          farmerId: 'F1',
          crop: 'Okra (Bhindi)',
          crates: 18,
          lane: 'Fast (LED+NIR)',
          grade: '—',
          brix: null,
          moisturePct: null,
          defectNotes: 'Awaiting blind optical + NIR pass',
          vaultSealId: '',
          reservePerKg: 44,
          coldRoomTemp: 4.2,
          clearanceDeadlineMs: now + 24 * hr,
          status: 'PENDING_GRADE',
          bids: [],
          settlement: null,
          transit: null
        }
      ],
      ledger: [
        {
          id: 5001, timestamp: now - 55 * 60000, type: 'ESCROW_LOCK', lotId: 404,
          fromAccount: 'Mother Dairy Safal', toAccount: 'Nodal Escrow Vault',
          amount: 29120, txHash: makeHash(5001), note: 'Bid ₹112/kg (250 kg + 2% comm + 2% ins) locked'
        },
        {
          id: 5002, timestamp: now - 40 * 60000, type: 'FARMER_INSTANT_PAYOUT', lotId: 404,
          fromAccount: 'Nodal Escrow Vault', toAccount: 'Farmer Vault #404 (UPI)',
          amount: 28000, txHash: makeHash(5002), note: '100% principal released instantaneously'
        },
        {
          id: 5003, timestamp: now - 40 * 60000, type: 'HUB_FEE_SETTLEMENT', lotId: 404,
          fromAccount: 'Nodal Escrow Vault', toAccount: 'Solar Mini-Hub Account',
          amount: 640, txHash: makeHash(5003), note: '2% comm (₹560) + grading fee (₹80)'
        },
        {
          id: 5004, timestamp: now - 40 * 60000, type: 'INSURANCE_RESERVE', lotId: 404,
          fromAccount: 'Nodal Escrow Vault', toAccount: 'Transit Insurance Pool',
          amount: 560, txHash: makeHash(5004), note: '2% cold-chain coverage for BT-LOCK-09'
        },
        {
          id: 5005, timestamp: now - 35 * 60000, type: 'ESCROW_LOCK', lotId: 401,
          fromAccount: 'Zepto Fresh Hub', toAccount: 'Nodal Escrow Vault',
          amount: 17472, txHash: makeHash(5005), note: 'Bid ₹42/kg locked for Batch #401'
        },
        {
          id: 5006, timestamp: now - 14 * 60000, type: 'OUTBID_UNLOCK', lotId: 401,
          fromAccount: 'Nodal Escrow Vault', toAccount: 'Zepto Fresh Hub',
          amount: 17472, txHash: makeHash(5006), note: 'Outbid on #401 — funds auto-unlocked'
        },
        {
          id: 5007, timestamp: now - 14 * 60000, type: 'ESCROW_LOCK', lotId: 401,
          fromAccount: 'Reliance Fresh B2B', toAccount: 'Nodal Escrow Vault',
          amount: 19136, txHash: makeHash(5007), note: 'Bid ₹46/kg locked for Batch #401'
        },
        {
          id: 5008, timestamp: now - 8 * 60000, type: 'ESCROW_LOCK', lotId: 402,
          fromAccount: 'Zepto Fresh Hub', toAccount: 'Nodal Escrow Vault',
          amount: 22568, txHash: makeHash(5008), note: 'Bid ₹62/kg locked for Batch #402'
        }
      ]
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createSeedState();
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.lots) || !Array.isArray(parsed.buyers)) {
        return createSeedState();
      }
      return parsed;
    } catch (e) {
      return createSeedState();
    }
  }

  var state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore quota errors */
    }
  }

  /* ---- Financial & Escrow Calculations ---- */
  function getLotWeight(lot) {
    return lot.crates * KG_PER_CRATE;
  }

  function getTopBid(lot) {
    if (!lot.bids || !lot.bids.length) return null;
    return lot.bids[0];
  }

  function computeBidBreakdown(lot, pricePerKg) {
    var kg = getLotWeight(lot);
    var produceValue = Math.round(kg * pricePerKg);
    var buyerCommission = Math.round(produceValue * COMMISSION_RATE);
    var transitInsurance = Math.round(produceValue * INSURANCE_RATE);
    var totalLocked = produceValue + buyerCommission + transitInsurance;
    return {
      kg: kg,
      pricePerKg: pricePerKg,
      produceValue: produceValue,
      buyerCommission: buyerCommission,
      transitInsurance: transitInsurance,
      totalLocked: totalLocked
    };
  }

  function getBuyerLocked(buyerId) {
    return state.lots.reduce(function (sum, lot) {
      if (lot.status !== 'OPEN_AUCTION') return sum;
      var top = getTopBid(lot);
      if (top && top.buyerId === buyerId) return sum + top.totalLocked;
      return sum;
    }, 0);
  }

  function getBuyerAvailable(buyer) {
    return buyer.walletTotal - getBuyerLocked(buyer.id);
  }

  function getActiveBuyer() {
    return state.buyers.find(function (b) { return b.id === state.activeBuyerId; }) || state.buyers[0];
  }

  function getFarmer(farmerId) {
    return state.farmers.find(function (f) { return f.id === farmerId; }) || state.farmers[0];
  }

  function pushLedger(entry) {
    state.nextTxId = (state.nextTxId || 5010) + 1;
    var record = {
      id: state.nextTxId,
      timestamp: Date.now(),
      type: entry.type,
      lotId: entry.lotId || null,
      fromAccount: entry.fromAccount,
      toAccount: entry.toAccount,
      amount: Math.round(entry.amount),
      txHash: makeHash(state.nextTxId + Date.now() % 1000),
      note: entry.note
    };
    state.ledger.unshift(record);
    if (state.offlineMode) {
      state.syncQueue.push({ type: entry.type, lotId: entry.lotId, ts: record.timestamp });
    }
    return record;
  }

  function showToast(msg, kind) {
    var stack = $('toastStack');
    var el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3800);
  }

  /* ---- Core Escrow State Transitions ---- */
  function placeEscrowBid(lotId, buyerId, pricePerKg) {
    var lot = state.lots.find(function (l) { return l.id === lotId; });
    var buyer = state.buyers.find(function (b) { return b.id === buyerId; });
    if (!lot || !buyer || lot.status !== 'OPEN_AUCTION') return { ok: false, error: 'Lot is not open for bidding.' };

    var top = getTopBid(lot);
    var minRequiredPrice = top ? top.pricePerKg + 1 : lot.reservePerKg;
    if (!Number.isFinite(pricePerKg) || pricePerKg < minRequiredPrice) {
      return { ok: false, error: 'Minimum valid bid is ₹' + minRequiredPrice + '/kg.' };
    }

    var calc = computeBidBreakdown(lot, pricePerKg);
    var ownLockedOnLot = (top && top.buyerId === buyer.id) ? top.totalLocked : 0;
    var effectiveAvail = getBuyerAvailable(buyer) + ownLockedOnLot;
    if (effectiveAvail < calc.totalLocked) {
      return {
        ok: false,
        insufficient: true,
        error: 'Insufficient Escrow Balance. Need ' + inr(calc.totalLocked) + ', available ' + inr(effectiveAvail) + '.'
      };
    }

    if (top) {
      top.status = 'OUTBID_UNLOCKED';
      pushLedger({
        type: 'OUTBID_UNLOCK',
        lotId: lot.id,
        fromAccount: 'Nodal Escrow Vault',
        toAccount: top.buyerName,
        amount: top.totalLocked,
        note: 'Outbid at ₹' + pricePerKg + '/kg — escrow unlocked to ' + top.buyerName
      });
    }

    state.nextBidId = (state.nextBidId || 910) + 1;
    lot.bids.unshift({
      id: state.nextBidId,
      buyerId: buyer.id,
      buyerName: buyer.name,
      pricePerKg: pricePerKg,
      produceValue: calc.produceValue,
      buyerCommission: calc.buyerCommission,
      transitInsurance: calc.transitInsurance,
      totalLocked: calc.totalLocked,
      timestamp: Date.now(),
      status: 'ESCROW_LOCKED'
    });

    pushLedger({
      type: 'ESCROW_LOCK',
      lotId: lot.id,
      fromAccount: buyer.name,
      toAccount: 'Nodal Escrow Vault',
      amount: calc.totalLocked,
      note: 'Binding bid ₹' + pricePerKg + '/kg (' + calc.kg + ' kg + 2% comm + 2% ins)'
    });

    saveState();
    return { ok: true, calc: calc };
  }

  function settleLotEscrow(lotId) {
    var lot = state.lots.find(function (l) { return l.id === lotId; });
    if (!lot || lot.status !== 'OPEN_AUCTION') return false;
    var top = getTopBid(lot);
    if (!top) {
      showToast('No bids locked on Batch #' + lotId + ' yet.', 'warn');
      return false;
    }
    var buyer = state.buyers.find(function (b) { return b.id === top.buyerId; });
    if (!buyer) return false;

    var now = Date.now();
    var gradingFee = lot.crates * GRADING_FEE_PER_CRATE;
    var utr = makeUtr(lot.id, now);
    var txHash = makeHash(lot.id + now % 10000);

    /* Deduct locked escrow from winning buyer's wallet total */
    buyer.walletTotal = Math.max(0, buyer.walletTotal - top.totalLocked);
    top.status = 'SETTLED';
    lot.status = 'SETTLED_IN_TRANSIT';

    lot.settlement = {
      settledAt: now,
      utr: utr,
      txHash: txHash,
      buyerId: buyer.id,
      buyerName: buyer.name,
      pricePerKg: top.pricePerKg,
      produceValue: top.produceValue,
      buyerCommission: top.buyerCommission,
      gradingFee: gradingFee,
      transitInsurance: top.transitInsurance,
      farmerPayout: top.produceValue,
      farmerPayoutStatus: '100% PAID & PROTECTED',
      insuranceStatus: 'ACTIVE',
      sampleVerified: false
    };

    var lockNum = String(10 + (lot.id % 89)).padStart(2, '0');
    lot.transit = {
      lockId: 'BT-LOCK-' + lockNum,
      route: 'Kharar Mini-Hub → ' + buyer.name + ' Receiving Dock',
      progressPct: 15,
      tempLog: [
        { t: fmtTime(now).slice(0, 5), c: lot.coldRoomTemp }
      ],
      breached: false,
      alerts: [
        { ts: now, text: 'Escrow settled (' + utr + '). PCM blankets & BT-LOCK-' + lockNum + ' armed at ' + lot.coldRoomTemp + '°C.', danger: false }
      ]
    };

    pushLedger({
      type: 'FARMER_INSTANT_PAYOUT',
      lotId: lot.id,
      fromAccount: 'Nodal Escrow Vault',
      toAccount: 'Farmer Vault #' + lot.id + ' (UPI)',
      amount: top.produceValue,
      note: '100% produce payout instant release · ' + utr
    });

    pushLedger({
      type: 'HUB_FEE_SETTLEMENT',
      lotId: lot.id,
      fromAccount: 'Nodal Escrow Vault',
      toAccount: 'Solar Mini-Hub Account',
      amount: top.buyerCommission + gradingFee,
      note: '2% buyer comm (' + inr(top.buyerCommission) + ') + intake grading (' + inr(gradingFee) + ')'
    });

    pushLedger({
      type: 'INSURANCE_RESERVE',
      lotId: lot.id,
      fromAccount: 'Nodal Escrow Vault',
      toAccount: 'Transit Insurance Pool',
      amount: top.transitInsurance,
      note: '2% cold-transit protection for ' + lot.transit.lockId
    });

    saveState();
    renderAll();
    showToast('Batch #' + lot.id + ' settled! ' + inr(top.produceValue) + ' released 100% to farmer.');
    return true;
  }

  function advanceTransit(lotId) {
    var lot = state.lots.find(function (l) { return l.id === lotId; });
    if (!lot || lot.status !== 'SETTLED_IN_TRANSIT') return;
    var nextTemp = +(3.8 + Math.random() * 0.9).toFixed(1);
    lot.transit.tempLog.push({ t: fmtTime(Date.now()).slice(0, 5), c: nextTemp });
    if (lot.transit.tempLog.length > 10) lot.transit.tempLog.shift();
    lot.transit.progressPct = Math.min(100, lot.transit.progressPct + 30);

    if (lot.transit.progressPct >= 100) {
      lot.status = 'DELIVERED';
      lot.settlement.insuranceStatus = 'RELEASED';
      lot.transit.alerts.unshift({
        ts: Date.now(),
        text: 'Delivered within cold spec (' + nextTemp + '°C). Smart lock ' + lot.transit.lockId + ' unsealed by buyer.',
        danger: false
      });
      showToast('Batch #' + lot.id + ' delivered safely at ' + nextTemp + '°C.');
    } else {
      lot.transit.alerts.unshift({
        ts: Date.now(),
        text: '60s Bluetooth heartbeat: ' + nextTemp + '°C · PCM intact (' + lot.transit.progressPct + '% route).',
        danger: false
      });
    }
    saveState();
    renderAll();
  }

  function triggerTempSpike(lotId) {
    var lot = state.lots.find(function (l) { return l.id === lotId; });
    if (!lot || lot.status !== 'SETTLED_IN_TRANSIT') return;
    var spikeTemp = +(8.4 + Math.random() * 1.4).toFixed(1);
    lot.transit.tempLog.push({ t: fmtTime(Date.now()).slice(0, 5), c: spikeTemp });
    lot.transit.breached = true;
    lot.status = 'INSURANCE_REFUNDED';
    lot.settlement.insuranceStatus = 'AUTO_REFUNDED';

    var buyer = state.buyers.find(function (b) { return b.id === lot.settlement.buyerId; });
    var refundAmt = lot.settlement.produceValue;
    if (buyer) {
      buyer.walletTotal += refundAmt;
    }

    lot.transit.alerts.unshift({
      ts: Date.now(),
      text: 'ALERT: ' + spikeTemp + '°C (> 6.0°C limit)! WhatsApp/SMS dispatched. Auto-refund ' + inr(refundAmt) + ' credited to ' + lot.settlement.buyerName + '. Farmer payout 100% untouched.',
      danger: true
    });

    pushLedger({
      type: 'INSURANCE_AUTO_REFUND',
      lotId: lot.id,
      fromAccount: 'Transit Insurance Pool',
      toAccount: lot.settlement.buyerName,
      amount: refundAmt,
      note: 'Temp breach (' + spikeTemp + '°C) auto-refund · Farmer payout 100% protected'
    });

    saveState();
    renderAll();
    showToast('Temp spike ' + spikeTemp + '°C on #' + lot.id + ': Buyer auto-refunded, Farmer 100% protected.', 'warn');
  }

  function simulateCompetingBid() {
    var openLots = state.lots.filter(function (l) { return l.status === 'OPEN_AUCTION'; });
    if (!openLots.length) {
      showToast('No open lots available for simulated bid.', 'warn');
      return;
    }
    var lot = openLots[Math.floor(Math.random() * openLots.length)];
    var top = getTopBid(lot);
    var candidates = state.buyers.filter(function (b) { return !top || b.id !== top.buyerId; });
    var bidder = candidates[Math.floor(Math.random() * candidates.length)];
    var nextPrice = top ? top.pricePerKg + (2 + Math.floor(Math.random() * 4)) : lot.reservePerKg + 2;

    var res = placeEscrowBid(lot.id, bidder.id, nextPrice);
    if (res.ok) {
      state.selectedLotId = lot.id;
      renderAll();
      showToast(bidder.name + ' bid ₹' + nextPrice + '/kg on Batch #' + lot.id + ' (' + inr(res.calc.totalLocked) + ' locked)');
    } else {
      showToast(res.error, 'warn');
    }
  }

  /* ---- UI Rendering ---- */
  function renderTopKpis() {
    var lockedTvl = state.lots.reduce(function (s, l) {
      if (l.status !== 'OPEN_AUCTION') return s;
      var t = getTopBid(l);
      return s + (t ? t.totalLocked : 0);
    }, 0);
    var lockedLots = state.lots.filter(function (l) { return l.status === 'OPEN_AUCTION' && getTopBid(l); }).length;

    var paidLots = state.lots.filter(function (l) { return l.settlement; });
    var totalFarmerPaid = paidLots.reduce(function (s, l) { return s + l.settlement.farmerPayout; }, 0);
    var totalHubRev = paidLots.reduce(function (s, l) { return s + l.settlement.buyerCommission + l.settlement.gradingFee; }, 0);
    var totalInsPool = paidLots.reduce(function (s, l) {
      return s + (l.settlement.insuranceStatus === 'AUTO_REFUNDED' ? 0 : l.settlement.transitInsurance);
    }, 0);

    $('kpiLocked').textContent = inr(lockedTvl);
    $('kpiLockedSub').textContent = lockedLots + ' open lot' + (lockedLots === 1 ? '' : 's') + ' with funds locked in escrow';
    $('kpiPaid').textContent = inr(totalFarmerPaid);
    $('kpiPaidSub').textContent = paidLots.length + ' settled lot' + (paidLots.length === 1 ? '' : 's') + ' · 0s hold period';
    $('kpiHubRev').textContent = inr(totalHubRev);
    $('kpiInsPool').textContent = inr(totalInsPool);

    $('badgeOpen').textContent = state.lots.filter(function (l) { return l.status === 'OPEN_AUCTION'; }).length;
    $('badgeFarmer').textContent = state.lots.length;
    $('badgeLedger').textContent = state.ledger.length;
    $('badgeTransit').textContent = state.lots.filter(function (l) {
      return l.status === 'SETTLED_IN_TRANSIT' || l.status === 'INSURANCE_REFUNDED' || l.status === 'DELIVERED';
    }).length;
  }

  function renderNetStatus() {
    var pill = $('netToggle');
    pill.classList.toggle('offline', state.offlineMode);
    $('netText').textContent = state.offlineMode
      ? 'Offline Edge (' + state.syncQueue.length + ' queued)'
      : 'Edge Sync: Online';
  }

  function renderActorControls() {
    var box = $('actorControls');
    if (state.activeRole === 'buyer') {
      box.innerHTML =
        '<label for="buyerSelect" style="font-size:.82rem;font-weight:700;color:var(--muted)">Acting Buyer:</label>' +
        '<select id="buyerSelect" class="actor-select">' +
        state.buyers.map(function (b) {
          return '<option value="' + b.id + '"' + (b.id === state.activeBuyerId ? ' selected' : '') + '>' +
            escapeHtml(b.name) + ' (' + escapeHtml(b.type) + ')</option>';
        }).join('') +
        '</select>' +
        '<button class="btn btn-primary btn-sm" id="btnOpenTopup" type="button">+ Top Up Escrow</button>';

      $('buyerSelect').addEventListener('change', function (e) {
        state.activeBuyerId = e.target.value;
        saveState();
        renderBuyerView();
      });
      $('btnOpenTopup').addEventListener('click', openTopupModal);
    } else if (state.activeRole === 'farmer') {
      box.innerHTML =
        '<label for="farmerSelect" style="font-size:.82rem;font-weight:700;color:var(--muted)">Farmer Vault Filter:</label>' +
        '<select id="farmerSelect" class="actor-select">' +
        '<option value="ALL"' + (state.activeFarmerFilter === 'ALL' ? ' selected' : '') + '>All Hub Farmers</option>' +
        state.farmers.map(function (f) {
          return '<option value="' + f.id + '"' + (f.id === state.activeFarmerFilter ? ' selected' : '') + '>' +
            escapeHtml(f.name) + ' · ' + escapeHtml(f.village) + '</option>';
        }).join('') +
        '</select>';

      $('farmerSelect').addEventListener('change', function (e) {
        state.activeFarmerFilter = e.target.value;
        saveState();
        renderFarmerView();
      });
    } else {
      box.innerHTML = '<span class="pill">Hub #01 · Kharar Solar Cluster · Cold Room 4.1°C</span>';
    }
  }

  function formatCountdown(deadlineMs) {
    var diff = Math.max(0, deadlineMs - Date.now());
    var h = Math.floor(diff / 3600000);
    var m = Math.floor((diff % 3600000) / 60000);
    var s = Math.floor((diff % 60000) / 1000);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderBuyerView() {
    var buyer = getActiveBuyer();
    var locked = getBuyerLocked(buyer.id);
    var avail = buyer.walletTotal - locked;

    $('buyerWalletBox').innerHTML =
      '<div class="wallet-top">' +
        '<div><div class="wallet-name">' + escapeHtml(buyer.name) + '</div>' +
        '<div class="wallet-sub">' + escapeHtml(buyer.type) + ' · ' + escapeHtml(buyer.upi) + '</div></div>' +
        '<span class="brand-tag">KYC Verified</span>' +
      '</div>' +
      '<div class="wallet-grid">' +
        '<div><small>Available</small><b class="num">' + inr(avail) + '</b></div>' +
        '<div><small>Locked in Bids</small><b class="num">' + inr(locked) + '</b></div>' +
        '<div><small>Wallet Total</small><b class="num">' + inr(buyer.walletTotal) + '</b></div>' +
      '</div>';

    var q = ($('filterSearch').value || '').trim().toLowerCase();
    var gFilter = $('filterGrade').value;
    var sortBy = $('filterSort').value;

    var openLots = state.lots.filter(function (l) {
      if (l.status !== 'OPEN_AUCTION') return false;
      if (gFilter !== 'ALL' && l.grade !== gFilter) return false;
      if (q && ('#' + l.id + ' ' + l.crop).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    openLots.sort(function (a, b) {
      if (sortBy === 'highest') {
        var pa = getTopBid(a) ? getTopBid(a).pricePerKg : a.reservePerKg;
        var pb = getTopBid(b) ? getTopBid(b).pricePerKg : b.reservePerKg;
        return pb - pa;
      }
      if (sortBy === 'weight') return b.crates - a.crates;
      return a.clearanceDeadlineMs - b.clearanceDeadlineMs;
    });

    if (!openLots.some(function (l) { return l.id === state.selectedLotId; }) && openLots.length) {
      state.selectedLotId = openLots[0].id;
    }

    var listEl = $('auctionList');
    if (!openLots.length) {
      listEl.innerHTML = '<div class="card tint"><p style="color:var(--muted)">No open cold-room batches match this filter. Register &amp; grade a new lot in Farmer QR Portal.</p></div>';
    } else {
      listEl.innerHTML = openLots.map(function (lot) {
        var top = getTopBid(lot);
        var kg = getLotWeight(lot);
        var activePrice = top ? top.pricePerKg : lot.reservePerKg;
        var isLeading = top && top.buyerId === buyer.id;
        var gradeCls = lot.grade === 'A' ? 'grade-a' : (lot.grade === 'B' ? 'grade-b' : 'grade-c');

        return '<article class="lot-card' + (lot.id === state.selectedLotId ? ' selected' : '') + '" data-lot-id="' + lot.id + '">' +
          '<div class="lot-top">' +
            '<div>' +
              '<div class="lot-id">Batch #' + lot.id + ' · <span class="lot-crop">' + escapeHtml(lot.crop) + '</span></div>' +
              '<div style="font-size:.8rem;color:var(--muted)">Identity Hidden (QR Anonymized) · Seal ' + escapeHtml(lot.vaultSealId) + '</div>' +
            '</div>' +
            '<div class="badge-row">' +
              '<span class="pill ' + gradeCls + '">Grade ' + lot.grade + '</span>' +
              '<span class="pill' + (lot.lane.indexOf('Deep') > -1 ? ' deep' : '') + '">' + escapeHtml(lot.lane) + '</span>' +
              (isLeading ? '<span class="pill escrow">You Lead</span>' : '') +
            '</div>' +
          '</div>' +
          '<div class="lot-metrics">' +
            '<div><small>Lot Weight</small><b class="num">' + kg + ' kg (' + lot.crates + ' cr)</b></div>' +
            '<div><small>' + (top ? 'Highest Bid' : 'Reserve Price') + '</small><b class="num">₹' + activePrice + '/kg</b></div>' +
            '<div><small>Brix / Temp</small><b class="num">' + lot.brix + '% · ' + lot.coldRoomTemp + '°C</b></div>' +
            '<div><small>24h Clearance</small><b class="num" data-countdown="' + lot.clearanceDeadlineMs + '">' + formatCountdown(lot.clearanceDeadlineMs) + '</b></div>' +
          '</div>' +
          '<div class="lot-footer">' +
            '<span>' + escapeHtml(lot.defectNotes) + '</span>' +
            '<span>' + (top ? 'Escrow Locked: <strong>' + inr(top.totalLocked) + '</strong> (' + escapeHtml(top.buyerName) + ')' : 'No bids yet — open at reserve') + '</span>' +
          '</div>' +
        '</article>';
      }).join('');

      listEl.querySelectorAll('.lot-card').forEach(function (card) {
        card.addEventListener('click', function () {
          state.selectedLotId = Number(card.getAttribute('data-lot-id'));
          saveState();
          renderBuyerView();
        });
      });
    }

    renderBidTicket();
  }

  function renderBidTicket() {
    var card = $('bidTicketCard');
    var lot = state.lots.find(function (l) { return l.id === state.selectedLotId && l.status === 'OPEN_AUCTION'; });
    if (!lot) {
      card.innerHTML = '<h2 class="card-title">Escrow Bid Ticket</h2><p class="card-sub" style="margin-top:6px">Select an open batch from the auction floor to inspect escrow breakdown and place a binding bid.</p>';
      return;
    }

    var buyer = getActiveBuyer();
    var top = getTopBid(lot);
    var minPrice = top ? top.pricePerKg + 1 : lot.reservePerKg;
    var defaultPrice = minPrice + 1;

    card.innerHTML =
      '<div class="card-head" style="margin-bottom:10px">' +
        '<div><h2 class="card-title">Bid Ticket · Batch #' + lot.id + '</h2>' +
        '<p class="card-sub">' + escapeHtml(lot.crop) + ' · ' + getLotWeight(lot) + ' kg · Grade ' + lot.grade + '</p></div>' +
        '<span class="pill">48h Sample ' + escapeHtml(lot.vaultSealId) + '</span>' +
      '</div>' +
      '<div class="lock-banner"><strong>Escrow-Locked Bidding:</strong> Bid value + 2% commission + 2% transit insurance locks immediately in nodal escrow. Outbid funds unlock automatically.</div>' +
      '<div class="field">' +
        '<label for="bidPriceInput"><span>Your Bid (₹ / kg)</span><span>Min: ₹' + minPrice + '/kg</span></label>' +
        '<input id="bidPriceInput" type="number" min="' + minPrice + '" step="1" value="' + defaultPrice + '">' +
        '<div class="quick-bids">' +
          '<button class="qbid" type="button" data-inc="0">Min (₹' + minPrice + ')</button>' +
          '<button class="qbid" type="button" data-inc="2">+₹2</button>' +
          '<button class="qbid" type="button" data-inc="5">+₹5</button>' +
          '<button class="qbid" type="button" data-inc="10">+₹10</button>' +
        '</div>' +
      '</div>' +
      '<div class="breakdown" id="bidBreakdownBox"></div>' +
      '<div id="bidErrorMsg" style="color:var(--danger);font-size:.82rem;font-weight:700;margin-bottom:8px" hidden></div>' +
      '<div style="display:grid;gap:8px">' +
        '<button class="btn btn-primary" id="btnPlaceBid" type="button">Lock Funds &amp; Place Binding Bid</button>' +
        (top ? '<button class="btn btn-ok" id="btnHubSettle" type="button">Accept Top Bid (₹' + top.pricePerKg + '/kg) &amp; Release 100% to Farmer</button>' : '') +
      '</div>' +
      '<div class="bid-history">' +
        '<h4>Live Escrow Bid History (' + lot.bids.length + ')</h4>' +
        '<div class="bid-feed">' +
        (lot.bids.length ? lot.bids.map(function (b, idx) {
          return '<div class="bid-row' + (idx === 0 ? ' top' : '') + '">' +
            '<div><strong>' + escapeHtml(b.buyerName) + '</strong><br><small style="color:var(--muted)">' + fmtTime(b.timestamp) + ' · ' + b.status.replace(/_/g, ' ') + '</small></div>' +
            '<div style="text-align:right"><strong class="num">₹' + b.pricePerKg + '/kg</strong><br><small class="num" style="color:var(--muted)">' + inr(b.totalLocked) + '</small></div>' +
          '</div>';
        }).join('') : '<p style="font-size:.82rem;color:var(--muted)">No bids placed yet. Place the opening bid at reserve ₹' + lot.reservePerKg + '/kg.</p>') +
        '</div>' +
      '</div>';

    var input = $('bidPriceInput');
    function updateBreakdown() {
      var p = Number(input.value) || 0;
      var c = computeBidBreakdown(lot, p);
      $('bidBreakdownBox').innerHTML =
        '<div class="brow"><span>100% Farmer Produce Value (' + c.kg + ' kg × ₹' + p + ')</span><strong class="num">' + inr(c.produceValue) + '</strong></div>' +
        '<div class="brow"><span>Hub Auction Commission (2%)</span><span class="num">' + inr(c.buyerCommission) + '</span></div>' +
        '<div class="brow"><span>Cold-Transit Auto Insurance (2%)</span><span class="num">' + inr(c.transitInsurance) + '</span></div>' +
        '<div class="brow total"><span>Total Escrow Lock Required</span><span class="num">' + inr(c.totalLocked) + '</span></div>';
    }
    updateBreakdown();
    input.addEventListener('input', updateBreakdown);

    card.querySelectorAll('.qbid').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inc = Number(btn.getAttribute('data-inc'));
        input.value = minPrice + inc;
        updateBreakdown();
      });
    });

    $('btnPlaceBid').addEventListener('click', function () {
      var res = placeEscrowBid(lot.id, buyer.id, Number(input.value));
      var errEl = $('bidErrorMsg');
      if (!res.ok) {
        errEl.hidden = false;
        errEl.textContent = res.error;
        if (res.insufficient) showToast(res.error, 'err');
        return;
      }
      errEl.hidden = true;
      renderAll();
      showToast('Escrow locked ' + inr(res.calc.totalLocked) + ' for Batch #' + lot.id + ' at ₹' + res.calc.pricePerKg + '/kg!');
    });

    if ($('btnHubSettle')) {
      $('btnHubSettle').addEventListener('click', function () {
        settleLotEscrow(lot.id);
      });
    }
  }

  function renderFarmerView() {
    var pending = state.lots.filter(function (l) { return l.status === 'PENDING_GRADE'; });
    var grSel = $('grBatch');
    if (pending.length) {
      grSel.innerHTML = pending.map(function (l) {
        return '<option value="' + l.id + '">Batch #' + l.id + ' — ' + escapeHtml(l.crop) + ' (' + l.crates + ' crates · ' + escapeHtml(l.lane) + ')</option>';
      }).join('');
      $('btnApproveGrade').disabled = false;
    } else {
      grSel.innerHTML = '<option value="">No batches pending blind grading</option>';
      $('btnApproveGrade').disabled = true;
    }

    var visibleLots = state.lots.filter(function (l) {
      return state.activeFarmerFilter === 'ALL' || l.farmerId === state.activeFarmerFilter;
    });

    var listEl = $('farmerBatchList');
    if (!visibleLots.length) {
      listEl.innerHTML = '<p style="color:var(--muted)">No batches found for this farmer yet.</p>';
      return;
    }

    listEl.innerHTML = visibleLots.map(function (lot) {
      var farmer = getFarmer(lot.farmerId);
      var top = getTopBid(lot);
      var statusLabel = lot.status.replace(/_/g, ' ');
      var statusCls = lot.status === 'SETTLED_IN_TRANSIT' || lot.status === 'DELIVERED'
        ? 'grade-a'
        : (lot.status === 'INSURANCE_REFUNDED' ? 'danger' : (lot.status === 'OPEN_AUCTION' ? 'escrow' : 'grade-b'));

      var actionHtml = '';
      if (lot.status === 'OPEN_AUCTION' && top) {
        actionHtml = '<button class="btn btn-ok btn-sm" data-accept-lot="' + lot.id + '" type="button">Accept ₹' + top.pricePerKg + '/kg &amp; Release ' + inr(top.produceValue) + '</button>';
      } else if (lot.settlement) {
        actionHtml = '<button class="btn btn-secondary btn-sm" data-receipt-lot="' + lot.id + '" type="button">View QR &amp; Escrow Receipt</button>';
      }

      return '<article class="lot-card">' +
        '<div style="display:flex;gap:14px;align-items:flex-start">' +
          '<div style="flex:none">' + makeQRsvg(lot.id, 62) + '</div>' +
          '<div style="flex:1;min-width:0">' +
            '<div class="lot-top" style="margin-bottom:6px">' +
              '<div>' +
                '<div class="lot-id">Batch #' + lot.id + ' · <span class="lot-crop">' + escapeHtml(lot.crop) + '</span></div>' +
                '<div style="font-size:.8rem;color:var(--muted)">Intake Vault PII: <strong>' + escapeHtml(farmer.name) + '</strong> (' + escapeHtml(farmer.village) + ')</div>' +
              '</div>' +
              '<span class="pill ' + statusCls + '">' + statusLabel + '</span>' +
            '</div>' +
            '<div style="font-size:.84rem;color:var(--muted);margin-bottom:8px">' +
              'Weight: <strong>' + getLotWeight(lot) + ' kg</strong> · Lane: <strong>' + escapeHtml(lot.lane) + '</strong>' +
              (lot.grade !== '—' ? ' · Grade: <strong>' + lot.grade + '</strong> (Brix ' + lot.brix + '%)' : '') +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
              '<div style="font-size:.86rem">' +
                (lot.settlement
                  ? '<span style="color:var(--ok);font-weight:800">100% Farmer Paid: ' + inr(lot.settlement.farmerPayout) + '</span> <span class="mono">(' + lot.settlement.utr + ')</span>'
                  : (top
                      ? 'Escrow Locked Bid: <strong>₹' + top.pricePerKg + '/kg (' + inr(top.produceValue) + ')</strong>'
                      : 'Reserve: ₹' + lot.reservePerKg + '/kg · ' + (lot.status === 'PENDING_GRADE' ? 'In Grading Queue' : 'Awaiting first bid'))) +
              '</div>' +
              actionHtml +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    listEl.querySelectorAll('[data-accept-lot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        settleLotEscrow(Number(btn.getAttribute('data-accept-lot')));
      });
    });

    listEl.querySelectorAll('[data-receipt-lot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openReceiptModal(Number(btn.getAttribute('data-receipt-lot')));
      });
    });
  }

  function renderLedgerView() {
    var filter = $('ledgerFilter').value;
    var rows = state.ledger.filter(function (tx) {
      return filter === 'ALL' || tx.type === filter;
    });

    $('ledgerBody').innerHTML = rows.map(function (tx) {
      var pillCls = 'pill';
      if (tx.type === 'FARMER_INSTANT_PAYOUT') pillCls = 'pill grade-a';
      else if (tx.type === 'ESCROW_LOCK') pillCls = 'pill escrow';
      else if (tx.type === 'INSURANCE_AUTO_REFUND') pillCls = 'pill danger';
      else if (tx.type === 'OUTBID_UNLOCK') pillCls = 'pill grade-b';

      return '<tr>' +
        '<td class="num">' + fmtTime(tx.timestamp) + '</td>' +
        '<td><span class="' + pillCls + '">' + tx.type.replace(/_/g, ' ') + '</span></td>' +
        '<td class="num">' + (tx.lotId ? '#' + tx.lotId : '—') + '</td>' +
        '<td>' + escapeHtml(tx.fromAccount) + ' → <strong>' + escapeHtml(tx.toAccount) + '</strong></td>' +
        '<td class="num"><strong>' + inr(tx.amount) + '</strong></td>' +
        '<td class="mono">' + escapeHtml(tx.txHash) + '</td>' +
        '<td>' + escapeHtml(tx.note) + '</td>' +
      '</tr>';
    }).join('');
  }

  function buildTempSparkline(tempLog) {
    var w = 340, h = 68, pad = 10;
    var pts = tempLog.map(function (pt, idx) {
      var x = tempLog.length === 1 ? w / 2 : pad + (idx / (tempLog.length - 1)) * (w - pad * 2);
      var clamped = Math.max(0, Math.min(11, pt.c));
      var y = h - pad - (clamped / 11) * (h - pad * 2);
      return { x: x, y: y, c: pt.c, t: pt.t };
    });
    var limitY = h - pad - (SAFE_TEMP_MAX / 11) * (h - pad * 2);
    var path = pts.map(function (p, i) { return (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
    var circles = pts.map(function (p) {
      var col = p.c > SAFE_TEMP_MAX ? '#b42318' : '#7a0c1e';
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="3.5" fill="' + col + '"><title>' + p.t + ': ' + p.c + '°C</title></circle>';
    }).join('');

    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:68px;display:block" role="img" aria-label="Temperature telemetry chart">' +
      '<line x1="0" y1="' + limitY.toFixed(1) + '" x2="' + w + '" y2="' + limitY.toFixed(1) + '" stroke="#b42318" stroke-dasharray="4 4" stroke-width="1.2"/>' +
      '<text x="4" y="' + (limitY - 3).toFixed(1) + '" font-size="9" fill="#b42318" font-weight="700">6.0°C Breach Threshold</text>' +
      '<path d="' + path + '" fill="none" stroke="#7a0c1e" stroke-width="2.2"/>' +
      circles +
    '</svg>';
  }

  function renderTransitView() {
    var active = state.lots.filter(function (l) {
      return l.status === 'SETTLED_IN_TRANSIT' || l.status === 'DELIVERED' || l.status === 'INSURANCE_REFUNDED';
    });

    var box = $('transitList');
    if (!active.length) {
      box.innerHTML = '<p style="color:var(--muted)">Settle an auction lot first to initialize PCM thermal transit and IoT lock telemetry.</p>';
      return;
    }

    box.innerHTML = active.map(function (lot) {
      var tr = lot.transit;
      var st = lot.settlement;
      var latestTemp = tr.tempLog[tr.tempLog.length - 1].c;
      var statusBadge = lot.status === 'INSURANCE_REFUNDED'
        ? '<span class="pill danger">TEMP BREACH · BUYER AUTO-REFUNDED</span>'
        : (lot.status === 'DELIVERED'
            ? '<span class="pill grade-a">DELIVERED WITHIN SPEC</span>'
            : '<span class="pill escrow">IN COLD TRANSIT · ' + tr.progressPct + '%</span>');

      return '<article class="transit-card' + (tr.breached ? ' breached' : '') + '">' +
        '<div class="lot-top">' +
          '<div>' +
            '<div class="lot-id">Batch #' + lot.id + ' · ' + escapeHtml(lot.crop) + ' (' + getLotWeight(lot) + ' kg)</div>' +
            '<div style="font-size:.82rem;color:var(--muted)">' + escapeHtml(tr.route) + ' · Lock: <strong>' + escapeHtml(tr.lockId) + '</strong> · PCM Blanket Active</div>' +
          '</div>' +
          '<div class="badge-row">' +
            statusBadge +
            '<span class="pill grade-a">Farmer Payout: ' + inr(st.farmerPayout) + ' (100% Protected)</span>' +
          '</div>' +
        '</div>' +
        '<div class="lot-metrics" style="margin-top:8px">' +
          '<div><small>Latest Temp</small><b class="num" style="color:' + (latestTemp > SAFE_TEMP_MAX ? 'var(--danger)' : 'var(--ok)') + '">' + latestTemp + '°C</b></div>' +
          '<div><small>Buyer Settlement</small><b class="num">' + escapeHtml(st.buyerName) + '</b></div>' +
          '<div><small>Insurance Status</small><b>' + st.insuranceStatus.replace(/_/g, ' ') + '</b></div>' +
          '<div><small>48h Sample Vault</small><b>' + escapeHtml(lot.vaultSealId) + (st.sampleVerified ? ' (Verified)' : '') + '</b></div>' +
        '</div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + tr.progressPct + '%"></div></div>' +
        '<div class="temp-chart">' + buildTempSparkline(tr.tempLog) + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
          (lot.status === 'SETTLED_IN_TRANSIT'
            ? '<button class="btn btn-primary btn-sm" data-advance="' + lot.id + '" type="button">Advance Transit (+15 min)</button>' +
              '<button class="btn btn-warn btn-sm" data-spike="' + lot.id + '" type="button">Simulate Temp Spike (&gt; 8.5°C)</button>'
            : '') +
          '<button class="btn btn-secondary btn-sm" data-verify-sample="' + lot.id + '" type="button">' +
            (st.sampleVerified ? '48h Sample Vault Verified ✓' : 'Verify 48h Sample Vault') +
          '</button>' +
          '<button class="btn btn-secondary btn-sm" data-receipt="' + lot.id + '" type="button">View Escrow Receipt</button>' +
        '</div>' +
        '<div class="alert-list">' +
          tr.alerts.slice(0, 3).map(function (a) {
            return '<div class="alert-item' + (a.danger ? ' danger' : '') + '">' + fmtTime(a.ts) + ' — ' + escapeHtml(a.text) + '</div>';
          }).join('') +
        '</div>' +
      '</article>';
    }).join('');

    box.querySelectorAll('[data-advance]').forEach(function (b) {
      b.addEventListener('click', function () { advanceTransit(Number(b.getAttribute('data-advance'))); });
    });
    box.querySelectorAll('[data-spike]').forEach(function (b) {
      b.addEventListener('click', function () { triggerTempSpike(Number(b.getAttribute('data-spike'))); });
    });
    box.querySelectorAll('[data-verify-sample]').forEach(function (b) {
      b.addEventListener('click', function () {
        var lot = state.lots.find(function (l) { return l.id === Number(b.getAttribute('data-verify-sample')); });
        if (!lot || !lot.settlement) return;
        lot.settlement.sampleVerified = true;
        lot.transit.alerts.unshift({
          ts: Date.now(),
          text: '48h Sample Vault (' + lot.vaultSealId + ') re-tested: matches AI Grade ' + lot.grade + ' (Brix ' + lot.brix + '%). Dispute closed.',
          danger: false
        });
        saveState();
        renderAll();
        showToast('48h Sample Vault verified for Batch #' + lot.id + '.');
      });
    });
    box.querySelectorAll('[data-receipt]').forEach(function (b) {
      b.addEventListener('click', function () { openReceiptModal(Number(b.getAttribute('data-receipt'))); });
    });
  }

  /* ---- Modals ---- */
  function openTopupModal() {
    var buyer = getActiveBuyer();
    $('topupBuyerName').value = buyer.name + ' (' + buyer.upi + ')';
    $('topupModal').hidden = false;
  }

  function closeTopupModal() {
    $('topupModal').hidden = true;
  }

  function openReceiptModal(lotId) {
    var lot = state.lots.find(function (l) { return l.id === lotId; });
    if (!lot || !lot.settlement) return;
    var farmer = getFarmer(lot.farmerId);
    var st = lot.settlement;

    $('receiptContent').innerHTML =
      '<div class="modal-head">' +
        '<h2 id="receiptTitle" class="card-title">Escrow &amp; QR Audit Receipt · Batch #' + lot.id + '</h2>' +
        '<button class="modal-close no-print" id="closeReceiptBtn" type="button" aria-label="Close">×</button>' +
      '</div>' +
      '<div class="qr-preview" style="margin-top:0;margin-bottom:14px">' +
        makeQRsvg(lot.id, 78) +
        '<div><strong>' + escapeHtml(lot.crop) + ' · ' + getLotWeight(lot) + ' kg (Grade ' + lot.grade + ')</strong>' +
        '<div style="font-size:.82rem;color:var(--muted)">Farmer: ' + escapeHtml(farmer.name) + ' (' + escapeHtml(farmer.upi) + ')</div>' +
        '<div class="mono" style="margin-top:4px">UTR: ' + escapeHtml(st.utr) + ' · Hash: ' + escapeHtml(st.txHash) + '</div></div>' +
      '</div>' +
      '<div class="breakdown">' +
        '<div class="brow"><span>Winning Buyer</span><strong>' + escapeHtml(st.buyerName) + '</strong></div>' +
        '<div class="brow"><span>Cleared Auction Rate</span><strong class="num">₹' + st.pricePerKg + '/kg</strong></div>' +
        '<div class="brow"><span>100% Farmer Instant Payout (' + escapeHtml(st.farmerPayoutStatus) + ')</span><strong class="num" style="color:var(--ok)">' + inr(st.farmerPayout) + '</strong></div>' +
        '<div class="brow"><span>Hub 2% Commission + Grading (₹8/crate)</span><span class="num">' + inr(st.buyerCommission + st.gradingFee) + '</span></div>' +
        '<div class="brow"><span>2% Transit Insurance (' + escapeHtml(st.insuranceStatus) + ')</span><span class="num">' + inr(st.transitInsurance) + '</span></div>' +
        '<div class="brow total"><span>48h Sample Vault Seal</span><span>' + escapeHtml(lot.vaultSealId) + '</span></div>' +
      '</div>' +
      '<div class="no-print" style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">' +
        '<button class="btn btn-secondary" id="printReceiptBtn" type="button">Print / Save PDF</button>' +
        '<button class="btn btn-primary" id="doneReceiptBtn" type="button">Done</button>' +
      '</div>';

    $('receiptModal').hidden = false;
    $('closeReceiptBtn').addEventListener('click', function () { $('receiptModal').hidden = true; });
    $('doneReceiptBtn').addEventListener('click', function () { $('receiptModal').hidden = true; });
    $('printReceiptBtn').addEventListener('click', function () { window.print(); });
  }

  /* ---- Export CSV ---- */
  function exportCsv() {
    var headers = ['TxID', 'Timestamp', 'Type', 'BatchID', 'From', 'To', 'AmountINR', 'TxHash', 'Note'];
    var lines = [headers.join(',')];
    state.ledger.forEach(function (tx) {
      var row = [
        tx.id,
        new Date(tx.timestamp).toISOString(),
        tx.type,
        tx.lotId || '',
        '"' + String(tx.fromAccount).replace(/"/g, '""') + '"',
        '"' + String(tx.toAccount).replace(/"/g, '""') + '"',
        tx.amount,
        tx.txHash,
        '"' + String(tx.note).replace(/"/g, '""') + '"'
      ];
      lines.push(row.join(','));
    });
    var blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'solar-mini-hub-escrow-ledger.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported ' + state.ledger.length + ' escrow ledger records to CSV.');
  }

  /* ---- Role & Master Render ---- */
  function setRole(role) {
    state.activeRole = role;
    document.querySelectorAll('.role-tab').forEach(function (tab) {
      var on = tab.getAttribute('data-role') === role;
      tab.classList.toggle('active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    ['buyer', 'farmer', 'ledger', 'transit'].forEach(function (r) {
      $('view-' + r).hidden = (r !== role);
    });
    saveState();
    renderActorControls();
    renderRoleView();
  }

  function renderRoleView() {
    if (state.activeRole === 'buyer') renderBuyerView();
    else if (state.activeRole === 'farmer') renderFarmerView();
    else if (state.activeRole === 'ledger') renderLedgerView();
    else if (state.activeRole === 'transit') renderTransitView();
  }

  function renderAll() {
    renderTopKpis();
    renderNetStatus();
    renderActorControls();
    renderRoleView();
  }

  /* ---- Event Wiring ---- */
  function initEvents() {
    document.querySelectorAll('.role-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        setRole(tab.getAttribute('data-role'));
      });
    });

    $('netToggle').addEventListener('click', function () {
      state.offlineMode = !state.offlineMode;
      if (!state.offlineMode && state.syncQueue.length) {
        var count = state.syncQueue.length;
        state.syncQueue = [];
        showToast('Reconnected! Synced ' + count + ' queued edge operation' + (count === 1 ? '' : 's') + ' to cloud.');
      } else if (state.offlineMode) {
        showToast('Offline Edge Mode active. Transactions queue locally on the hub server.', 'warn');
      }
      saveState();
      renderNetStatus();
    });

    $('btnResetDemo').addEventListener('click', function () {
      state = createSeedState();
      saveState();
      setRole('buyer');
      renderAll();
      showToast('Demo state reset to initial pilot cluster.');
    });

    $('btnSimMarket').addEventListener('click', simulateCompetingBid);
    $('filterSearch').addEventListener('input', renderBuyerView);
    $('filterGrade').addEventListener('change', renderBuyerView);
    $('filterSort').addEventListener('change', renderBuyerView);

    $('btnRegisterBatch').addEventListener('click', function () {
      var sel = $('inCrop');
      var opt = sel.options[sel.selectedIndex];
      var crop = opt.value;
      var reserve = Number(opt.getAttribute('data-base')) || 40;
      var crates = Math.max(2, Math.min(80, Number($('inCrates').value) || 12));
      var farmerId = state.activeFarmerFilter === 'ALL' ? state.farmers[0].id : state.activeFarmerFilter;
      var isDeep = Math.random() < 0.2;
      var id = state.nextLotId++;

      var newLot = {
        id: id,
        farmerId: farmerId,
        crop: crop,
        crates: crates,
        lane: isDeep ? 'Deep-Scan (Ultrasound)' : 'Fast (LED+NIR)',
        grade: '—',
        brix: null,
        moisturePct: null,
        defectNotes: 'Awaiting blind grading dock',
        vaultSealId: '',
        reservePerKg: reserve,
        coldRoomTemp: 4.1,
        clearanceDeadlineMs: Date.now() + 24 * 3600000,
        status: 'PENDING_GRADE',
        bids: [],
        settlement: null,
        transit: null
      };

      state.lots.unshift(newLot);
      saveState();
      renderAll();

      $('intakeQrOut').innerHTML =
        '<div class="qr-preview">' + makeQRsvg(id, 64) +
        '<div><strong>Batch #' + id + ' QR Clipped</strong><br>' +
        '<span style="font-size:.82rem;color:var(--muted)">Routed to ' + escapeHtml(newLot.lane) + ' · Farmer PII locked in Vault</span></div></div>';
      showToast('Batch #' + id + ' registered & queued for blind grading.');
    });

    $('btnApproveGrade').addEventListener('click', function () {
      var id = Number($('grBatch').value);
      var lot = state.lots.find(function (l) { return l.id === id && l.status === 'PENDING_GRADE'; });
      if (!lot) return;
      var grade = $('grGrade').value;
      lot.grade = grade;
      lot.brix = Number($('grBrix').value) || 6.4;
      lot.moisturePct = Number($('grMoist').value) || 90.0;
      lot.vaultSealId = 'SV-48H-' + lot.id;
      lot.defectNotes = lot.lane.indexOf('Deep') > -1
        ? 'Ultrasound verified · 0% subsurface bruising'
        : 'LED + NIR color & moisture verified';
      lot.clearanceDeadlineMs = Date.now() + 24 * 3600000;
      if (grade === 'B') lot.reservePerKg = Math.round(lot.reservePerKg * 0.85);
      if (grade === 'C') lot.reservePerKg = Math.round(lot.reservePerKg * 0.65);
      lot.status = 'OPEN_AUCTION';
      state.selectedLotId = lot.id;
      saveState();
      renderAll();
      showToast('Batch #' + lot.id + ' graded (' + grade + ') & listed on Live Auction Floor!');
    });

    $('ledgerFilter').addEventListener('change', renderLedgerView);
    $('btnExportCsv').addEventListener('click', exportCsv);

    /* Top-up Modal */
    $('closeTopup').addEventListener('click', closeTopupModal);
    $('cancelTopup').addEventListener('click', closeTopupModal);
    document.querySelectorAll('[data-topup]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $('topupAmount').value = Number(btn.getAttribute('data-topup'));
      });
    });
    $('confirmTopup').addEventListener('click', function () {
      var amt = Math.max(1000, Number($('topupAmount').value) || 0);
      var buyer = getActiveBuyer();
      buyer.walletTotal += amt;
      pushLedger({
        type: 'WALLET_TOPUP',
        lotId: null,
        fromAccount: $('topupMethod').value,
        toAccount: buyer.name,
        amount: amt,
        note: 'Nodal escrow wallet deposit'
      });
      saveState();
      closeTopupModal();
      renderAll();
      showToast(inr(amt) + ' credited to ' + buyer.name + ' escrow wallet.');
    });

    /* Close modals on backdrop click or Escape */
    ['topupModal', 'receiptModal'].forEach(function (mid) {
      $(mid).addEventListener('click', function (e) {
        if (e.target === $(mid)) $(mid).hidden = true;
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        $('topupModal').hidden = true;
        $('receiptModal').hidden = true;
      }
    });

    /* Live countdown ticker (in-place DOM update to preserve input focus) */
    setInterval(function () {
      document.querySelectorAll('[data-countdown]').forEach(function (el) {
        var deadline = Number(el.getAttribute('data-countdown'));
        if (deadline) el.textContent = formatCountdown(deadline);
      });
    }, 1000);
  }

  initEvents();
  setRole(state.activeRole || 'buyer');
  renderAll();
})();
