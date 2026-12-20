import React from 'react';
import { Volume2 } from 'lucide-react';

const DIAL_MODES = [
  { id: 'DCV', label: 'V⎓', angle: -52 },
  { id: 'OHM', label: 'Ω', angle: -18 },
  { id: 'CONT', label: '🔊', angle: 18 },
  { id: 'DIODE', label: '▶|', angle: 52 },
];

export default function MultimeterVisual({ step, selectedOption }) {
  const mode = step?.dmm?.mode || 'DCV';
  const activeDial = DIAL_MODES.find((d) => d.id === mode) || DIAL_MODES[0];

  const displayText = selectedOption?.dmmDisplay || step?.dmm?.expectedDisplay || '---';
  const verdict = selectedOption?.verdict || 'expected';
  const isBeeping =
    mode === 'CONT' &&
    displayText !== 'OL' &&
    !displayText.includes('STOP') &&
    !displayText.includes('SWAP');

  const lcdClass =
    verdict === 'good'
      ? 'lcd-good'
      : verdict === 'bad'
      ? 'lcd-bad'
      : verdict === 'caution'
      ? 'lcd-caution'
      : 'lcd-neutral';

  return (
    <div className="dmm-card">
      <div className="dmm-top-row">
        <div className="dmm-brand">
          <span className="dmm-badge">DMM SIM</span>
          <span className="dmm-range">{step?.dmm?.range || 'Auto'}</span>
        </div>
        <div className={`dmm-state-pill ${verdict}`}>
          {selectedOption ? `Preview: ${verdict.toUpperCase()}` : 'Expected Reading'}
        </div>
      </div>

      <div className="dmm-body">
        {/* Crisp Backlit LCD */}
        <div className={`dmm-lcd ${lcdClass}`}>
          <div className="lcd-meta">
            <span>{mode === 'DCV' ? 'DC AUTO' : mode === 'OHM' ? 'OHMS AUTO' : mode === 'CONT' ? 'CONTINUITY' : 'DIODE TEST'}</span>
            {isBeeping && (
              <span className="beep-indicator">
                <Volume2 size={12} /> BEEP
              </span>
            )}
          </div>
          <div className="lcd-value">{displayText}</div>
          <div className="lcd-sub">
            {selectedOption ? selectedOption.label : step?.expectedSummary}
          </div>
        </div>

        {/* Rotary Mode Dial */}
        <div className="dmm-dial-wrap" aria-label={`Multimeter mode ${mode}`}>
          <svg viewBox="0 0 110 110" className="dmm-dial-svg">
            <circle cx="55" cy="55" r="46" fill="#0f172a" stroke="#334155" strokeWidth="2" />
            {DIAL_MODES.map((m) => {
              const rad = ((m.angle - 90) * Math.PI) / 180;
              const tx = 55 + Math.cos(rad) * 35;
              const ty = 55 + Math.sin(rad) * 35;
              const isAct = m.id === mode;
              return (
                <text
                  key={m.id}
                  x={tx}
                  y={ty + 4}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isAct ? '800' : '600'}
                  fill={isAct ? '#38bdf8' : '#64748b'}
                >
                  {m.label}
                </text>
              );
            })}
            <g transform={`rotate(${activeDial.angle} 55 55)`}>
              <circle cx="55" cy="55" r="21" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              <rect x="52" y="34" width="6" height="22" rx="3" fill="#38bdf8" />
              <circle cx="55" cy="55" r="5" fill="#0f172a" />
            </g>
          </svg>
          <div className="dmm-jacks">
            <span className="jack-dot red" title="Red (+) V/Ω/Diode jack">VΩ</span>
            <span className="jack-dot black" title="Black (COM) jack">COM</span>
          </div>
        </div>
      </div>
    </div>
  );
}
