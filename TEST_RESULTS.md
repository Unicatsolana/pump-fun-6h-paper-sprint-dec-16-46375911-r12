# Test results — Pump.fun 6H Paper Sprint (Dec 16), entry e12

Board state being answered (server board, 2026-12-17 11:44Z): our e6 at
rank 10, exactly the paid-10 cutoff, +85.508 SOL. Rank 11 at +74.140 SOL,
buffer +11.368 SOL, n=3044. e8 and e9 were check 16/0 queued in the reset
waiter, e10 and e11 check 16/0 on manual hold behind the e8/e9 board,
none on the board. Every number below is local sim, an iteration tool
only. None of it is board evidence, and no local number here proves e12
holds above a rising cutoff. The final is a fresh 6h window, so the
screen weights rolling 6h windows and multi-key stability alongside the
dev path.

Method: the kit pilot local engine, reproduced first against e11's
published screen (official key +88.461 SOL, 1,192 fills, 49 mints, 8-key
mean +89.287, worst key +88.221). Dev scored as the mean over 8 failed-tx
keys (official seed plus keys 11/22/33/44/55/66/77), plus thirteen
rolling 6h windows cut from the dev tape (54,000 slots each, 27,000 step,
fresh 10 SOL, only mints created inside the window): median, guardrail
pass (20+ distinct round-tripped mints, drawdown at most 50%). The
shipped `strategy.ts` was then run through the same engine as shipped:
official +90.611163, 1,187 fills, 49 mints, 49 trips, drawdown 0.134,
and two reruns reproduced net and fills exactly. Deterministic, byte for
byte. `bun build` of the shipped `main.ts` succeeds.

## Diagnosis

e6 holds the last paid place with no margin above the line itself: the
buffer is all below, against rank 11, and the cutoff rises into e6 as
new entries land. The queue ahead of e12 holds two churn-shaped entries
(e8, e9), one more churn entry on hold (e10), and e11's concentrated
shape. e12 keeps e11's shape and asks where its remaining loss sits. The
early regime covers most of a fresh 6h final, and in that phase a slot
locked in a falling position is a fifth of the breadth capacity with its
cash out of the ladder. e11 waits until 66% of cost to cut it.

## What shipped

One change against e11, nothing else:

- **Early-regime stop 0.66 → 0.68 of cost.** Plateau: 0.68 and 0.69
  screen identically (mean +89.583, worst +86.442, official +90.611,
  1,187 fills); 0.70 and 0.71 screen mean +89.559, worst +86.226; 0.67
  is identical to e11. The late stop stays 0.62; tightening it to 0.66
  collapses mean to +76.39 and 0.70/0.70 to +56.09, so the change is
  early-only by evidence. Conditional band variants (cut at 0.68 only
  with negative flow, only after 200 slots, only under a 1.1 best mark,
  only under 85% of peak, only under 10 SOL reserve) all screen
  identical to plain 0.68, so the plain rule ships. Combining with the
  reserve-exit tweak below screens mean +89.614 but adds a second
  change for +0.03; left out.

| Entry | Dev mean | Dev worst | Official | Fills/mints | Roll med k11/22/33/44 | Pass |
|---|---|---|---|---|---|---|
| e6 (board rank 10) | +86.75 | +86.03 | +87.39 | 2,469 / 107 | 2.68/2.61/2.68/2.68 | 12/11/12/12 |
| e10 (queued) | +90.08 | +89.14 | +89.22 | 2,255 / 107 | 3.72/3.02/3.52/3.02 | 12/11/12/12 |
| e11 (queued) | +89.29 | +88.22 | +88.46 | 1,192 / 49 | 3.25/2.52/3.05/2.90 | 12/11/12/12 |
| **e12 shipped** | **+89.58** | **+86.44** | **+90.61** | **1,187 / 49** | **3.21/2.41/3.09/2.80** | **12/11/12/12** |

e12 dev nets by key: 90.6/90.9/86.4/87.3/86.8/92.9/90.8/90.9. Against
e11: mean +0.296, official +2.150, drawdown 0.134 against 0.159, fills
five fewer, mints unchanged. Worst key −1.779 and rolling medians
−0.04/−0.11/+0.04/−0.10. Guardrail pass unchanged, trips 21+ in every
rolling window. Harness-rejected orders on the official key: 329, in
line with e11's 325.

## Screened and rejected

Dev figures are 8-key means on the e11 stack (+89.287, worst +88.221)
unless noted. Roughly sixty variants across three rounds.

- **Reserve exit 1.2 → 0.8 SOL**: mean +89.318, worst +88.257, rolling
  medians identical to e11. The only other variant above e11 on mean,
  and it is +0.031 on one extra fill. Noise-sized; not shipped alone,
  and not stacked onto the stop change.
- **Sniper budget 16, or 12 + 8 late at equity 90**: mean +89.207 at
  1,240 fills / 53 mints, +89.042 at 1,288 / 57. Extra churn dilutes
  again, the same direction e11 cut. Sniper size 1.25% of equity, gate
  at equity 70, age 200, promotion at 1.5: all below.
- **Bank and skim**: bank fraction 0.40/0.52/0.56, first bank mark
  1.4/1.65, skim fraction 0.15/0.30, skim mark 1.6, skim cadence 2/8,
  skim only on negative flow: mean +84.21 to +88.97, all below. The
  48% bank at 1.5/2/3/5/8 and 20% skim above 1.8x stay.
- **Trail and breakeven locks**: trail at 80%/70% of peak, trail only
  on negative flow, breakeven lock at best mark 1.3/1.5: mean +47.09
  to +89.10. Locks strangle the runner the ladder compounds.
- **Pyramid**: step 0.25/0.50, gate 2.0, flow gate 3, peak band 0.85:
  no-ops or below. The pyramid rarely binds on this tape.
- **Adds**: dip flow gate 1/3, dip price band 1.2/1.6x average cost,
  staged adds at 0.6 gap, add cadence 2/4 slots: mean +40.27 to
  +88.86. Full-gap dip adds every slot stay.
- **Sizing and breadth**: seed fraction late 0.20/0.30, seed size
  1.5%/2.5% of equity, probe size 2%, breadth goal 9/11, reserve cap
  0.35/0.55, tier top 2.2, tier first mark 1.25/1.4, conviction slope
  0.15/0.45: below or no-op. Breadth and compounding stay as e11
  shipped them.
- **Entry gates**: momentum pullback band 0.80, return gate 0.8/1.6,
  seed flow gate 2.0/3.0, trade count 20, buyers 14, born window 2,000,
  momentum cooldown 200, guardrail target 23: below or no-op.
- **Regime and flow**: early window 27,000/40,000/47,000/all slots,
  early equity gate 25, flow half-life 180/350, drawdown brake tighter,
  dead-exit age 600, main-lane chunks 4/8: mean +54.23 to +88.61.
  The 33,585-slot early window and 250-slot flow decay stay.

Local sim is an iteration tool only; e12 board state remains unproven
until submitted and graded by the server.
