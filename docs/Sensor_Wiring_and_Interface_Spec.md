# Sensor Wiring & Digital Interface Specification (ICD)
## WM2 Wastewater Sensor Instrumentation PCB — Rev 2.1

| Field | Value |
| :--- | :--- |
| **Project** | Automated Monitoring and Early Warning System for Textile Final Effluent |
| **Subsystem** | Sensor Instrumentation PCB & Analogue Front-End (Rev 2.1) |
| **Hardware Baseline** | `WM2_Sensor_PCB_v2.1_Schematic.pdf` · `WM2_Sensor_PCB_v2.1_Netlist.tel` · `Gerber_WM2_Sensor_PCB_v2.1_Clean.zip` (`65.0 × 45.0 mm`, 4-Layer) |
| **Document Revision** | Rev 2.1 (Production Board Baseline) |

---

## 1. Purpose & External Interfaces

This specification defines the **electrical, digital (I²C/GPIO), sensor-wiring, grounding, and board-mounting interface** of the WM2 Sensor Instrumentation PCB (`Rev 2.1`):

| Interface | Connector(s) | Scope |
| :--- | :--- | :--- |
| **Power Input** | `USB1` (USB-C 6-pin) | Regulated `5.0 V` DC input (`F1/D1/L1` protection → `U5` `3.3 V` LDO → RC-filtered `PH3.3V`). |
| **Host MCU Interface** | `MCU` (5-pin JST-XH) | Common `GND`, `3.3 V` `100 kHz` I²C (`SDA`/`SCL`), and LED enable GPIOs (`LED_EN`/`WHITE_EN`). Power-isolated from host MCU rails. |
| **Off-Board Sensors** | `pH`, `TEMP`, `ADMI`, `SCATPD`, `THRUPD`, `IRLED`, `WHITELED` | Interfaces `SEN0169` pH electrode, `TMP117` probe (`0x48`), `AS7343` spectral sensor (`0x39`), 2× `BPW34` photodiodes, `SFH 4550` IR LED, and White LED. |
| **Board Mounting** | 4× `Ø 3.2 mm` NPTH + BNC bulkhead | `65.0 × 45.0 mm` PCB (`59 × 39 mm` M3 nylon standoff pattern), left-edge BNC bulkhead, bottom-edge USB-C slot. |

---

## 2. Electrical Power Interface & Current Budget

### 2.1 Power Input & On-Board Regulation (`USB1` → `+5V` → `3.3V` / `PH3.3V`)

| Parameter | Specification | Implementation / Notes |
| :--- | :--- | :--- |
| **Input Connector** | `USB1` — USB Type-C 6-pin power-only receptacle | Bottom board edge (`X = 53.47 mm, Y = 0`). Independent `4.7 kΩ` pull-downs (`R14`, `R15`) on `CC1`/`CC2` (within USB-C `Rd = 5.1 kΩ ± 20%`), compatible with USB-A-to-C and native USB-C `5 V` sources. |
| **Input Voltage (`VBUS`)** | **`4.75 V – 5.25 V` DC** (nominal `5.00 V`) | Regulated 5 V bench/USB supply or 5 V distribution rail. Do not apply `> 5.5 V` continuous (TVS `D1` `VRWM = 5.0 V`). |
| **Input Protection** | `F1` (`0.35 A` hold / `0.75 A` trip PTC) → `D1` (`SMAJ5.0A`, `VC ≤ 9.2 V`) → `L1` (`BLM21PG601SN1D`, `600 Ω @ 100 MHz`) | Protects against overcurrent, ESD, and cable hot-plug transients; `C14 (10 µF) + C13 (100 nF)` decouple `+5V`. |
| **3.3 V LDO (`U5`)** | `ME6231A33PG` (`3.30 V ± 1%`, `500 mA`, `VIN max 18 V`) | Output cap `C15 = 10 µF 16 V X7R`. Thermal dissipation `< 0.10 W` (`ΔTj < 18 °C` vs `0.7 W` max). |
| **Analog pH Rail (`PH3.3V`)** | `3.30 V` RC-filtered via `R16` (`150 Ω`) + `C7/C8/C9/C10/C11` (`12.2 µF` total, `fc ≈ 87 Hz`) | Dedicated ultra-quiet analog rail feeding `U2` (`LMP91200`) and `U4` (`REF3025`); DC drop `< 30 mV` at `~0.1–0.2 mA` quiescent draw. |
| **Precision References** | `VREF = 2.500 V ± 0.2%` (`U4`), `VCM = 1.250 V` (`U2.8/11`), `BIAS = 0.300 V` (`R5/R6`) | `VCM` biases the pH electrode reference shell; `BIAS` reverse-biases both `BPW34` photodiodes. |

