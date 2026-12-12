---
title: SoloPix
subtitle: A wristband that hears music through its own microphone and lights up on the beat.
team: Individual work
role: Hardware, firmware, case concept
date: RevA · Dec 2026
---

Venue wristbands do nothing until the venue's emitters tell them to. SoloPix listens instead: one microphone, an ESP32-C3 and 16 LEDs. No app, no phone, no venue equipment. It follows the beat rather than the loudness, so the light lands on the beat and keeps going through a quiet verse.

![Render of two RevA boards: LEDs on the top side, ESP32-C3 module, USB-C and cell connector on the bottom](cover.jpg#wide "RevA, top and bottom.")

**Status:** firmware developed and running on a breadboard prototype. RevA boards ordered, December 2026; bring-up in January 2027. Nothing has been measured on a RevA board yet: every board number below is a design value.

| | |
|---|---|
| Board | 35 × 44 mm, 4 layers, 1.0 mm, white mask |
| MCU | ESP32-C3-MINI-1 (Wi-Fi and BLE on board, not used yet) |
| Microphone | ICS-43434, I²S |
| LEDs | 16 × WS2812B-2020: a ring of 12 and 4 in the centre, one data chain |
| Power | 1S LiPo (500 mAh class), BQ21040 charger over USB-C, RT9080 3.3 V LDO |
| Protection | resettable fuse, cell thermistor, reverse-polarity P-FET, switched LED rail |
| Controls | PWR and MODE buttons |
| Files | [Repository](https://github.com/WeymenKoo/SoloPix) · hardware CERN-OHL-S-2.0, firmware GPL-3.0 |

## Hardware | RevA

![RevA top side: 16 LEDs, the SoloPix logo and the microphone hole marked do not cover](render-top.jpg "Top: the LEDs and the mic hole.")
![RevA bottom side: ESP32-C3 module, buttons, charger, USB-C, cell connector and labelled test pads](render-bottom.jpg "Bottom: everything else.")

Placed and routed by hand in KiCad 10. ERC and DRC (with schematic parity) pass with 0 violations. The first layout, 38 × 48 mm with 36 LEDs, an IMU and a colour sensor, grew too big and costly for a first board and was set aside on 10 Dec 2026. RevA is the restart: a plain rectangle a fab can V-cut, and no sensors the light show doesn't need.

![LED spacing model: three 16-LED layouts under a white diffuser](led-layout.png#wide "How many LEDs, and where: an optical model of LEDs under a white diffuser picked the 12 + 4 layout.")

The cell sits across the board on top of the module can, so the height is set by the cell. Debug UART, 3V3, GND and boot are on bottom pads, so the board can be flashed without USB.

## Firmware | Hearing the beat

Every 8 ms frame, the ESP32-C3 takes 128 microphone samples, runs a fixed-point FFT into 24 bands, and builds an onset signal. Tempo comes from autocorrelation with a tempo model; the beat phase is predicted forward and fired 16 ms early to cancel the analysis delay. When the kick drops out, a flywheel holds the grid until it comes back.

<figure><video src="sim-looks.mp4" poster="sim-looks-poster.jpg" controls muted playsinline preload="metadata" style="width:100%;height:auto"></video><figcaption>Software simulation, not a recording: the firmware's own code hearing a synthesized 128 BPM track through a simulated microphone, drawn at the 16 RevA LED positions. Ripple, Orb and Penlight.</figcaption></figure>

Every frame passes two hard limits before the LEDs: a cap on total LED current, and at most three whole-band flashes per second.

![Breadboard prototype: ESP32-C3 dev kit, ICS-43434 microphone board, 5 × 5 LED grid and a button](breadboard.jpg "The breadboard prototype the firmware was developed on.")

| Result | Value | Measured on |
|---|---|---|
| CPU per 8 ms frame | ~3.1 ms average, worst 7.6 ms | prototype |
| Beat F-score, 432 held-out music clips | 0.683; 71 % of beats get a confident flash | computer |
| Tempo lock from a laptop speaker, music 10–20 dB over a laptop fan | 0.3–2.7 s | prototype, camera |
| Light timing | ~12 ms after the true beat | computer |

Known weakness: on techno it can lock to the off-beat (right tempo, wrong phase) from about half of the start moments.

## Case | Concept

Drawn to the RevA board and a 500 mAh cell, for PETG on a Bambu A1 Mini: two shells, no supports, the whole frosted shell as the diffuser. Not printed yet.

![Concept render: the case closed and lit on a fabric strap](concept-lit.jpg "Closed. The light is illustrative.")
![Concept render: the case open with the board and cell inside](concept-open.jpg "Open.")
![Concept render: exploded view of the shells, board, cell and strap](concept-exploded.jpg "Exploded.")

## Plan

Bring-up in January 2027. Results go here as they come in:

- [ ] Before the cell: 3V3 present, LED rail at 0 V, flash over USB
- [ ] Battery divider and LED current calibrated against a meter
- [ ] Port the firmware to RevA: new pin map, 16 LEDs, no IMU
- [ ] Battery life, brightness and temperature, measured
- [ ] Beat tracking with the real board and music: the flywheel through a kickless section
- [ ] Case test coupons, then the first print
