# Claims table

One source of truth for every number the portfolio states about its four main boards.
Every page (site article, card, PDF, résumé, README, repo description) must agree with this
table. `tools/check-claims.js` reads the **Checker rules** at the end and fails the build when a
page breaks one.

Audited 15 Dec 2026 against: each repo's README "Status"/"Measured" section, BENCH.md,
bench_test/README.md and RevB/README.md; `dusk/` (articles, entry.json cards, résumé);
`tools/portfolio/content.js` (the PDF); the GitHub repo descriptions; the profile README.

**Labels:** `design` (target or rating, not tested) · `sim` (simulated) · `measured` (date,
condition) · `derived` (calculated from measurements) · `flown` · `not tested`.

**Status column:** ✅ every page agrees · ❌ mismatch (the pages that are wrong are named) ·
❓ needs Weymen's answer.

## FOC motor controller (Rev 1)

| Claim | Value | Label | Source | Status |
|---|---|---|---|---|
| Bus | 12S: 44.4 V nominal, 50.4 V full | design | README | ❌ card spec "12S bus", PDF TOC "12S, 10 A rms", repo description "12S" carry no label |
| Bus, continuous limit | 51 V (SMCJ51CA stand-off) | design | README | ❌ PDF says "56 V max" twice and "the 56 V design point" |
| TVS breakdown | ≥ 56.7 V | design (datasheet) | BENCH protection table | source of the PDF's "56 V"; it is not a rating |
| TVS clamp | up to 82.4 V, above the 65 V abs max of DRV8323 and LMR36520 | design (datasheet) | BENCH | ✅ README/BENCH only |
| Board absolute max | 65 V (DRV8323, LMR36520) | design (datasheet) | BENCH | ✅ |
| Highest bus tested | 30 V | measured 22 Nov 2026 | README, BENCH | ✅ |
| Phase current, design | 10 A RMS continuous, 14 A peak | design, not tested | README | ❌ card spec "10 A RMS", PDF TOC "10 A rms", repo description "10 A RMS" unlabelled |
| Phase current, tested | 10 A DC in one phase (parked rotor) at 30 V | measured 22 Nov 2026 | README, BENCH | ❌ article stat "10 A held per phase at 30 V", card summary, résumé and PDF drop "DC" |
| Control mode | Sensorless only (open-loop start → flux observer). Designed for the encoder, not proven: don't say sensored | measured | BENCH | ❌ card summary "sensored", repo description "Sensored FOC" |
| Speed | 3000 rpm, unloaded, sensorless | measured 22 Nov 2026 | BENCH | ✅ |
| Starts | 50 / 50 reached closed loop, 2.45 s ± 40 ms | measured | BENCH | ✅ |
| Current sense | within 1–2 % (3 A and 5 A holds) | measured | README, BENCH | ✅ |
| Low-side ringing | −10 V at default IDRIVE → −0.8 V at 190/380 mA | measured | README, BENCH | ✅ |
| Gate-driver short-circuit trip | ≈ 280 A at default → 0.13 V ≈ 48 A cold, 30 A hot | derived from 22 A measured trip | README, BENCH | ✅ |
| Firmware OC trip | 9.5 µs after sample, ≤ 50 µs worst case | measured | README, BENCH | ✅ |
| Heartbeat watchdog | 501 ms (500 ms set) | measured | README, BENCH | ✅ |
| FET case rise | +7.5 °C at 3 A, +10.2 °C at 5 A, 10 min | measured | BENCH | ✅ (PDF "+10 °C") |
| Bus ripple | 58–79 mV p-p, 1000–3000 rpm, 6–21 W | measured | BENCH | ✅ |
| Flux linkage | KV ≈ 282 rpm/V, within 0.5 % of firmware value | measured | BENCH | ✅ |
| Braking | 12 → 23 V bus at 3 A from 1000 rpm | measured | BENCH | ✅ |
| Switching edge | 25.5 ns rise, +0.11 V overshoot (PDF scope call-out) | measured, run B4/20261122_172801 | prep/scope.py | ✅ in raw data, not in BENCH |
| 12S bus, 10 A RMS, shaft load, encoder, CAN-FD | — | not tested | README Status | ✅ "not tested" on article, résumé, PDF (17 Dec) |
| Revision names | Rev 1 built; next is "Rev 2" | — | README, BENCH | ❌ PDF says "Rev B" |

## AeroDesign power board (Rev3, flown board)