> **CRITICAL POWER RULE (MCU Integration):** **NEVER connect the host MCU's `3.3 V` or `5 V` power rail to the `MCU` 5-pin header.** The sensor PCB generates its own clean `3.3 V` rail from `USB1`; only `GND` and `3.3 V` logic signals cross the `MCU` header. Power both boards together (or keep MCU GPIOs high-Z/low when the sensor PCB is unpowered) to prevent I²C/GPIO back-powering through ESD clamp diodes.

### 2.2 Estimated Current Budget (at `VBUS = 5.00 V`)

| Operating Mode / Branch | Rail | Typical Current | Notes |
| :--- | :--- | :---: | :--- |
| `U1` (`ADS1115`), `U2` (`LMP91200`), `U3` (`MCP6002`), `U4` (`REF3025`), `U5` quiescent | `3.3V` | `~2.0 mA` | Continuous active conversion |
| `R5/R6` (`BIAS` divider) + I²C pull-ups (`R9/R10`, active low average) | `3.3V` | `~1.0 mA` | `0.30 mA` static divider |
| Off-board `TMP117` probe (`~0.15 mA` peak) + `AS7343` breakout (`~0.5–3 mA`) | `3.3V` | `~3.0 mA` | Active measurement |
| **IR LED (`SFH 4550`, `LED_EN = HIGH`)** via `R2 = 150 Ω` (`Vf ≈ 1.45 V`) | `3.3V` | `~12.3 mA` | Switched only during turbidity/TSS read |
| **White LED (`WHITE_EN = HIGH`)** via `R11 = 150 Ω` (`Vf ≈ 3.0 V`) | `+5V` | `~13.3 mA` | Switched only during ADMI color read |
| **Total Board Demand (Idle / Sequential / All-On Peak)** | **`+5V`** | **`~6 mA` / `~20 mA` / `~33 mA`** | Size 5 V supply branch for `≥ 100 mA` continuous (`F1` holds `350 mA`) |

---

## 3. Complete Connector Pinouts & Sensor Wiring Tables

All JST-XH board headers are vertical `2.50 mm` pitch shrouded sockets (`B2B/B4B/B5B-XH-A`). **Always verify wire colors and polarity against the top-side PCB silkscreen before mating.**

> **HEADER ORIENTATION NOTE (Production Rev 2.1 Board):**
> 1. **I²C headers are rotated 180° relative to each other:** `TEMP` (top edge, left-to-right) is **`3V3 · GND · SDA · SCL`**, whereas `ADMI` (bottom edge, left-to-right) is **`SDA · SCL · GND · 3V3`** (straight-through match to the `AS7343` breakout).
> 2. **Optical headers (`SCATPD`, `THRUPD`, `IRLED`, `WHITELED`):** On the fabricated Rev 2.1 production board, all four 2-pin optical headers follow **`K (Left) · A (Right)`** as printed on the top silkscreen.

### 3.1 Host Controller & Power Headers (`MCU`, `USB1`)

| Header (Part) | Pin | Silkscreen | Net Name | Direction / Type | Connection Details |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **`MCU`** (`B5B-XH-A`) | 1 | `GND` | `GND` | Reference | Common logic ground to host MCU. |
| | 2 | `SDA` | `SDA` | Open-drain I/O (`3.3 V`) | Shared I²C data (`4.7 kΩ` pull-up `R9` on PCB). |
| | 3 | `SCL` | `SCL` | Open-drain I/O (`3.3 V`) | Shared I²C clock (`4.7 kΩ` pull-up `R10` on PCB). |
| | 4 | `LED` | `LED_EN` | Input (`3.3 V` CMOS) | `HIGH (3.3 V)` turns on 860 nm IR LED (`Q1`); `100 kΩ` pull-down `R4` defaults OFF. |
| | 5 | `WHITE` | `WHITE_EN` | Input (`3.3 V` CMOS) | `HIGH (3.3 V)` turns on White LED (`Q2`); `100 kΩ` pull-down `R13` defaults OFF. |
| **`USB1`** (`TYPE-C 6P`) | A9/B9 | — | `VBUS` | Power Input (`5.0 V`) | Feeds `F1 → D1 → L1 → +5V`. |
| | A5 / B5 | — | `CC1 / CC2` | Config (`Rd`) | Independent `4.7 kΩ` (`R14`, `R15`) to `GND`. |
| | A12/B12/7 | — | `GND` | Return / Shield | Connected to internal `G1` ground plane. |

