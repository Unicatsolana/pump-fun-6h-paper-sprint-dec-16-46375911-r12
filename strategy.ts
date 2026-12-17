// Pump.fun 6H Paper Sprint (Dec 16), entry e12:
// stop awal lebih ketat di atas bentuk e11.
//
// Angka yang dijawab entry ini dari board server
// 2026-12-17 11:44Z: e6 kita rank 10 persis di cutoff
// paid10 dengan +85,508 SOL, rank 11 +74,140 SOL,
// buffer +11,368 SOL, n=3044. Persis di garis berarti
// cutoff yang naik menggeser kita keluar tanpa kita
// bergerak; margin harus datang dari entry berikutnya,
// bukan dari berharap board diam. Antrean di depan
// e12: e8+e9 check 16/0 di waiter reset 18 Des,
// e10+e11 check 16/0 hold manual sesudah board e8/e9.
// Force_Last membuat submit menggantikan entry live.
// e8-e11 belum board = belum terbukti. e12 sama:
// belum terbukti sampai server menggrade-nya.
//
// Bentuk e11 dipertahankan karena bentuk itu yang
// meniru cutoff board sebelumnya (1.236 fills/51
// mints lawan e6 2.588/108): budget sniper keras 12
// trip total, exit lane kecil 3 chunk, seed floor
// 2,8 SOL, modal tinggal di seed ladder dan lane
// momentum, breadth banyak mint, runner compounding
// lewat tier target dan pyramid 2,2x. Tidak satu pun
// dari itu diubah di e12.
//
// Satu perubahan metode: stop early-regime naik dari
// 0,66 ke 0,68 cost. Alasan mekanismenya, bukan
// angka screen-nya: final adalah window 6h fresh,
// dan early regime (equity < 21 atau 33.585 slot
// pertama dari 54.000) menutup sebagian besar window
// itu. Di fase itu satu slot dari lima yang terkunci
// di posisi jatuh adalah seperlima kapasitas breadth,
// dan kas yang terkunci di sana tidak ikut compounding
// ladder. Memotong di 68% cost mengembalikan slot dan
// kas lebih awal ke seed berikutnya; menunggu 66%
// hanya membayar kalau posisi itu pulih, dan posisi
// yang sudah jatuh sepertiga di fase awal jarang
// jadi runner yang membayar ladder. Stop late tetap
// 0,62: sesudah equity compounding, posisi punya
// bantalan dan dip lebih dalam layak ditahan.
//
// Screen lokal kit dev tape, 8 failed-tx key + 13
// rolling 6h window, alat iterasi saja dan tidak
// pernah bukti board (rincian TEST_RESULTS.md):
// mean +89,583 lawan e11 +89,287, official +90,611
// lawan +88,461, fills/mints 1.187/49 lawan 1.192/49,
// drawdown dev 0,134 lawan 0,159. Plateau, bukan
// spike satu titik: 0,68 dan 0,69 identik, 0,70 dan
// 0,71 mean +89,559, sedangkan 0,67 persis e11.
// Biaya dinyatakan apa adanya: worst key 86,442
// lawan 88,221, rolling median 3,21/2,41/3,09/2,80
// lawan 3,25/2,52/3,05/2,90, pass guardrail sama
// 12/11/12/12. Varian lain yang discreen dan kalah
// ada di TEST_RESULTS.md: bank/skim/trail/pyramid/
// dip-add/seed/breadth/momentum band/flow half-life/
// add cadence/breakeven lock/early window semua di
// bawah atau no-op. e12 tidak mengklaim menembus
// cutoff dari angka lokal; klaim itu hanya board
// yang bisa memberi, sesudah submit.
//
// Syarat harness: modal paper 10 SOL, maks 5 posisi,
// buy maks 1% reserve asli per batch, maks 16 order
// per batch, latensi fill 2 slot, guardrail 20 coin
// round-trip dan drawdown maks 50%. Keputusan hanya
// membaca slot dan event batch: tanpa clock, env,
// random, network. Dua eksekusi replay persis sama.

import type { Batch, BotState, OrderInput } from './vendor/makefun-bot.ts';

const LAMPORTS = 1e9;
const NEVER = -1e9;

// Lane masuk coin. Coin mempertahankan lane-nya,
// kecuali probe dan sniper yang membuktikan diri
// naik ke seed ladder.
const LANE_MOMENTUM = 1;
const LANE_SEED = 2;
const LANE_PROBE = 3;
const LANE_SNIPER = 4;