| Claim | Value | Label | Source | Status |
|---|---|---|---|---|
| Output rating | 5 V, 15 A | design | README, BENCH | ❌ unlabelled: README intro "5 V / 15 A servo rail", article subtitle, card spec, PDF cover/hero, résumé (×2), repo description |
| Highest load tested | 1.9 A (limited by the DC load) | measured Nov 2026 | README, BENCH | ✅ |
| Input range | 2S–4S, 7–22 V | design | README | ✅ (article's "7–30 V" is the buck sheet's own design input, labelled as such) |
| UVLO on / off | 5.97–5.995 / 5.53–5.55 V (design 5.97 / 5.48) | measured | README, BENCH | ✅ |
| OVP off / on | 24.92–24.95 / 23.03–23.05 V (design 24.86 / 22.79) | measured | README, BENCH | ✅ |
| Efficiency | 94.4 / 93.8 / 92.4 / 91.0 % at 7.4 / 12 / 16.8 / 22 V, 1.9 A | measured | README, BENCH | ✅ |
| Load step | 1.55 A, 67–172 mV dip | measured | README, BENCH | ❌ PDF says "1.54 A" |
| Hot-plug peak | 30.5 V at 16.8 V in | measured | BENCH | ✅ |
| eFuse limit 17.81 A, 2 ms blanking | — | design, not tested | BENCH "Not tested" | ✅ |
| 2–15 A regulation, efficiency, ripple; 15 A thermal soak; real LiPo plug-in | — | not tested | BENCH | ✅ |
| Flown | one test flight, then several flights at SAE Aero Design 2025, Advanced Class, aircraft 221 | flown | Weymen, 16 Dec 2026 | ❌ card alt said "Aircraft 22"; PDF said "whole 2025 season" (fixed) |
| 2025 test record | smoke test and multimeter checks only; the board arrived the day before a test flight | — | Weymen, 16 Dec 2026 | ✅ |
| Team placing | 6th overall, Advanced Class 2025 | — | Weymen, 16 Dec 2026 | ✅ |

## DC electronic load

| Claim | Value | Label | Source | Status |
|---|---|---|---|---|
| Max current | 1.93 A (2.04 A hot); firmware cap 1.90 A | measured 21 Nov 2026 | README, BENCH | ✅ |
| Continuous power | ≈ 36 W (band 29–48 W) for Tj ≤ 125 °C, no fan | derived: thermal model fitted to the 10/20/30 W run (~23 min); 36 W itself was not run | BENCH test 7 | ✅ labelled "modelled" / "thermal model" on card, article, résumé, PDF (17 Dec) |
| Firmware/GUI limits | 35 W peak, ≈ 23 W continuous | design (enforced) | firmware/README | ✅ |
| Load steps | 11–16 µs (10–90 %), ≤ 1.5 % overshoot, 0.1–1.8 A | measured | README, BENCH | ❌ PDF says "≤ 0.6 %" (true for the 1.7 A step only) |
| Readback | ±10 mA to 1.9 A | measured | README | ✅ |
| Setpoint | ±7 mA calibrated (0–1.83 A), −8 % uncalibrated | measured | README | ✅ |
| Voltage readback | does not work (P2) | measured | README | ❌ PDF and card omit it |
| Next revision | none designed; the findings are enough to inform one. Do not cite Rev B targets (10 A, 150 W were never confirmed) | — | Weymen, 16 Dec 2026 | ❌ repo description, PDF, article, résumé (all fixed on the branch) |
| Rev B parts | "4 × IRFP250N" (résumé) | — | never decided (Weymen, 16 Dec) | ❌ removed |
| Rev A status | on hiatus; used as a bench tool | — | README | ❌ PDF TOC/role "Built, in use" without the hiatus |
| CAD tool | Altium | — | README | ❌ repo description says "KiCad" |
| Boards | two 4-layer boards | design | Weymen, 16 Dec 2026 | ✅ |

## Flight controller SoM (Rev A)

| Claim | Value | Label | Source | Status |
|---|---|---|---|---|
| State | Rev A ordered Dec 2026, not tested | — | README | ❌ PDF "design complete, not yet built/fabricated" |
| Firmware | none written; the UBC AeroDesign firmware team will port ArduPilot; Weymen designs the hardware and supports bring-up | — | Weymen, 16 Dec 2026 | ❌ README, article and PDF said hwdef files were drafted (fixed on the branch) |
| Parts | 151 (60 top, 91 bottom), export 30 Nov 2026 | design | README | ❌ article and PDF say 150 (59 top); article says export "15 Nov" |
| BGA | TFBGA-265 | design | README | ❌ résumé says "240-ball BGA" |
| eFuse limit | 1.1 A | design | README | ✅ |
| DRC | 0 violations, 30 Nov 2026 | measured (tool) | README | ✅ |