### 3.2 Digital I²C Sensor Headers (`TEMP`, `ADMI`)

| Header (Part) | Pin | Silkscreen | Net Name | Mating Sensor Wire / Pin | Notes |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **`TEMP`** (`B4B-XH-A`) | 1 | `3V3` | `3.3V` | **Red** (`VCC`) | Waterproof `TMP117` probe (`0x48` fixed, `3.3–5 V`). |
| | 2 | `GND` | `GND` | **Black** (`GND`) | Verify `304` stainless tube is isolated (`OL`) from all 4 wires before power. |
| | 3 | `SDA` | `SDA` | **White** (`SDA`) | Plugs straight in (`XH2.54` 4-pin). |
| | 4 | `SCL` | `SCL` | **Green** (`SCL`) | Confirm wire order visually on receipt. |
| **`ADMI`** (`B4B-XH-A`) | 1 | `3V3` | `3.3V` | Breakout Pin 1 (`3V3`) | Rightmost pin on bottom edge; straight-through to `AS7343` (`0x39`). |
| | 2 | `GND` | `GND` | Breakout Pin 2 (`GND`) | Mount breakout dry behind optical cuvette/window in chamber. |
| | 3 | `SCL` | `SCL` | Breakout Pin 3 (`SCL`) | Straight-through: PCB `ADMI.3 → AS7343 SCL`. |
| | 4 | `SDA` | `SDA` | Breakout Pin 4 (`SDA`) | Leftmost pin on bottom edge: PCB `ADMI.4 → AS7343 SDA`. |

### 3.3 Analog & Optical Sensor Headers (`pH`, `SCATPD`, `THRUPD`, `IRLED`, `WHITELED`)

| Header (Part) | Pin | Silkscreen | Net Name | Mating Device Pin | Electrical Behavior & Wiring Notes |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **`pH`** (`031-5486-1010`) | 1 | `SIGNAL` | `PH_IN` | `SEN0169` BNC Center | High-Z glass electrode input (`> 10¹² Ω`), guarded by `GUARD`. Never touch bare pin. |
| | 2 | `GND` | `PH_REF` | `SEN0169` BNC Shield | Driven at **`VCM = +1.250 V` above board `GND`** (NOT `0 V`!). Keep isolated from chassis. |
| | 3, 4 | `EH` | Unconnected | Insulated plastic body | Mechanical mounting posts only; electrically floating. |
| **`SCATPD`** (`B2B-XH-A`) | 2 (Left) | `K` | `SCAT_SUM` | `BPW34` (`PD1`) **Cathode** | 90° scattered-light photodiode; summing node held at `0.300 V` (`330 mV/µA` gain). |
| | 1 (Right) | `A` | `GND` | `BPW34` (`PD1`) **Anode** | Reverse-biased by `0.300 V`; keep twisted-pair leads short & shielded from stray light. |
| **`THRUPD`** (`B2B-XH-A`) | 2 (Left) | `K` | `THRU_SUM` | `BPW34` (`PD2`) **Cathode** | 180° direct-transmission photodiode (`10 mV/µA` gain); photocurrent drives `THRU` upward. |
| | 1 (Right) | `A` | `GND` | `BPW34` (`PD2`) **Anode** | Reverse-biased by `0.300 V`. |
| **`IRLED`** (`B2B-XH-A`) | 1 (Left) | `K` | `LED_K` | `SFH 4550` (`U6`) **Cathode** | Switched to `GND` via `Q1` when `LED_EN = HIGH`. |
| | 2 (Right) | `A` | `LED_A` | `SFH 4550` (`U6`) **Anode** | Fed from `3.3V` through `R2 = 150 Ω` (`~12.3 mA`). |
| **`WHITELED`** (`B2B-XH-A`) | 1 (Left) | `K` | `WHITE_K` | White LED **Cathode** | Switched to `GND` via `Q2` when `WHITE_EN = HIGH`. |
| | 2 (Right) | `A` | `WHITE_A` | White LED **Anode** | Fed from **`+5V`** through `R11 = 150 Ω` (`~13.3 mA`). **Insulate leads with heat-shrink** (a dead short dissipates `157 mW` in `R11`). |