// Konstanta bentuk e11, tidak diubah di e12.
const SNIPER_TRIP_BUDGET = 12;
const SEED_FLOOR_SOL = 2.8;
const SMALL_LANE_SELL_CHUNKS = 3;
// Satu-satunya perubahan e12: stop early 0,68.
const EARLY_STOP_MULT = 0.68;
const LATE_STOP_MULT = 0.62;

interface CoinMemory {
  bornSlot: number;
  launchPrice: number;
  tradeCount: number;
  buyCount: number;
  buyers: Set<string>;
  // Flow SOL bertanda, decay half-life 250 slot.
  flowSol: number;
  flowSlot: number;
  peakPrice: number;
  lastTradeSlot: number;
  enteredSlot: number;
  lastBuySlot: number;
  lastSkimSlot: number;
  exitedSlot: number;
  heldBefore: boolean;
  lane: number;
  bestMark: number;
  bankedRungs: Set<number>;
  conviction: number;
  // Riwayat harga secukupnya untuk lookback return
  // 200 slot; yang lebih tua dari 400 slot dibuang.
  prices: { slot: number; price: number }[];
  pricesFrom: number;
}

function freshCoin(slot: number): CoinMemory {
  return {
    bornSlot: slot, launchPrice: 0, tradeCount: 0, buyCount: 0,
    buyers: new Set(), flowSol: 0, flowSlot: slot, peakPrice: 0,
    lastTradeSlot: slot, enteredSlot: -1, lastBuySlot: NEVER,
    lastSkimSlot: NEVER, exitedSlot: NEVER, heldBefore: false,
    lane: 0, bestMark: 0, bankedRungs: new Set(), conviction: 1,
    prices: [], pricesFrom: 0,
  };
}

// Return harga sekarang lawan harga tercatat terbaru
// pada atau sebelum slot-horizon. -9 kalau coin belum
// punya harga setua itu.
function returnOver(
  coin: CoinMemory, slot: number, horizon: number, price: number,
): number {
  const target = slot - horizon;
  let lo = coin.pricesFrom;
  let hi = coin.prices.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (coin.prices[mid]!.slot <= target) { found = mid; lo = mid + 1; }
    else hi = mid - 1;
  }
  if (found < 0) return -9;
  const base = coin.prices[found]!.price;
  return base > 0 ? price / base - 1 : -9;
}

