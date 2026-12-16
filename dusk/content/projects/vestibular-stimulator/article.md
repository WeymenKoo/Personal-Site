---
title: Four-Channel Vestibular Stimulator
subtitle: A digitally controlled, four-channel electrical vestibular stimulator.
role: Channel design: simulation, schematic, layout and part selection
date: Rev 1 · Dec 2026
---

Electrical vestibular stimulation (EVS) passes a few milliamps through electrodes on the head to create the sensation of head motion. Balancing the currents across four electrodes steers the perceived rotation in pitch, yaw and roll.

![Render of the Rev 1 board](cover.jpg#wide "Rev 1: FPGA header and isolators on the left, the current channels in the middle, the electrode jacks on the right.")

**Status:** Rev 1 ordered, December 2026. Bench tests on electrical dummy loads from January 2027. The figures below are design targets; none is measured yet.

| Design target | |
|---|---|
| Output | up to `±5 mA` per channel, within `±1 %` of the command |
| Update rate | `≥ 1 kHz`, jitter `< 100 µs` |
| Channels | 4 current channels and one shared return electrode |
| Rails | `±100 V`, from a battery through isolated supplies |
| Control | FPGA over SPI, through a `7.0 mm` isolation barrier |
| Board | 165 × 138 mm, 6 layers |

## The system

![System block diagram: lab PC, FPGA board, digital isolators, DAC, ADC, four current channels, electrodes and return; battery, isolated flyback and isolated DC-DC](system.png#wide "Only digital data crosses the isolation barrier.")
