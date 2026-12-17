# Strategy — Pump.fun 6H Paper Sprint (Dec 16), entry e12

Board being answered (server board, 2026-12-17 11:44Z): our e6 at rank 10,
exactly the paid-10 cutoff, +85.508 SOL. Rank 11 at +74.140 SOL, buffer
+11.368 SOL, n=3044. The cutoff moves up as entries land; sitting exactly
on it means the next entry above 85.508 ends the paid place. e8/e9 were
check 16/0 in the reset waiter and e10/e11 check 16/0 on manual hold when
e12 was cut, none on the board, so none is proven. e12 queues behind them
with one method change against e11.

## The one change against e11

**Early-regime stop 0.66 → 0.68 of cost.** The strategy runs two regimes.
Early is equity under 21 SOL or the first 33,585 slots; a fresh 6h final
is 54,000 slots, so early covers most of the scored window and its stop
is the working stop. In that phase one locked slot is a fifth of the
breadth capacity and the cash in a falling position is not compounding in
the seed ladder. Cutting at 68% of cost returns both to the next seed
while the window is still long. Waiting for 66% pays only when the
position recovers, and a coin already down a third in the early phase is
rarely the runner the ladder compounds through its cost tiers. The late
stop stays 0.62: once equity has compounded, a deeper dip is affordable
and the position has a cushion.

The screen reads as a plateau, not a spike: 0.68 and 0.69 produce
identical dev numbers, 0.70 and 0.71 screen mean within 0.03 of 0.68,
and 0.67 is byte-identical to e11. Conditional versions of the same band
(stop at 0.68 only with negative flow, only after 200 slots, only under a
1.1 best mark, only under 85% of peak) all screen identical to the plain
0.68, so the plain rule ships.

## What did not change

e11's concentrated shape, whole: sniper budget 12 trips for the run
against the old 120, small-lane exits in 3 chunks, seed floor 2.8 SOL.
Breadth across many mints and ladder compounding untouched: breadth seeds
at 2% of equity, cost tiers latching at best mark 1.32/2/3/4.5, partial
banks selling 48% at mark 1.5/2/3/5/8x cost, skim above a 1.8x mark,
winner pyramid gated at a 2.2x best mark near the peak with strong flow,
adds into pullbacks with live flow, dead-flow exit at −3.5 SOL under 30
equity and −3.0 at or above it, probes promoting to the seed ladder at
1.3x, guardrail target 21 round trips, sell slippage capped at 3,000 bps,
cost targets capped at 0.45x real reserve.

Roughly sixty other variants screened below e11 or as exact no-ops this
round: bank fraction and marks, skim size/cadence/flow gating, trail
width, pyramid step/gate/flow, dip-add flow and price bands, seed
fractions and sizes, breadth goals, momentum band and return gate, seed
flow gate, reserve caps, probe/sniper promotion and size, conviction
slope, flow half-life, add cadence, breakeven locks, early-window length,
main-lane chunk counts, staged adds. `TEST_RESULTS.md` has the numbers.

## The honest cost

Local sim is an iteration tool, never board evidence. e12 dev mean
+89.583 and official key +90.611 sit above e11's +89.287 and +88.461,
drawdown 0.134 against 0.159, shape 1,187 fills / 49 mints against
1,192 / 49. Worst key sits below: 86.442 against 88.221. Rolling 6h
medians sit slightly below: 3.21/2.41/3.09/2.80 against
3.25/2.52/3.05/2.90, guardrail pass 12/11/12/12 of 13 for both. e12 buys
mean margin with worst-key depth. It does not claim the cutoff from
local numbers; the board decides after submit, and submission order
under Force_Last is the parent's call.

## Terms

10 SOL paper capital, at most 5 open positions, buys capped at 1% of a
coin's real reserve per batch, at most 16 orders per batch, 2-slot fill
latency, guardrails of 20 round-tripped coins and max drawdown at most
50%. Decisions read batch slots and events only: no clock, environment,
randomness or network. Two executions replay byte for byte.
