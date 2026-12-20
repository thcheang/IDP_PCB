# Electrical Performance Simulation Summary (LTspice — Rev 2.1)

All critical analog, power-protection, optical transimpedance, LED driver, and I²C signal-integrity blocks of the **WM2 Sensor Instrumentation PCB Rev 2.1** were verified in LTspice 24.1.8 prior to fabrication. Source netlists (`.cir`) and custom models are included in [`simulation/ltspice/`](../simulation/ltspice/).

---

## Verification Matrix

| Testbench | Test Case | Measured Metric | LTspice Result | Target / Limit | Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **TB01** | USB-C Hot-Plug (`50 ns`, `F1 = 0.45 Ω`) | `+5V Peak / 3.3V Peak / I_USB` | `5.27 V / 3.33 V / 4.94 A` | `U5 ≤ 18.0 V` (abs `20 V`) | **PASS** |
| **TB01** | USB-C Soft Ramp (`1 ms` charger) | `+5V Peak / I_USB Peak` | `5.13 V / 0.110 A` | Smooth start, `I < 0.35 A` | **PASS** |
| **TB01** | `15 V / 50 µs` Surge Clamp (`D1`) | `Clamped +5V / I_TVS / 3.3V` | `8.05 V / 7.70 A / 3.32 V` | `VC ≤ 9.2 V`; `U5 ≤ 18 V` | **PASS** |
| **TB02A** | Power Rail AC Rejection (`100 kHz`) | `+5V / 3.3V / PH3.3V / VREF25` | `-14.8 / -50.5 / -60.0 / -105.0 dB` | High-freq analog isolation | **PASS** |
| **TB02A** | `PH3.3V` Filter Upgrade (`100 kHz`) | Ferrite vs RC (`R16 = 150 Ω`) | `-60.0 dB` vs `-86.7 dB` (`+26.7 dB`) | Adopted `R16 = 150 Ω` on Rev 2.1 | **INFO** |
| **TB02B** | Transient Ripple (`100 mVpp @ 100 kHz`) | `+5V / 3.3V / PH3.3V / VREF25` | `18.1 / 0.30 / 0.10 / 0.0005 mVpp` | `3.3V < 20 mVpp` target | **PASS** |
| **TB02B** | LED Load-Step Rail Droop | `3.3V (IRLED) / 3.3V (WHITELED)` | `1.27 mVpp / 0.31 mVpp` | `WHITELED` isolated on `+5V` | **PASS** |
| **TB03A** | pH Nernst Range (`0–14 pH`, `0–60 °C`) | `PH_ADC min..max / pH 7 VCM` | `0.787–1.713 V / 1.2500 V` | Inside `0–3.3 V` & `±4.096 V` PGA | **PASS** |
| **TB03A** | `10 GΩ` Humid FR-4 Leakage Error | Guarded vs Unguarded at pH 7 | `-0.028 mV` vs `-30.5 mV` | Guard removes `99.9%` error | **PASS** |
| **TB03B** | pH Output Anti-Aliasing (`R1/C1`) | `-3 dB Cutoff / 50 Hz / 100 kHz` | `1.577 kHz / -0.004 dB / -92.8 dB` | Nominal `1.59 kHz` | **PASS** |
| **TB04A** | `SCAT` TIA AC (`MCP6002`) | `DC Gain / Peaking / -3 dB BW` | `330.0 kΩ / 0.00 dB / 4.84 kHz` | Zero peaking, stable | **PASS** |
| **TB04A** | `THRU` TIA AC (`MCP6002`) | `DC Gain / Peaking / -3 dB BW` | `10.00 kΩ / 0.00 dB / 15.96 kHz` | Zero peaking, stable | **PASS** |
| **TB04B** | Optical TIA Step Settling (`0.1%`) | `SCAT / THRU Settling & OS` | `263.5 µs / 71.5 µs (0.000% OS)` | `≪ 10 ms` firmware wait | **PASS** |
| **TB04C** | Optical TIA RMS Noise (`1 Hz–50 kHz`) | `SCAT / THRU Output Noise` | `11.78 µVrms / 6.93 µVrms` | `≪ 125 µV` ADS1115 LSB | **PASS** |
| **TB04D** | Optical TIA Linear Ceiling (`2.80 V`) | `SCAT / THRU Current & Vmax` | `7.56 µA (3.30 V) / 250.1 µA (3.29 V)` | Full linear dynamic range | **PASS** |
| **TB05** | LED NPN Drivers (`Q1/Q2 MMBT3904`) | `I_IR / I_WHT / VCE(sat) / P_R` | `12.0 mA / 12.8 mA / 91–94 mV / 22–25 mW` | Deep sat, `< 20%` of `125 mW` | **PASS** |
| **TB05** | `WHITELED` Off-Board Lead Short | `I_short / P(R11)` | `32.4 mA / 157.1 mW` | Insulate LED leads with heat-shrink | **CAUTION** |
| **TB06** | `100 kHz` I²C Rise Time (`4.7 kΩ` only) | `tr @ 50 / 150 / 250 / 400 pF` | `199 / 597 / 996 / 1593 ns` | `≤ 1000 ns` up to `~251 pF` | **PASS\*** |
| **TB06** | `100 kHz` I²C (`2.35 kΩ / 1.18 kΩ`) | `tr @ 400 pF / VOL / IOL` | `796 ns (1.38 mA) / 401 ns (2.68 mA)` | `≤ 1000 ns`, `VOL ≤ 0.4 V`, `≤ 3 mA` | **PASS** |

---

## Key Simulation Figures

### 1. USB-C Hot-Plug Inrush & 15 V Surge Clamping
![USB-C Power Protection](images/ltspice/fig1_power_hotplug_surge.png)

### 2. Power Rail Ripple Rejection (PSRR) & PH3.3V RC Filter Upgrade
![Power Ripple and PSRR](images/ltspice/fig2_power_ripple_psrr.png)
![Ferrite vs 150 Ohm RC Comparison](images/ltspice/fig7_L1_ferrite_vs_150R.png)

### 3. pH Analog Front-End Nernst Range & Driven Guard Leakage Rejection
![pH AFE Nernst and Guard](images/ltspice/fig3_ph_afe_nernst_guard.png)

### 4. Dual Optical TIA Bandwidth, Settling & Linearity (`MCP6002`)
![Optical TIA Performance](images/ltspice/fig4_optical_tia_mcp6002.png)

### 5. LED Low-Side NPN Drivers (`Q1`/`Q2`) & Shared 100 kHz I²C Integrity
![LED Drivers and Fault](images/ltspice/fig5_led_drivers_and_fault.png)
![I2C Bus Signal Integrity](images/ltspice/fig6_i2c_bus_integrity.png)
