import React, { useRef } from 'react';
import {
  X,
  Printer,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  SkipForward,
  Clock,
} from 'lucide-react';
import { STAGES, MULTIMETER_STEPS } from '../data/multimeterSteps';
import { OSCILLOSCOPE_STEPS } from '../data/oscilloscopeSteps';

export default function ReportModal({ progress, onClose, onImportProgress }) {
  const fileRef = useRef(null);
  const allSteps = [...MULTIMETER_STEPS, ...OSCILLOSCOPE_STEPS];

  const computeStats = (steps) => {
    let pass = 0, caution = 0, bad = 0, skipped = 0, pending = 0;
    for (const s of steps) {
      const rec = progress[s.id];
      if (!rec || rec.status === 'pending') pending++;
      else if (rec.status === 'skipped') skipped++;
      else {
        const opt = s.options.find((o) => o.id === rec.selectedOptionId);
        if (!opt || opt.verdict === 'good') pass++;
        else if (opt.verdict === 'caution') caution++;
        else bad++;
      }
    }
    return { total: steps.length, pass, caution, bad, skipped, pending };
  };

  const dmmStats = computeStats(MULTIMETER_STEPS);
  const scopeStats = computeStats(OSCILLOSCOPE_STEPS);
  const totalStats = computeStats(allSteps);

  const exportCSV = () => {
    const header = [
      'Section',
      'Stage',
      'Step ID',
      'Test Title',
      'Status',
      'Verdict',
      'Selected Result',
      'Bench Measurement Note',
      'Timestamp',
    ];
    const rows = allSteps.map((s) => {
      const rec = progress[s.id] || {};
      const opt = s.options.find((o) => o.id === rec.selectedOptionId);
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      return [
        s.instrument === 'multimeter' ? 'Multimeter' : 'Oscilloscope',
        s.setupId ? `Stage ${s.stage} / Setup ${s.setupId}` : `Stage ${s.stage}`,
        s.id,
        s.title,
        rec.status || 'pending',
        opt?.verdict || (rec.status === 'skipped' ? 'skipped' : ''),
        opt?.label || '',
        rec.note || '',
        rec.updatedAt || '',
      ]
        .map(esc)
        .join(',');
    });
    const csv = [header.join(','), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WM2_PCB_v2.1_Bench_Test_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJSON = () => {
    const payload = {
      board: 'WM2 Wastewater Sensor PCB Rev 2.1 (2026-12-14 Y5)',
      exportedAt: new Date().toISOString(),
      progress,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WM2_PCB_Test_Progress_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        const imported = parsed.progress || parsed;
        if (imported && typeof imported === 'object') {
          onImportProgress(imported);
        }
      } catch {
        alert('Invalid JSON progress file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="report-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header no-print">
          <div>
            <h2>WM2 Sensor PCB Rev 2.1 — Bench Test Sign-Off Report</h2>
            <p>Export for KIE3012 IDP Lab Logbook · 65 × 45 mm 4-Layer JLCPCB Y5</p>
          </div>
          <div className="modal-actions">
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              <Printer size={15} /> Print / Save PDF
            </button>
            <button type="button" className="btn-secondary" onClick={exportCSV}>
              <Download size={15} /> Export CSV
            </button>
            <button type="button" className="btn-secondary" onClick={exportJSON}>
              <Download size={15} /> Backup JSON
            </button>
            <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> Restore JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
            <button type="button" className="btn-icon" onClick={onClose} aria-label="Close report">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Document Area */}
        <div className="report-content">
          <div className="print-only-header">
            <h1>KIE3012 IDP — WM2 Wastewater Sensor Instrumentation PCB (Rev 2.1)</h1>
            <p>Bench Bring-Up &amp; Verification Sign-Off Report · Generated {new Date().toLocaleString()}</p>
          </div>

          <div className="report-summary-grid">
            <div className="summary-tile">
              <span className="tile-label">Overall Tested</span>
              <strong>{totalStats.total - totalStats.pending} / {totalStats.total}</strong>
              <span className="tile-sub">DMM {dmmStats.total - dmmStats.pending}/{dmmStats.total} · Scope {scopeStats.total - scopeStats.pending}/{scopeStats.total}</span>
            </div>
            <div className="summary-tile good">
              <span className="tile-label"><CheckCircle2 size={14} /> Passed (Good)</span>
              <strong>{totalStats.pass}</strong>
              <span className="tile-sub">Within specification</span>
            </div>
            <div className="summary-tile caution">
              <span className="tile-label"><AlertTriangle size={14} /> Caution</span>
              <strong>{totalStats.caution}</strong>
              <span className="tile-sub">Marginal / inspect</span>
            </div>
            <div className="summary-tile bad">
              <span className="tile-label"><XCircle size={14} /> Faults (Bad)</span>
              <strong>{totalStats.bad}</strong>
              <span className="tile-sub">Needs rework</span>
            </div>
            <div className="summary-tile muted">
              <span className="tile-label"><SkipForward size={14} /> Skipped</span>
              <strong>{totalStats.skipped}</strong>
              <span className="tile-sub">{totalStats.pending} pending</span>
            </div>
          </div>

          {[
            { name: 'Section 1: Multimeter Bench Verification (Stages 0–4)', steps: MULTIMETER_STEPS, isScope: false },
            { name: 'Section 2: Oscilloscope Lab Verification (Stages 2–4, Grouped by 4 Minimal-Change Setups)', steps: OSCILLOSCOPE_STEPS, isScope: true },
          ].map((sec) => (
            <div key={sec.name} className="report-section">
              <h3>{sec.name}</h3>
              <table className="report-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>{sec.isScope ? 'Stage / Setup' : 'Stage'}</th>
                    <th>Test Step</th>
                    <th>Status / Verdict</th>
                    <th>Selected Observation &amp; Note</th>
                  </tr>
                </thead>
                <tbody>
                  {sec.steps.map((s) => {
                    const rec = progress[s.id] || { status: 'pending' };
                    const opt = s.options.find((o) => o.id === rec.selectedOptionId);
                    const stageMeta = STAGES.find((st) => st.id === s.stage);
                    return (
                      <tr key={s.id}>
                        <td className="mono">{s.id}</td>
                        <td>{sec.isScope ? `Stage ${s.stage} · Setup ${s.setupId}` : stageMeta?.code}</td>
                        <td>{s.title}</td>
                        <td>
                          {rec.status === 'done' && (
                            <span className={`r-badge ${opt?.verdict || 'good'}`}>
                              {(opt?.verdict || 'GOOD').toUpperCase()}
                            </span>
                          )}
                          {rec.status === 'skipped' && (
                            <span className="r-badge skipped">SKIPPED</span>
                          )}
                          {(!rec.status || rec.status === 'pending') && (
                            <span className="r-badge pending"><Clock size={11} /> PENDING</span>
                          )}
                        </td>
                        <td>
                          <div>{opt?.label || '—'}</div>
                          {rec.note && <div className="r-note">Note: {rec.note}</div>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
