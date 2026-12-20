import React, { useEffect, useRef, useState } from 'react';
import { Activity, Eye } from 'lucide-react';

function evalWaveform(type, variant, x, phase) {
  // x in [0, 1] across the 10-div screen; return { y1, y2 } in [-1, 1] (normalized screen space)
  const noise = (amp, freq = 97) => amp * (Math.sin(x * freq + phase * 11) * 0.6 + Math.sin(x * freq * 2.3 - phase * 17) * 0.4);

  switch (type) {
    case 'power_ramp': {
      const t = Math.max(0, (x - 0.16) / 0.18);
      if (variant === 'overshoot') {
        const u = Math.max(0, x - 0.16);
        const y1 = u === 0 ? -0.65 : -0.65 + 1.15 * (1 - Math.exp(-u * 16) * Math.cos(u * 55));
        const y2 = u === 0 ? -0.65 : -0.65 + 0.78 * (1 - Math.exp(-u * 14));
        return { y1, y2 };
      }
      if (variant === 'oscillate') {
        const u = Math.max(0, x - 0.16);
        const y1 = u === 0 ? -0.65 : 0.45 - 0.18 * Math.sin(u * 35);
        const y2 = u === 0 ? -0.65 : 0.05 + 0.34 * Math.sin(u * 80 + phase * 2);
        return { y1, y2 };
      }
      const r1 = 1 - Math.exp(-t * 4.5);
      const r2 = 1 - Math.exp(-Math.max(0, t - 0.15) * 4.8);
      return {
        y1: -0.65 + (x < 0.16 ? 0 : r1 * 1.15) + noise(0.01),
        y2: -0.65 + (x < 0.19 ? 0 : r2 * 0.78) + noise(0.008),
      };
    }

    case 'rail_ripple': {
      if (variant === 'noisy') {
        const sw = Math.sin(x * 50 + phase) * 0.32 + Math.sin(x * 150) * 0.14;
        return { y1: 0.38 + sw, y2: -0.35 + sw * 0.55 + noise(0.05) };
      }
      if (variant === 'oscillate') {
        return { y1: 0.38 + Math.sin(x * 45) * 0.1, y2: -0.35 + Math.sin(x * 95 + phase * 3) * 0.42 };
      }
      const sw = Math.sin(x * 50 + phase) * 0.16 + Math.sin(x * 150) * 0.05;
      return { y1: 0.38 + sw + noise(0.015), y2: -0.35 + noise(0.025) };
    }

    case 'rc_filter_compare': {
      if (variant === 'noisy') {
        return { y1: 0.36 + noise(0.09, 80), y2: -0.36 + Math.sin(x * 75 + phase) * 0.25 + noise(0.07) };
      }
      return { y1: 0.36 + Math.sin(x * 65 + phase) * 0.1 + noise(0.04, 110), y2: -0.36 + noise(0.018, 130) };
    }

    case 'ph_noise_floor':
    case 'ph_wet_hum': {
      if (variant === 'hum50') {
        return {
          y1: type === 'ph_wet_hum' ? 0.15 + Math.sin(x * 10 * Math.PI + phase * 1.5) * 0.52 + noise(0.03) : 0.42 + noise(0.018),
          y2: type === 'ph_wet_hum' ? -0.45 + noise(0.018) : -0.15 + Math.sin(x * 10 * Math.PI + phase * 1.5) * 0.48 + noise(0.03),
        };
      }
      if (variant === 'oscillate') {
        return { y1: 0.42 + noise(0.04), y2: -0.25 + Math.sin(x * 120 + phase * 4) * 0.44 };
      }
      return { y1: 0.36 + noise(0.02), y2: -0.36 + noise(0.024) };
    }

    case 'tia_stability': {
      if (variant === 'oscillate') {
        return { y1: 0.25 + Math.sin(x * 135 + phase * 4) * 0.48, y2: -0.45 + noise(0.02) };
      }
      return { y1: 0.35 + noise(0.022), y2: -0.35 + noise(0.018) };
    }

    case 'rail_droop': {
      // CH1 (Yellow) = LED_EN pulse (fixed on CH1 for Preset C), CH2 (Cyan) = 3.3V AC droop
      const on = x > 0.25 && x < 0.72;
      const y1 = on ? 0.68 : 0.16;
      let droop = 0;
      if (x > 0.25) {
        const u = x - 0.25;
        droop -= (variant === 'droop_bad' ? 0.42 : 0.06) * Math.exp(-u * 18) * (variant === 'droop_bad' ? Math.cos(u * 45) : 1);
      }
      if (x > 0.72) {
        const u = x - 0.72;
        droop += (variant === 'droop_bad' ? 0.3 : 0.04) * Math.exp(-u * 18);
      }
      return { y1, y2: -0.35 + droop + noise(0.018) };
    }

    case 'led_switch': {
      const high = (x > 0.2 && x < 0.65);
      const y1 = high ? 0.62 : 0.12;
      if (variant === 'soft_sat') {
        return { y1, y2: high ? -0.42 : -0.05 };
      }
      if (variant === 'flat') {
        return { y1, y2: -0.68 + noise(0.01) };
      }
      return { y1, y2: high ? -0.72 : -0.18 + noise(0.01) };
    }

    case 'tia_step_scat':
    case 'tia_step_thru': {
      const isThru = type === 'tia_step_thru';
      const high = x > 0.2 && x < 0.7;
      const y1 = high ? 0.68 : 0.25;
      const tau = variant === 'slow' ? 0.22 : isThru ? 0.032 : 0.068;
      let y2 = -0.65;
      if (variant === 'tiny') {
        y2 = high ? -0.58 : -0.65;
      } else if (x > 0.2 && x <= 0.7) {
        const u = x - 0.2;
        let step = 1 - Math.exp(-u / tau);
        if (variant === 'ringing') {
          step = 1 - Math.exp(-u * 14) * Math.cos(u * 75);
        }
        let val = -0.65 + step * (variant === 'clipped' ? 1.15 : 0.76);
        if (variant === 'clipped') val = Math.min(0.08, val);
        y2 = val;
      } else if (x > 0.7) {
        const u = x - 0.7;
        const peak = variant === 'clipped' ? 0.08 : 0.11;
        let dec = Math.exp(-u / tau);
        if (variant === 'ringing') dec = Math.exp(-u * 14) * Math.cos(u * 75);
        y2 = -0.65 + (peak + 0.65) * dec;
      }
      return { y1, y2: y2 + noise(0.01) };
    }

    case 'ambient_100hz': {
      if (variant === 'ripple100') {
        return { y1: 0.2 + Math.abs(Math.sin(x * 10 * Math.PI + phase)) * 0.45 - 0.2, y2: -0.45 + Math.abs(Math.sin(x * 10 * Math.PI + phase)) * 0.08 };
      }
      return { y1: 0.35 + noise(0.02), y2: -0.35 + noise(0.015) };
    }

    case 'i2c_clock': {
      if (variant === 'flat_high') return { y1: 0.62, y2: -0.05 };
      const freq = variant === 'rounded' ? 24 : 9;
      const frac = (x * freq) % 1;
      let clk = frac < 0.48 ? 0.62 : 0.12;
      if (variant === 'rounded' && frac < 0.48) {
        clk = 0.12 + 0.5 * (1 - Math.exp(-frac * 4.5));
      }
      const bitIdx = Math.floor(x * freq);
      const dataBits = [0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1];
      const d = dataBits[bitIdx % dataBits.length];
      let sda = d ? -0.1 : -0.62;
      if (variant === 'rounded' && d) {
        sda = -0.62 + 0.52 * (1 - Math.exp(-frac * 4.2));
      }
      return { y1: clk, y2: sda };
    }

    case 'i2c_risetime': {
      const start = 0.24;
      const tau = variant === 'slow_rise' ? 0.24 : 0.075;
      const lowLvl = variant === 'high_vol' ? -0.35 : -0.68;
      const edge = (u) => (u <= 0 ? lowLvl : lowLvl + (0.58 - lowLvl) * (1 - Math.exp(-u / tau)));
      return {
        y1: edge(x - (start + 0.06)),
        y2: edge(x - start),
      };
    }

    case 'i2c_ack': {
      // 9 clock pulses (address 0x49 = 1001001 + W=0 + ACK=0 or NACK=1)
      const slot = (x - 0.08) / 0.092;
      const idx = Math.floor(slot);
      const frac = slot - idx;
      let scl = 0.65;
      let sda = -0.1;
      if (x < 0.06) {
        scl = 0.65; sda = -0.1;
      } else if (x < 0.08) {
        scl = 0.65; sda = -0.65; // START condition!
      } else if (idx >= 0 && idx < 9) {
        scl = frac > 0.35 && frac < 0.78 ? 0.65 : 0.15;
        const bits = [1, 0, 0, 1, 0, 0, 1, 0, variant === 'nack' ? 1 : 0];
        sda = bits[idx] ? -0.1 : -0.65;
      } else {
        scl = 0.65; sda = x > 0.94 ? -0.1 : -0.65; // STOP
      }
      return { y1: scl, y2: sda };
    }

    case 'firmware_seq': {
      if (variant === 'overlap') {
        const y1 = x > 0.15 && x < 0.58 ? 0.62 : 0.12;
        const y2 = x > 0.40 && x < 0.82 ? -0.12 : -0.65;
        return { y1, y2 };
      }
      if (variant === 'short_pulse') {
        const y1 = x > 0.22 && x < 0.25 ? 0.62 : 0.12;
        const y2 = x > 0.62 && x < 0.65 ? -0.12 : -0.65;
        return { y1, y2 };
      }
      const y1 = x > 0.14 && x < 0.44 ? 0.62 : 0.12;
      const y2 = x > 0.56 && x < 0.86 ? -0.12 : -0.65;
      return { y1, y2 };
    }

    default:
      return { y1: 0.3 + noise(0.02), y2: -0.3 + noise(0.02) };
  }
}

