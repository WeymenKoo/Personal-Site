---
title: Four-Channel Vestibular Stimulator
subtitle: A digitally controlled, four-channel electrical vestibular stimulator for VR motion research. UBC ELEC 491 capstone.
team: Capstone team JY063, for the UBC Sensorimotor Physiology Laboratory
role: Channel designer: simulation, client-board bring-up, Rev 1 schematic, layout and part selection
date: Rev 1 · Dec 2026
---

VR motion sickness comes largely from a mismatch between what the eyes see and what the inner ear reports. Electrical vestibular stimulation (EVS), a few milliamps passed through electrodes on the head, creates the sensation of head motion. The client's proof of concept is one analog-driven current pump, so it can only produce roll. This project turns it into a four-channel, digitally controlled bench-top stimulator that can steer the perceived rotation in pitch, yaw and roll by balancing currents across an electrode array.

![Render of the STIM Rev 1 board](cover.jpg#wide "STIM Rev 1: FPGA header and isolators on the left, the current channels in the middle, the electrode jacks on the right.")

**Status:** Rev 1 ordered from JLCPCB, December 2026. Bench testing starts January 2027. Every test is on electrical dummy loads; no device from this project is connected to a person.

| | |
|---|---|
| Output | up to `±5 mA` per channel (stretch `10 mA`), within `±1 %` of the command |
| Update rate | `≥ 1 kHz`, jitter `< 100 µs` |
| Channels | 4 current channels (E1–E4) and one shared return electrode |
| Rails | `±100 V` to the pumps, from a battery through isolated supplies |
| Control | Red Pitaya (Zynq 7020) FPGA over SPI, through a `7.0 mm` isolation barrier |
| Command / read-back | DAC81408 · ADS8688A |
| Board | 165 × 138 mm, 6 layers, 173 placements (top side) |
| Files | [Repository](https://github.com/WeymenKoo/Capstone-Stimulator-Channel) |

## The system

![System block diagram: lab PC, Red Pitaya, digital isolators, DAC, ADC, four current channels, electrodes and return; battery, isolated flyback and isolated DC-DC](system.png#wide "Only digital data crosses the barrier. Everything on the right runs from its own isolated supply.")

A lab PC sends waveforms over Ethernet to the Red Pitaya. Its FPGA runs the 1 kHz update and drives the board over SPI through ISO7741 / ISO7740 digital isolators. On the isolated side, the DAC commands four Howland current pumps (1 mA per volt), each with a current limiter and an output switch, and the ADC reads back every channel's current and voltage. A 3S Li-ion battery powers both sides.

## Starting point | The client board

The plan was to run seven acceptance tests (A1–A7: bias, accuracy, step, frequency response, output impedance, load reach, rail loss) on the client's single-channel board at ±30 V, each against an LTspice model of the same test.

![DC accuracy vs command, simulated at ±100 V into 1 kΩ: error within ±0.1 %](sim-accuracy.png "A2, accuracy: −0.09 % at ±5 mA (±100 V, 1 kΩ).")
![Step response, 0 to 2 mA, simulated at ±100 V into 1 kΩ](sim-step.png "A3, step: 1.65 µs to 1 %, 10.7 % overshoot.")

Before power, the board measured 44 Ω between the op-amp supply nodes. Tracing the copper against the netlist showed the board is not the circuit that was simulated: the + side follower was drawn as a PNP with its emitter on the rail (design error), and the − side carries an NPN part number on a PNP symbol (part error). The bring-up became a low-rail (±5 to ±6 V) check of what was built and what was damaged.

![Left: the client's reference circuit with NPN and PNP emitter followers. Right: the board's schematic, Q2 drawn as a PNP and Q1 given an NPN part number](client-board-errors.png#wide "Intended (left) against as built (right).")

![Bench: two-output supply, DMM in series with the rail, scope and generator, the board on an anti-static bag](b0-bench.jpg "Bring-up, 6 Nov 2026.")
![The client board with two scope probes on the follower transistors and the load leads](b0-probes.jpg "Probes on V+ and V−.")

Verdict: a 43–44 Ω supply short across the ICs and Q2 shorted emitter to collector (1.74 Ω against 43.5 MΩ for a spare). A1–A7 move to Rev 1.

## Rev 1 | The board

Each channel keeps the client's topology: an INA149 bootstrapped Howland pump with MJD340 / MJD350 followers, so the op-amps ride on a small floating supply around the output while the rails sit at ±100 V. Around it, layers that each cap the current on their own:

- **Command clamp:** 6.2 V zeners before an OPA171 buffer hold the command near ±6.9 V, about 6.9 mA, whatever the DAC sends.
- **Current limiter:** DN2540 depletion-mode MOSFETs in series with the electrode. No supply, cannot be switched off.
- **Output switch:** a PhotoMOS relay opens with no light, so a trip, a dead controller or lost power disconnects the electrode.
- **Read-back:** the ADC measures every channel's current and voltage, so the controller sees what is delivered, not just what was commanded.

In simulation, the worst current 1 µs after any single fault is 7.68 mA, and the pump reaches 13.15 kΩ at the worst corner (target 13 kΩ).

What the first boards carry:

| Fitted | Not fitted on Rev 1 |
|---|---|
| Channels 1 and 2, DAC81408, one ADS8688, low-voltage supplies (JLCPCB assembly) | Channels 3 and 4 |
| Limiter resistor 220 Ω (simulated limit 6.3–15 mA, ~7.6 mA typical) | Second ADS8688, rail monitors |
| Connectors, safety jacks, RECOM ±12 V DC-DC, ISO7740 (hand-soldered) | TVS diodes, limiter bypass links |

One substitution: AQY414S had no stock, so the PhotoMOS is a SUPSiC GAQY414S, same footprint and pinout.

## Plan

Bench tests in January 2027, dummy loads only. Results go here as they come in:

- [ ] Staged bring-up: low-voltage supplies and SPI through the isolators first, then the ±100 V rails
- [ ] Limiter current per channel: replace the 220 Ω if a channel limits above 8.8 mA
- [ ] Acceptance tests A1–A7 on Rev 1, each against its simulation
- [ ] Fault injection: the bench versions of the simulated faults (command runaway, output short, return electrode off)