export function createStrategy() {
  const coins = new Map<string, CoinMemory>();
  const tripped = new Set<string>();
  const probeTripped = new Set<string>();
  const sniperTripped = new Set<string>();
  let peakEquity = 10;
  let firstSlot = -1;

  const memoryOf = (mint: string, slot: number): CoinMemory => {
    let coin = coins.get(mint);
    if (!coin) { coin = freshCoin(slot); coins.set(mint, coin); }
    return coin;
  };

  return (state: BotState, batch: Batch): OrderInput[] => {
    const slot = batch.slot;
    if (firstSlot < 0) firstSlot = slot;
    const orders: OrderInput[] = [];
    const txFee = Number(state.txFeeLamports()) / LAMPORTS;

    // Lipat event batch ke memori per coin.
    const tradedNow: string[] = [];
    for (const event of batch.events) {
      const coin = memoryOf(event.mint, slot);
      if (event.event === 'CreateEvent') {
        coin.bornSlot = slot;
        const tokens = Number(BigInt(event.virtual_token_reserves));
        coin.launchPrice = tokens > 0
          ? Number(BigInt(event.virtual_quote_reserves)) / tokens : 0;
        continue;
      }
      if (event.event !== 'TradeEvent') continue;
      tradedNow.push(event.mint);
      const amount = Number(BigInt(event.quote_amount)) / LAMPORTS;
      const decay = Math.pow(0.5, (slot - coin.flowSlot) / 250);
      coin.flowSol = coin.flowSol * decay + (event.is_buy ? amount : -amount);
      coin.flowSlot = slot;
      coin.tradeCount += 1;
      if (event.is_buy) { coin.buyCount += 1; coin.buyers.add(event.user); }
      coin.lastTradeSlot = slot;
      const tokens = Number(BigInt(event.virtual_token_reserves));
      const price = tokens > 0
        ? Number(BigInt(event.virtual_quote_reserves)) / tokens : 0;
      if (price > coin.peakPrice) coin.peakPrice = price;
      coin.prices.push({ slot, price });
      while (coin.pricesFrom < coin.prices.length &&
             coin.prices[coin.pricesFrom]!.slot < slot - 400) {
        coin.pricesFrom += 1;
      }
      if (coin.pricesFrom > 512) {
        coin.prices.splice(0, coin.pricesFrom);
        coin.pricesFrom = 0;
      }
    }
    // Fill sell yang mengosongkan posisi menutup satu
    // round trip melawan budget lane-nya.
    for (const fill of batch.fills) {
      if (fill.side === 'sell' && fill.status === 'filled' &&
          !state.positions.has(fill.mint)) {
        tripped.add(fill.mint);
        const lane = coins.get(fill.mint)?.lane;
        if (lane === LANE_PROBE) probeTripped.add(fill.mint);
        if (lane === LANE_SNIPER) sniperTripped.add(fill.mint);
      }
    }

    const priceOf = (mint: string): number => {
      const curve = state.curves.get(mint);
      if (!curve || curve.virtual_token_reserves === 0n) return 0;
      return Number(curve.virtual_quote_reserves) /
        Number(curve.virtual_token_reserves);
    };
    const reserveOf = (mint: string): number => {
      const curve = state.curves.get(mint);
      return curve ? Number(curve.real_quote_reserves) / LAMPORTS : 0;
    };
    // Hasil jual token sekarang, fee didekati 1,25%
    // all-in.
    const sellQuote = (mint: string, tokens: bigint): number => {
      const curve = state.curves.get(mint);
      if (!curve) return 0;
      const virtualQuote = Number(curve.virtual_quote_reserves) / LAMPORTS;
      const virtualTokens = Number(curve.virtual_token_reserves);
      const count = Number(tokens);
      if (virtualTokens <= 0 || count <= 0) return 0;
      return ((count * virtualQuote) / (virtualTokens + count)) * 0.9875;
    };
    // Penjualan terbesar yang tetap di bawah 92%
    // reserve asli, supaya satu exit tidak menguras
    // curve.
    const sellable = (mint: string, tokens: bigint): bigint => {
      const curve = state.curves.get(mint);
      if (!curve) return tokens;
      const virtualQuote = Number(curve.virtual_quote_reserves) / LAMPORTS;
      const virtualTokens = Number(curve.virtual_token_reserves);
      const capQuote = 0.92 * (Number(curve.real_quote_reserves) / LAMPORTS);
      if (virtualQuote <= capQuote) return tokens;
      const maxTokens = (capQuote * virtualTokens) / (virtualQuote - capQuote);
      return maxTokens >= Number(tokens)
        ? tokens : BigInt(Math.max(0, Math.floor(maxTokens)));
    };
    const flowNow = (coin: CoinMemory): number =>
      coin.flowSol * Math.pow(0.5, (slot - coin.flowSlot) / 250);

    // Equity menandai posisi di sell quote. Brake
    // drawdown mengecilkan ukuran baru sesudah jatuh
    // dari peak. Early regime, equity kecil atau
    // kira-kira 9 jam slot pertama yang menutup final
    // 6h fresh, memakai target breadth lebih sempit,
    // fraksi seed lebih besar, dan stop e12 0,68.
    let equity = Number(state.cash) / LAMPORTS;
    for (const [mint, holding] of state.positions) {
      equity += sellQuote(mint, holding.token_amount);
    }
    if (equity > peakEquity) peakEquity = equity;
    const drawdown = peakEquity > 0 ? 1 - equity / peakEquity : 0;
    const brake = drawdown > 0.32 ? 0.2 : drawdown > 0.2 ? 0.4 : 1;
    const early = equity < 21 || slot - firstSlot <= 33585;
    const breadthGoal = early ? 5 : 10;
    const stopMult = early ? EARLY_STOP_MULT : LATE_STOP_MULT;
    const seedFrac = early ? 0.36 : 0.25;
    // Garis dead-flow: -3,5 SOL selagi akun membangun,
    // -3,0 sesudah compounding lewat 30 SOL dan slot
    // mati berharga lebih mahal.
    const flowExitLine = equity >= 30 ? -3.0 : -3.5;

    let free = Number(state.freeCashLamports()) / LAMPORTS;
    const pendingBuy = new Map<string, number>();
    const pendingSell = new Set<string>();
    for (const pending of state.pending.values()) {
      if (pending.order.side === 'buy') {
        pendingBuy.set(
          pending.order.mint,
          (pendingBuy.get(pending.order.mint) ?? 0) +
            Number(BigInt(pending.order.quote_lamports)) / LAMPORTS,
        );
      } else pendingSell.add(pending.order.mint);
    }
    const committed = new Set<string>([
      ...state.positions.keys(), ...pendingBuy.keys(),
    ]);

    // Jual dalam chunk sama besar, melangkah ke curve
    // bukan menyeberanginya dalam satu order. Exit lane
    // utama 3 chunk selagi equity kecil, 6 sesudah
    // compounding lewat 30 SOL. Exit lane kecil (probe,
    // sniper) selalu 3: posisinya kecil, enam order
    // untuk keluar tidak membeli apa-apa. Sell cap
    // slippage 3.000 bps; fill yang menyeberangi curve
    // runtuh lebih buruk dari itu ditolak dan dicoba
    // lagi batch berikutnya.
    const queueSell = (mint: string, tokens: bigint): boolean => {
      if (tokens <= 0n || orders.length >= 16) return false;
      const amount = sellable(mint, tokens);
      if (amount <= 0n) return false;
      const lane = coins.get(mint)?.lane ?? 0;
      const wantChunks = lane >= LANE_PROBE
        ? SMALL_LANE_SELL_CHUNKS
        : equity >= 30 ? 6 : 3;
      const chunks = Math.max(1, Math.min(wantChunks, 16 - orders.length));
      let left = amount;
      for (let i = 0; i < chunks && left > 0n; i++) {
        const part = i === chunks - 1 ? left : amount / BigInt(chunks);
        if (part <= 0n) break;
        orders.push({
          side: 'sell', mint, token_amount: part, max_slippage_bps: 3000,
        });
        left -= part;
      }
      pendingSell.add(mint);
      return true;
    };

    const queueBuy = (mint: string, wantSol: number, lane = 0): boolean => {
      if (orders.length >= 16) return false;
      const cap = Number(state.maxBuyLamports(mint)) / LAMPORTS;
      const amount = Math.min(wantSol, cap, free - txFee);
      if (amount < 0.03) return false;
      orders.push({
        side: 'buy', mint,
        quote_lamports: BigInt(Math.floor(amount * LAMPORTS)),
        max_slippage_bps: 10_000,
      });
      free -= amount + txFee;
      const coin = memoryOf(mint, slot);
      coin.lastBuySlot = slot;
      if (!committed.has(mint)) {
        // Conviction dibaca sekali dari flow masuk lalu
        // dikunci: flow kuat menaikkan ukuran seluruh
        // ladder, flow lemah menurunkannya.
        const flow = flowNow(coin);
        coin.conviction = Math.max(0.7, Math.min(1.3, 1 + 0.3 * (flow / 8 - 1)));
        coin.enteredSlot = slot;
        coin.bestMark = 0;
        coin.bankedRungs.clear();
        if (lane !== 0) coin.lane = lane;
      }
      coin.heldBefore = true;
      committed.add(mint);
      return true;
    };

    // Urus posisi terbuka dulu: exit, bank, skim, lalu
    // add menuju target cost.
    const tierMarks = [1.32, 2.0, 3.0, 4.5];
    const tierFracs = [0.12, 0.35, 0.9, 1.8];
    const bankMarks = [1.5, 2, 3, 5, 8];
    for (const [mint, holding] of state.positions) {
      const coin = memoryOf(mint, slot);
      const curve = state.curves.get(mint);
      if (!curve || curve.complete) continue;
      const price = priceOf(mint);
      const cost = Number(holding.cost_lamports) / LAMPORTS;
      const mark = sellQuote(mint, holding.token_amount);
      const markMult = cost > 0 ? mark / cost : 0;
      if (markMult > coin.bestMark) coin.bestMark = markMult;
      const avgPrice = holding.token_amount > 0n
        ? (cost * LAMPORTS) / Number(holding.token_amount) : 0;
      const reserve = reserveOf(mint);
      const flow = flowNow(coin);

      // Posisi lane kecil yang membuktikan diri masuk
      // seed ladder, supaya target cost-nya compounding
      // selagi leg hidup, bukan banking kecil.
      if (coin.lane === LANE_PROBE && markMult >= 1.3) coin.lane = LANE_SEED;
      if (coin.lane === LANE_SNIPER && markMult >= 1.8) coin.lane = LANE_SEED;

      const trailHit =
        coin.bestMark >= 1.8 && coin.peakPrice > 0 &&
        price <= coin.peakPrice * 0.75;
      const smallLaneExit =
        (coin.lane === LANE_PROBE &&
          (markMult >= 1.06 ||
            mark <= cost * 0.9 ||
            (coin.enteredSlot > 0 && slot - coin.enteredSlot > 140))) ||
        (coin.lane === LANE_SNIPER &&
          (markMult >= 1.08 ||
            mark <= cost * 0.7 ||
            (coin.enteredSlot > 0 && slot - coin.enteredSlot > 120)));
      const shouldExit =
        smallLaneExit ||
        mark <= cost * stopMult ||
        trailHit ||
        reserve < 1.2 ||
        (flow < flowExitLine && price < coin.peakPrice * 0.85) ||
        slot - coin.lastTradeSlot > 3000 ||
        (coin.enteredSlot > 0 && slot - coin.enteredSlot > 800 &&
          mark < cost * 1.05);
      if (shouldExit) {
        if (!pendingSell.has(mint) && reserve >= 0.005 &&
            queueSell(mint, holding.token_amount)) {
          coin.exitedSlot = slot;
          coin.enteredSlot = -1;
        }
        continue;
      }

      if (!pendingSell.has(mint)) {
        let bankedNow = false;
        for (let i = 0; i < bankMarks.length; i++) {
          if (markMult >= bankMarks[i]! && !coin.bankedRungs.has(i)) {
            const part = BigInt(Math.floor(Number(holding.token_amount) * 0.48));
            if (part > 0n && queueSell(mint, part)) {
              coin.bankedRungs.add(i);
              coin.lastSkimSlot = slot;
              bankedNow = true;
            }
            break;
          }
        }
        if (!bankedNow && markMult >= 1.8 &&
            mark >= cost * 1.1 && slot - coin.lastSkimSlot >= 4) {
          const part = BigInt(Math.floor(Number(holding.token_amount) * 0.2));
          if (part > 0n && sellQuote(mint, part) > 0.02 &&
              queueSell(mint, part)) {
            coin.lastSkimSlot = slot;
          }
        }
      }

      // Target cost: fraksi equity dikunci best mark
      // sejauh ini, diskala conviction selagi equity
      // kecil, dicap lawan reserve asli coin supaya
      // exit tetap bisa dijual. Lane kecil tetap kecil
      // sampai promosi.
      let targetFrac = seedFrac;
      for (let i = 0; i < tierMarks.length; i++) {
        if (coin.bestMark >= tierMarks[i]!) targetFrac = tierFracs[i]!;
      }
      let target = Math.max(SEED_FLOOR_SOL, targetFrac * brake * equity);
      const fade = Math.max(0, Math.min(1, (30 - equity) / 15));
      target *= 1 + (coin.conviction - 1) * fade;
      if (coin.lane === LANE_PROBE) {
        target = Math.min(target, Math.max(0.05, 0.03 * equity));
      }
      if (coin.lane === LANE_SNIPER) {
        target = Math.min(target, Math.max(0.03, 0.01 * equity));
      }
      target = Math.min(target, 0.45 * reserve);
      const inFlight = pendingBuy.get(mint) ?? 0;
      const gap = target - cost - inFlight;
      // Add hanya rata-rata masuk pullback dengan flow
      // hidup: harga maks 1,4x cost rata-rata, min 0,7x
      // peak, flow decay min 2 SOL.
      const dipAdd =
        flow >= 2 &&
        (avgPrice === 0 || price <= avgPrice * 1.4) &&
        (coin.peakPrice === 0 || price >= coin.peakPrice * 0.7);
      // Pyramid winner: runner terbukti (best mark min
      // 2,2x cost) masih dalam 10% peak-nya dengan flow
      // hidup kuat boleh add ke kekuatan, satu langkah
      // 35% gap per slot.
      const pyramidAdd =
        !dipAdd &&
        coin.bestMark >= 2.2 &&
        flow >= 4 &&
        (avgPrice === 0 || price <= avgPrice * 2.2) &&
        (coin.peakPrice === 0 || price >= coin.peakPrice * 0.9);
      if (
        gap > 0 &&
        slot - coin.lastBuySlot >= 1 &&
        (dipAdd || pyramidAdd) &&
        (!early || returnOver(coin, slot, 50, price) >= -0.2) &&
        free > equity * 0.03
      ) {
        queueBuy(mint, pyramidAdd ? gap * 0.35 : gap);
      }
    }

    // Entry baru dari coin yang trade di batch ini.
    // Lane dicoba berurutan dan diskor di dalam band-nya,
    // jadi kandidat terbaik di batch memenangkan slot.
    // Re-entry hanya momentum, sesudah cooldown; lane
    // lain tidak pernah masuk lagi coin yang pernah
    // dipegang. Lane sniper berhenti permanen begitu
    // budget dua belas trip-nya habis.
    const seen = new Set<string>();
    const candidates: { mint: string; score: number; lane: number }[] = [];
    let committedMain = 0;
    for (const mint of committed) {
      if ((coins.get(mint)?.lane ?? 0) < LANE_PROBE) committedMain++;
    }
    const quality = (flow: number, reserve: number): number =>
      Math.min(0.4, Math.max(0, flow) / 40 + reserve / 400);
    const seedTrips = tripped.size - probeTripped.size - sniperTripped.size;
    for (const mint of tradedNow) {
      if (seen.has(mint) || committed.has(mint)) continue;
      seen.add(mint);
      const coin = coins.get(mint)!;
      const curve = state.curves.get(mint);
      if (!curve || curve.complete) continue;
      const reserve = reserveOf(mint);
      const price = priceOf(mint);
      const flow = flowNow(coin);
      const momentum =
        reserve >= 4 && reserve <= 60 &&
        coin.tradeCount >= 15 &&
        coin.buyers.size >= 10 &&
        coin.tradeCount > 0 && coin.buyCount / coin.tradeCount >= 0.5 &&
        flow >= 0.8 &&
        slot - coin.bornSlot <= 3000 &&
        (coin.launchPrice === 0 || price >= coin.launchPrice) &&
        (coin.peakPrice === 0 ||
          (price <= coin.peakPrice * 0.92 && price >= coin.peakPrice * 0.85)) &&
        returnOver(coin, slot, 200, price) >= 1.2 &&
        slot - coin.exitedSlot > 400;
      if (momentum) {
        candidates.push({
          mint, score: flow * Math.sqrt(reserve), lane: LANE_MOMENTUM,
        });
      } else if (
        seedTrips + committedMain < breadthGoal &&
        !coin.heldBefore &&
        reserve >= 4 && reserve <= 60 &&
        coin.tradeCount >= 15 &&
        coin.buyers.size >= 10 &&
        flow >= 2.5 &&
        slot - coin.bornSlot <= 3000
      ) {
        candidates.push({
          mint, score: -0.9 + quality(flow, reserve), lane: LANE_SEED,
        });
      } else if (
        tripped.size + committed.size < 21 &&
        committed.size < 3 &&
        !coin.heldBefore &&
        reserve >= 4 && reserve <= 60 &&
        coin.tradeCount >= 15 &&
        coin.buyers.size >= 10 &&
        flow >= 1 &&
        slot - coin.bornSlot <= 3000
      ) {
        candidates.push({
          mint, score: -2 + quality(flow, reserve), lane: LANE_PROBE,
        });
      } else if (
        sniperTripped.size + committed.size < SNIPER_TRIP_BUDGET &&
        equity >= 60 &&
        committed.size < 5 &&
        !coin.heldBefore &&
        reserve >= 0.5 && reserve <= 6 &&
        coin.tradeCount >= 3 &&
        coin.buyers.size >= 3 &&
        flow >= 0.2 &&
        slot - coin.bornSlot <= 600
      ) {
        candidates.push({
          mint, score: -3 + quality(flow, reserve), lane: LANE_SNIPER,
        });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    for (const candidate of candidates) {
      if (committed.size >= 5) break;
      if (free <= equity * 0.03) break;
      // Seed breadth 2% equity: cukup besar compounding
      // dari fill pertama, terbatas kalau coin mati.
      // Probe dan sniper tetap kecil; momentum masuk di
      // seed floor atau lebih.
      const want =
        candidate.lane === LANE_SNIPER ? Math.max(0.03, 0.01 * equity)
        : candidate.lane === LANE_PROBE ? Math.max(0.05, 0.03 * equity)
        : candidate.lane === LANE_SEED ? Math.max(0.05, 0.02 * equity)
        : Math.max(SEED_FLOOR_SOL, seedFrac * brake * equity);
      queueBuy(candidate.mint, want, candidate.lane);
    }

    return orders;
  };
}
