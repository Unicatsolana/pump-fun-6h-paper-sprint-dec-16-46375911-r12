# Cut the early loser at 68% — Pump.fun 6H Paper Sprint (Dec 16), entry e12

[![make.fun · u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)
[![rank](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/Unicatsolana/pump-fun-6h-paper-sprint-dec-16-46375911-r12/rank.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)
[![reward](https://make.fun/badge/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911/Unicatsolana/pump-fun-6h-paper-sprint-dec-16-46375911-r12/reward.svg)](https://make.fun/bounty/u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-pump-fun-6h-paper-sprint-dec-16-46375911)

A deterministic paper-trading bot for the `pumpfun-replay` harness: 10 SOL of
paper capital, at most 5 open positions, buys capped at 1% of a coin's real
SOL reserve per batch, 2-slot fill latency, scored on net PnL over a fresh 6h
window.

Server board at build time (2026-12-17 11:44Z): our e6 sits at rank 10,
exactly on the paid-10 cutoff, at +85.508 SOL. Rank 11 is +74.140 SOL, a
buffer of +11.368 SOL, n=3044. Exactly on the line is not a safe place to
sit: the cutoff rises as new entries land above it, and one entry over
85.508 pushes e6 out of the paid places without e6 moving. e8 and e9 were
check 16/0 queued in the reset waiter, e10 and e11 check 16/0 on manual
hold behind the e8/e9 board, none of them on the board yet. Under
Force_Last a submission replaces the live entry, so order is the parent's
call. e12 is the next entry behind that queue, and it changes one thing
against e11:

- **Early-regime stop 0.66 → 0.68 of cost.** The final is a fresh 6h
  window, and the early regime (equity under 21, or the first 33,585 of
  54,000 slots) covers most of it, so this stop is the one working in the
  final. A position down to 68% of cost in that phase gets cut there: the
  slot and the cash go back to the seed ladder and momentum lane while the
  window is still long, instead of waiting for 66% or a recovery that
  rarely turns into the runner the ladder compounds. The late stop stays
  0.62, where compounded equity can afford a deeper dip. Screened as a
  plateau: 0.68 and 0.69 identical, 0.70/0.71 within 0.03 mean, 0.67
  unchanged from e11.

Everything e11 built stays: sniper budget of 12 trips for the whole run,
small-lane exits in 3 chunks, seed floor 2.8 SOL, breadth seeds at 2% of
equity across many mints, partial banks selling 48% at mark 1.5/2/3/5/8x
cost, dead-flow exit tightening to −3.0 SOL at equity 30, winner pyramid
gated at a 2.2x best mark, skim above a 1.8x mark, adds into pullbacks
with live flow. The shape holds at 1,187 local fills / 49 mints against
e11's 1,192 / 49.

Local sim only, not board evidence: dev 8-key mean +89.583 SOL against
e11's +89.287, official key +90.611 against +88.461, drawdown 0.134
against 0.159. The cost, stated plainly: worst key 86.442 against 88.221,
rolling 6h medians 3.21/2.41/3.09/2.80 against 3.25/2.52/3.05/2.90,
guardrail pass 12/11/12/12 of 13 for both. e12 trades worst-key depth for
mean and official-key margin on the concentrated shape. Whether that
clears a rising cutoff is a board question, answered only after submit.
`TEST_RESULTS.md` carries the screen, `STRATEGY.md` the mechanism,
`AUDIT.md` the cutoff audit.
