---
title: SoloPix
subtitle: A wristband that hears the music and lights up on the beat.
team: Individual work
role: Hardware, firmware, case concept
date: RevA · Dec 2026
layout: gallery
---

One microphone, an ESP32-C3 and 16 LEDs. No app, no phone, no venue equipment.

![Render of two white SoloPix RevA boards: the LED side and the ESP32-C3 side](cover.jpg#wide)

<figure class="ar-fig"><video src="case-pulse.mp4" poster="case-pulse-poster.jpg" data-ambient muted loop playsinline preload="metadata" width="540" height="674" style="display:block;width:100%;max-width:26rem;height:auto;aspect-ratio:540/674;margin:0 auto"></video><figcaption>Case concept.</figcaption></figure>

| | |
|---|---|
| Board | 35 × 44 mm, 4 layers |
| MCU | ESP32-C3 |
| Mic | I²S MEMS |
| LEDs | 16 RGB: a ring of 12, 4 in the centre |
| Power | 1S LiPo, USB-C charging |
| Status | RevA ordered, testing on arrival |
| Files | [Repository](https://github.com/WeymenKoo/SoloPix) |

## Board | RevA

![RevA top: 16 LEDs and the microphone hole](render-top.jpg "Top.")
![RevA bottom: ESP32-C3 module, buttons, charger, USB-C and cell connector](render-bottom.jpg "Bottom.")

## Light | On the beat

<figure class="ar-fig wide"><video src="sim-looks.mp4" poster="sim-looks-poster.jpg" controls muted playsinline preload="metadata" style="width:100%;height:auto"></video><figcaption>The firmware's beat tracker, simulated at the 16 LED positions.</figcaption></figure>

## Case | Concept

![Concept render: the case open, with the board and cell inside](concept-open.jpg "Open.")
![Concept render: exploded view of the shells, board, cell and strap](concept-exploded.jpg "Exploded.")

## Prototype | Where it started

![Breadboard prototype: ESP32-C3 dev kit, microphone board, 5 × 5 LED grid and a button](breadboard.jpg "Breadboard.")