## Vestibular stimulator (Rev 1)

| Claim | Value | Label | Source | Status |
|---|---|---|---|---|
| State | Rev 1 ordered Dec 2026; dummy-load tests from Jan 2027 | — | article | ✅ |
| Output, rate, rails, isolation | ±5 mA ±1 %, ≥ 1 kHz, ±100 V rails, 7.0 mm barrier | design | article spec | ✅ labelled "Design" on card and article (17 Dec) |

## Shadow power modules (2023–24, other work)

| Claim | Value | Label | Source | Status |
|---|---|---|---|---|
| Output | 5 V, 15 A | design (from the power budget) | avionics-2024 article | ❌ card spec/summary and the schematic caption leave the label off |

## Site-wide

| Claim | Where | Status |
|---|---|---|
| "Boards I laid out, assembled, and debugged myself" | home lede | ❌ FOC and SoM were assembled by JLCPCB; SoM not yet debugged |
| Graduation | spring 2027 (ceremony week spans late May to early June); résumé "09/2021 – 06/2027" | ✅ |
| Firmware authorship | FOC: firmware, bench GUI, SPICE models and test scripts written by Claude, reviewed by Weymen (article, PDF "My role", repo docs/ai-workflow). DC load PDF role no longer lists firmware | ✅ (19 Dec) |

## Checker rules

`tools/check-claims.js` reads this block. Each line: `pattern => required nearby words`.
A page fails if the pattern appears and none of the required words are within 80 characters.

```rules
14-bit encoder => not tested
±5 mA => design
12S => design, target, built for, planned, not tested, untested, hasn't, has not, full
10 A RMS => design, target, not tested
10 A rms => design, target, not tested
15 A => design, rated, rating, power budget, at 15 A, not tested, 2 to 15 A, 2–15 A, 0–15 A, 0-15 A, soak, 15 A rating
150 W => target, design, plan, on hold, paused
56 V => FORBIDDEN
sensored => FORBIDDEN
in layout => FORBIDDEN
150 W => FORBIDDEN
IRFP250N => FORBIDDEN
hwdef.dat => FORBIDDEN
are drafted => FORBIDDEN
tested to 1.9 A => FORBIDDEN
runs ArduPilot => FORBIDDEN
running ArduPilot => FORBIDDEN
240-ball => FORBIDDEN
```

## Times and counts

Every duration and run count on the site, in the PDF and in the repos' READMEs, BENCH.md and AI-workflow pages. `check-claims` fails on any time or count that is not listed in the block below.

```numbers
# phrase                 # label · source
3 h 37 min               # measured · power board bench, run-folder timestamps, 21–22 Nov 2026
50 runs                  # measured · power board bench, run folders (10 aborted)
3 days                   # measured · power board plan to labelled report, workbook and commit dates
1–2 weeks                # est. · power board, same bench work by hand (Weymen's estimate)
3 h 55 min               # measured · DC load bench, 21 Nov 2026, 17:22–21:17
27 logged runs           # measured · DC load bench run folders
27 runs                  # measured · same
5 h 14 min               # measured · FOC bench day, 22 Nov 2026, first to last run folder
56 saved runs            # measured · FOC bench day
one day                  # measured · FOC bench day (site wording)
6 calendar days          # measured · FOC firmware, first commit to 0.6.1 (22–28 Sept)
five days                # measured · FOC, stale temperature reading (mistakes table)
3 runs                   # measured · FOC flux-linkage fit, PDF
three weeks              # plan · SoM layout phase as planned
four days                # ❓ SoM layout phase as done: measured or estimate? (ask Weymen)
two weeks                # SoM, hand re-routing after the scripted stage
15 h 43 min              # measured · SoloPix RevA restart to layout done, chat timestamps
44 h 28 min              # measured · SoloPix RevA restart to order
70 h 11 min              # measured · SoloPix first KiCad file to order
10 h 29 min              # measured · SoloPix routing, wall-clock
1–2 days                 # est. · SoloPix hands-on time (not logged)
2 runs                   # not a count of tests: SoloPix "layer-2 runs" (copper)
```