---

## 4. Digital I²C & Firmware Interface Specification

### 4.1 Shared I²C Bus Requirements (`100 kHz` Standard Mode)
* **Logic Level:** `3.3 V` CMOS open-drain (`VOL ≤ 0.4 V` at `IOL ≤ 3.0 mA`, `tr (30–70%) ≤ 1000 ns`).
* **Pull-Up Budgeting:** The sensor PCB populates **`R9 = 4.7 kΩ` (`SDA`)** and **`R10 = 4.7 kΩ` (`SCL`)** to `3.3V`. Verify parallel pull-up resistance with all attached modules satisfies `R_pullup_total ≥ 1.0 kΩ`.
* **7-Bit I²C Device Address Map:**

| 7-Bit Address | Device | Location | Function & Key Readout Formula |
| :---: | :--- | :--- | :--- |
| **`0x39`** | `AS7343` | Off-board (`ADMI`) | 14-channel spectral color sensor (ADMI calculation). Enable `WHITE_EN` before integration; take dark-offset reading with `WHITE_EN = LOW`. |
| **`0x48`** | `TMP117` | Off-board (`TEMP`) | Read 16-bit signed big-endian register `0x00`: `T(°C) = raw_int16 × 0.0078125` (`0x0C80 = 25.00 °C`). |
| **`0x49`** | `ADS1115` | On-board (`U1`, `ADDR=3.3V`) | Single-ended 16-bit ADC reading pH, scatter, transmission, and bias reference (`ALERT/RDY` pin 2 is NC — poll config bit 15 or wait conversion time). |

### 4.2 `ADS1115` (`0x49`) Channel Map
Configure `ADS1115` in **single-shot, single-ended mode**, **PGA = `±4.096 V` (`125 µV / LSB`)**, **`128 SPS`** (`~7.8 ms` conversion; wait `≥ 10 ms` after trigger):

| Channel | Net / TP | Signal & Transfer Function | Expected Range | Firmware Action / Diagnostics |
| :---: | :--- | :--- | :--- | :--- |
| **`AIN0`** | `PH_ADC` | `V_pH = V_CM + S(T) · (pH − 7)`, `V_CM ≈ 1.250 V`, ideal `\|S(25 °C)\| = 59.16 mV/pH` | `0.83 – 1.67 V` (`pH 0–14`) | 2-point buffer calibration (`pH 4.00`, `7.00` or `10.00`) + Nernst temperature compensation via `TMP117`. |
| **`AIN1`** | `SCAT` | `V_scat = V_BIAS + I_PD1 × 330 kΩ` (`330 mV/µA`, `fc = 4.82 kHz`) | `0.30 – 2.80 V` | Compute `lit − dark` (`LED_EN` high minus low). Flag saturation if `> 3.0 V`. |
| **`AIN2`** | `THRU` | `V_thru = V_BIAS + I_PD2 × 10 kΩ` (`10 mV/µA`, `fc = 15.9 kHz`) | `0.30 – 2.80 V` | Compute `lit − dark`. Drops as sample turbidity increases. |
| **`AIN3`** | `BIAS` | `V_BIAS = 3.30 V × (1 kΩ / 11 kΩ) ≈ 0.300 V` | `0.285 – 0.315 V` | Built-in rail health check; flag fault outside `0.27–0.33 V`. |

