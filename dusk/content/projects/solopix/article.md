---
title: SoloPix
subtitle: A wristband that hears the music and lights up on the beat.
team: Individual work
role: Hardware decisions, power layout and most of the routing; schematic drafts and firmware by Claude (AI)
date: RevA · Dec 2026
layout: gallery
---

One microphone, an ESP32-C3 and 16 LEDs. No app, no phone, no venue equipment.

![Render of the two sides of the RevA board: 16 LEDs on one, the ESP32-C3 module, buttons, cell connector and USB-C on the other](two-boards.jpg#wide)

<figure class="ar-fig"><video src="hero.mp4" poster="hero-poster.jpg" data-ambient muted loop playsinline preload="metadata" width="720" height="900" style="display:block;width:100%;max-width:28rem;height:auto;aspect-ratio:4/5;margin:0 auto"></video><figcaption>Case concept.</figcaption></figure>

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

![Render of the RevA board, LED side up, USB-C and cell connector underneath](board.jpg "As ordered.")
![Exploded render: lid, board, cell and case on the strap](exploded.jpg "Lid, board, cell, case.")

## Light | On the beat

<figure class="ar-fig wide"><video src="sim-looks.mp4" poster="sim-looks-poster.jpg" controls muted playsinline preload="metadata" style="width:100%;height:auto"></video><figcaption>The firmware's beat tracker, simulated at the 16 LED positions.</figcaption></figure>

## Case | Concept

![Render of the case lit on its strap](case-lit.jpg "Lit.")
![Render of the case with the lid lifted, the board inside](case-open.jpg "Open.")

## Prototype | Where it started

![Breadboard prototype: ESP32-C3 dev kit, microphone board, 5 × 5 LED grid and a button](breadboard.jpg "Breadboard.")
