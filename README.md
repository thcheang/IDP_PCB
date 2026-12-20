# WM2 Wastewater Sensor PCB (Rev 2.1)

[![Live 3D Guide](https://img.shields.io/badge/Live%20Demo-3D%20Bench%20Test%20Guide-10b981?style=for-the-badge)](https://thcheang.github.io/IDP_PCB/)

![PCB](https://img.shields.io/badge/PCB-4--Layer%2065%C3%9745mm-2ea44f)
![Interface](https://img.shields.io/badge/Interface-I2C%20%2B%202%20GPIO-0969da)
![Simulation](https://img.shields.io/badge/LTspice-Verified-success)
![License](https://img.shields.io/badge/License-MIT-blue)

> A custom 4-layer sensor instrumentation PCB for wastewater quality monitoring — measuring **pH, temperature, optical turbidity, and color** through a single host MCU interface.
>
> **Interactive Tool:** [Launch the Live 3D PCB Bench Test Guide →](https://thcheang.github.io/IDP_PCB/)

| 3D PCB Top View | 3D PCB Bottom View (pH Guard Ring) |
| :---: | :---: |
| ![WM2 Sensor PCB Top 3D Render](docs/images/pcb_3d_top_hero.png) | ![WM2 Sensor PCB Bottom 3D Render](docs/images/pcb_3d_bottom_hero.png) |

---

## Key Features

- **pH Measurement:** High-impedance analog front-end (`LMP91200`) with driven guard ring and isolated bulkhead BNC input.
- **Optical Turbidity & TSS:** Dual transimpedance amplifiers (`MCP6002`) reading 90° scattered and 180° transmitted 860 nm IR light (`BPW34` photodiodes).
- **Color & Temperature:** Plug-and-play I²C headers for a 14-channel spectral color sensor (`AS7343`) and waterproof temperature probe (`TMP117`).
- **On-Board Digitization:** 16-bit I²C ADC (`ADS1115`) converts all analog pH and optical channels directly on the board.
- **Protected Power Input:** USB-C 5 V input with PTC fuse, TVS surge protection, and low-noise 3.3 V regulation.

---

## System Architecture

```mermaid
flowchart LR
    USB[USB-C 5V Input] --> PWR[Power & Protection]
    PWR --> LDO[3.3V Regulated Rails]
    PWR --> WLED[White LED Driver]

    LDO --> IRLED[IR LED Driver]
    LDO --> PH[pH Front-End]
    LDO --> TIA[Optical Turbidity TIAs]

    PH --> ADC[16-bit ADC]
    TIA --> ADC

    ADC --> I2C[I2C Bus]
    TEMP[Temperature Probe] --> I2C
    COLOR[Spectral Color Sensor] --> I2C
    I2C <--> MCU[Host MCU]
```

---

## At-a-Glance Specifications

| Parameter | Value |
| :--- | :--- |
| **Board Size** | `65 × 45 mm`, 4-layer FR-4 (`1.6 mm`) |
| **Power Input** | `5 V` DC via USB-C (`~6 mA` idle, `~20 mA` active) |
| **Measured Parameters** | pH, Temperature, Turbidity / TSS, ADMI Color |
| **Host Interface** | 5-pin header (`GND`, `SDA`, `SCL`, `LED_EN`, `WHITE_EN`) |
| **Design Verification** | LTspice simulated across power, analog, optical, and I²C blocks |

---

## Interactive 3D Bench Test Guide

This repository includes an interactive **3D WebGL Bench Test Guide** (`web-test-guide/`) built with Blender and Three.js to walk through full PCB bring-up step by step using a multimeter and oscilloscope.

**[Open Live 3D Bench Test Guide →](https://thcheang.github.io/IDP_PCB/)**

[![Interactive 3D Bench Test Guide](docs/images/web_test_guide_preview.png)](https://thcheang.github.io/IDP_PCB/)

- Highlights exact probe pads on an interactive 3D PCB model (top & bottom views)
- Separates **Multimeter** checks and **Oscilloscope** checks with expected vs. fault waveform previews
- Exports bench test results to CSV or printable PDF

### Run Locally
```bash
cd web-test-guide
npm install
npm run build
node serve-offline.mjs
```
Then open `http://127.0.0.1:4173` in your browser.

---

## Repository Structure

```text
├── docs/              # Sensor wiring/interface spec, LTspice simulation summary & PCB renders
├── hardware/
│   ├── schematic/     # EasyEDA Pro project (.epro) & schematic (PNG / PDF)
│   ├── fab/           # Manufacturing Gerbers (.zip) & BOM (.csv)
│   └── cad/           # 3D PCB STEP model & Blender (.blend) PCB file
├── simulation/        # LTspice circuit netlists & component models
├── test-results/      # Bench bring-up logs & oscilloscope captures
└── web-test-guide/    # Interactive 3D Multimeter & Oscilloscope guide web app
```

---

## Detailed Documentation

For full pinouts, circuit details, and simulation data, see:
- [Circuit Schematic (PNG)](hardware/schematic/WM2_Sensor_PCB_v2.1_Schematic.png) · [PDF](hardware/schematic/WM2_Sensor_PCB_v2.1_Schematic.pdf) · [EasyEDA Pro Project (.epro)](hardware/schematic/WM2_Sensor_PCB_v2.1.epro)
- [Sensor Wiring & Interface Specification](docs/Sensor_Wiring_and_Interface_Spec.md)
- [LTspice Simulation Summary](docs/Electrical_Simulation_Summary.md)

---

## License

MIT License — see [LICENSE](LICENSE).