### 4.3 Recommended Measurement Sequence
1. **Idle / Baseline:** Drive `LED_EN = LOW`, `WHITE_EN = LOW`. Wait `20 ms`. Read `TMP117` (`0x48`), `ADS1115 AIN0` (`PH_ADC`, average 8–16 samples), `AIN3` (`BIAS`), and dark baselines (`SCAT_dark`, `THRU_dark`, `AS7343` dark).
2. **Turbidity / TSS Read:** Drive `LED_EN = HIGH` (`WHITE_EN = LOW`), wait `10 ms` (`τ ≈ 33 µs`), read `SCAT_lit` and `THRU_lit`, then drive `LED_EN = LOW`.
3. **ADMI Color Read:** Drive `WHITE_EN = HIGH` (`LED_EN = LOW`), wait `10 ms`, trigger `AS7343` integration (`0x39`), read 14 channels, then drive `WHITE_EN = LOW`.

---

## 5. Analog Grounding, pH Guarding & Immersion Safety

1. **Driven pH Reference (`PH_REF = +1.250 V`):** The `pH` BNC shield (`pH.2`) is actively driven at `+1.250 V` above board `GND` by `U2` (`LMP91200`). **Never connect the BNC shell, an earthed oscilloscope ground clip, or a metal enclosure wall to `pH.2`.**
2. **Wet Ground-Loop Prevention:** Verify `OL` (open circuit on MΩ range) between the `TMP117` 304 stainless tube and all 4 wires before immersion, and use an isolated `5 V` supply if wet ground loops appear during pump operation.
3. **High-Impedance Handling (`PH_IN` / `GUARD`):** Both top (`GTS`) and bottom (`GBS`) solder masks intentionally leave `PH_IN` and `GUARD` bare (`0.152 mm` gap on bottom side). Solder `pH.1`/`pH.2` sparingly, verify strict **`OL`** continuity (`pH.1 ↔ GUARD` and `pH.2 ↔ GUARD`) before power-up, and wash thoroughly with `≥ 99%` IPA.

---

## 6. Mechanical & Test Point Coordinates

Coordinates are referenced to the **bottom-left corner `(X = 0.00, Y = 0.00)`** of the `65.00 × 45.00 × 1.60 mm` 4-layer PCB (top view):

* **Mounting Holes:** 4× `Ø 3.20 mm` NPTH at `(3.00, 3.00)`, `(62.00, 3.00)`, `(3.00, 42.00)`, `(62.00, 42.00)` (`59.00 × 39.00 mm` centers, M3 nylon standoffs).
* **BNC Bulkhead (`pH`):** Centerline `Y = 22.37 mm`, `~6.6 mm` above PCB top; `7.37 mm` threaded collar and `19.37 mm` total bayonet protrude past `X = 0.00 mm`.
* **USB-C (`USB1`):** Centered at `X = 53.47 mm`, overhangs `~0.83 mm` past `Y = 0.00 mm`.

| Test Point | Coordinates (X, Y) (mm) | Net | Expected Bench Value | Acceptance Check |
| :--- | :---: | :--- | :--- | :--- |
| **`GND`** | `(45.19, 18.09)` | `GND` | `0.000 V` | Reference ground for all DMM & Oscilloscope probes |
| **`5V`** | `(45.17, 15.18)` | `+5V` | `4.90 – 5.15 V` | Scope during startup (well below `U5` `18 V` max) |
| **`3V3`** | `(42.54, 18.13)` | `3.3V` | `3.267 – 3.333 V` (`±1%`) | `< 20 mVpp` ripple during LED toggling |
| **`PHREF`** | `(29.98, 26.56)` | `VOCM` (`U2.11`) | `1.245 – 1.255 V` | Confirms `U4` (`2.500 V`) and `U2` mid-scale bias |
| **`PHADC`** | `(31.75, 22.61)` | `PH_ADC` (`U1.4`) | `1.245 – 1.255 V` (BNC shorted) | Matches `PHREF` within `±10 mV` |
| **`BIAS`** | `(37.21, 16.26)` | `BIAS` (`U1.7`) | `0.290 – 0.310 V` | Optical TIA reference (`3.3 V × 1/11`) |
| **`SCAT`** | `(29.96, 16.03)` | `SCAT` (`U1.5`) | `0.29 – 0.31 V` (dark) | Rises smoothly toward `2.8 V` with scattered IR |
| **`THRU`** | `(39.61, 18.16)` | `THRU` (`U1.6`) | `0.29 – 0.31 V` (dark) | Drops cleanly when direct IR beam is blocked |