export default function OscilloscopeVisual({ step, selectedOption }) {
  const canvasRef = useRef(null);
  const [showExpectedRef, setShowExpectedRef] = useState(false);

  const scope = step?.scope;
  const activeVariant =
    showExpectedRef || !selectedOption ? 'good' : selectedOption.waveVariant || 'good';
  const activeReadouts =
    showExpectedRef || !selectedOption?.readouts
      ? scope?.readouts
      : selectedOption.readouts;

  useEffect(() => {
    setShowExpectedRef(false);
  }, [step?.id, selectedOption?.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scope) return;
    const ctx = canvas.getContext('2d');
    let rafId = 0;
    let phase = 0;

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      phase += 0.045;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 400;
      const h = canvas.clientHeight || 170;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Deep CRT/DSO background
      ctx.fillStyle = '#050b12';
      ctx.fillRect(0, 0, w, h);

      // 10x8 Graticule grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 10; i++) {
        const gx = (w * i) / 10;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let j = 1; j < 8; j++) {
        const gy = (h * j) / 8;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Center crosshair axes
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(w / 2, 0);
      ctx.lineTo(w / 2, h);
      ctx.stroke();

      // Trigger line marker
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.35);
      ctx.lineTo(w, h * 0.35);
      ctx.stroke();
      ctx.setLineDash([]);

      const samples = 240;
      const drawTrace = (channelIdx, color) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.0;
        ctx.shadowColor = color;
        ctx.shadowBlur = 7;
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const xn = i / samples;
          const res = evalWaveform(scope.waveform, activeVariant, xn, phase);
          const yn = channelIdx === 1 ? res.y1 : res.y2;
          const px = xn * w;
          const py = h * 0.5 - yn * (h * 0.42);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      };

      drawTrace(1, scope.ch1?.color || '#facc15');
      if (scope.ch2) {
        drawTrace(2, scope.ch2?.color || '#38bdf8');
      }

      // Corner overlay labels
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = scope.ch1?.color || '#facc15';
      ctx.fillText(`CH1 ${scope.ch1?.coupling} ${scope.ch1?.vDiv}`, 8, 15);
      if (scope.ch2) {
        ctx.fillStyle = scope.ch2?.color || '#38bdf8';
        ctx.fillText(`CH2 ${scope.ch2?.coupling} ${scope.ch2?.vDiv}`, 8, h - 8);
      }
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.fillText(`${scope.timeDiv}  |  BW: ${scope.bwLimit}`, w - 8, 15);
      ctx.restore();
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [scope, activeVariant]);

  if (!scope) return null;

  const verdict = showExpectedRef ? 'good' : selectedOption?.verdict || 'expected';

  return (
    <div className="scope-card">
      <div className="scope-top-row">
        <div className="scope-brand">
          <Activity size={14} className="text-cyan" />
          <span>DSO WAVEFORM PREVIEW</span>
        </div>
        <div className="scope-top-actions">
          {selectedOption && selectedOption.verdict !== 'good' && (
            <button
              type="button"
              className={`compare-btn ${showExpectedRef ? 'active' : ''}`}
              onClick={() => setShowExpectedRef((v) => !v)}
            >
              <Eye size={12} />
              <span>{showExpectedRef ? 'Showing Expected' : 'Compare Expected'}</span>
            </button>
          )}
          <span className={`dmm-state-pill ${verdict}`}>
            {showExpectedRef
              ? 'Expected (GOOD)'
              : selectedOption
              ? `Preview: ${selectedOption.verdict.toUpperCase()}`
              : 'Expected Trace'}
          </span>
        </div>
      </div>

      <div className="scope-screen-wrap">
        <canvas ref={canvasRef} className="scope-canvas" />
      </div>

      {/* Live Scope Measurement Strip */}
      <div className="scope-readout-strip">
        <div className="scope-metric">
          <span className="dot-ch1" />
          <strong>{scope.ch1.label}:</strong> {activeReadouts?.ch1}
        </div>
        {scope.ch2 && (
          <div className="scope-metric">
            <span className="dot-ch2" />
            <strong>{scope.ch2.label}:</strong> {activeReadouts?.ch2}
          </div>
        )}
        <div className="scope-metric accent">{activeReadouts?.metric}</div>
      </div>

      <div className="scope-settings-row">
        <span><strong>Trig:</strong> {scope.trigger}</span>
        <span><strong>Probes:</strong> {scope.ch1.probe}</span>
        <span><strong>Timebase:</strong> {scope.timeDiv}</span>
      </div>
    </div>
  );
}
