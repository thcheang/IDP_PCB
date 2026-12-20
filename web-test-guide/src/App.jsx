import React, { useEffect, useMemo, useState } from 'react';
import {
  Gauge,
  Activity,
  CheckCircle2,
  Circle,
  SkipForward,
  AlertTriangle,
  XCircle,
  ChevronLeft,
  ChevronRight,
  FileText,
  RotateCcw,
  ShieldAlert,
  Crosshair,
  Wrench,
  MapPin,
  Power,
  Check,
  Sparkles,
  Sliders,
  Clock,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Zap,
  Plug,
  Unplug,
} from 'lucide-react';
import { STAGES, MULTIMETER_STEPS } from './data/multimeterSteps';
import {
  SCOPE_STAGES,
  SCOPE_SETUPS,
  SCOPE_BEGINNER_CHEATSHEET,
  OSCILLOSCOPE_STEPS,
} from './data/oscilloscopeSteps';
import { PIN_COORDS } from './data/pinCoordinates';
import PCBViewer3D from './components/PCBViewer3D';
import MultimeterVisual from './components/MultimeterVisual';
import OscilloscopeVisual from './components/OscilloscopeVisual';
import ReportModal from './components/ReportModal';

const STORAGE_KEY = 'wm2_pcb_v21_test_guide_progress_v3';

const ROLE_COLORS = {
  red: '#ef4444',
  black: '#94a3b8',
  ch1: '#facc15',
  ch2: '#38bdf8',
  gnd: '#cbd5e1',
};

function loadProgress() {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('wm2_pcb_v21_test_guide_progress_v2') ||
      localStorage.getItem('wm2_pcb_v21_test_guide_progress_v1');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [section, setSection] = useState('multimeter'); // 'multimeter' | 'oscilloscope'
  const [dmmStageId, setDmmStageId] = useState(0); // 0..4
  const [scopeStageId, setScopeStageId] = useState(2); // 2..4
  const [activeStepId, setActiveStepId] = useState(MULTIMETER_STEPS[0].id);
  const [progress, setProgress] = useState(loadProgress);
  const [focusedPinId, setFocusedPinId] = useState(null);
  const [inspectComponent, setInspectComponent] = useState(null);
  const [showReport, setShowReport] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [showDialCard, setShowDialCard] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota errors
    }
  }, [progress]);

  const sectionSteps = section === 'multimeter' ? MULTIMETER_STEPS : OSCILLOSCOPE_STEPS;

  const groupSteps = useMemo(() => {
    if (section === 'multimeter') {
      return MULTIMETER_STEPS.filter((s) => s.stage === dmmStageId);
    }
    return OSCILLOSCOPE_STEPS.filter((s) => s.stage === scopeStageId);
  }, [section, dmmStageId, scopeStageId]);

  const currentStep = useMemo(() => {
    const found = groupSteps.find((s) => s.id === activeStepId);
    return found || groupSteps[0] || null;
  }, [groupSteps, activeStepId]);

  const currentDmmStage = STAGES.find((st) => st.id === dmmStageId) || STAGES[0];
  const currentScopeStage = SCOPE_STAGES.find((st) => st.id === scopeStageId) || SCOPE_STAGES[0];
  const currentScopeSetup = currentStep?.setupId ? SCOPE_SETUPS[currentStep.setupId] : null;

  useEffect(() => {
    setInspectComponent(null);
    setFocusedPinId(null);
    if (currentStep?.knobChange?.type === 'dial') {
      setShowDialCard(true);
    }
  }, [currentStep?.id]);

  const handleSelectSection = (nextSec) => {
    setSection(nextSec);
    if (nextSec === 'multimeter') {
      const list = MULTIMETER_STEPS.filter((s) => s.stage === dmmStageId);
      setActiveStepId((list[0] || MULTIMETER_STEPS[0]).id);
    } else {
      const list = OSCILLOSCOPE_STEPS.filter((s) => s.stage === scopeStageId);
      setActiveStepId((list[0] || OSCILLOSCOPE_STEPS[0]).id);
    }
  };

  const handleSelectDmmStage = (nextStageId) => {
    setDmmStageId(nextStageId);
    const matches = MULTIMETER_STEPS.filter((s) => s.stage === nextStageId);
    if (matches.length > 0) setActiveStepId(matches[0].id);
  };

  const handleSelectScopeStage = (nextStageId) => {
    setScopeStageId(nextStageId);
    const matches = OSCILLOSCOPE_STEPS.filter((s) => s.stage === nextStageId);
    if (matches.length > 0) setActiveStepId(matches[0].id);
  };

  const stepRecord = currentStep ? progress[currentStep.id] || {} : {};
  const selectedOption = currentStep
    ? currentStep.options.find((o) => o.id === stepRecord.selectedOptionId) || null
    : null;

  const updateStepRecord = (stepId, patch) => {
    setProgress((prev) => ({
      ...prev,
      [stepId]: {
        ...(prev[stepId] || {}),
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleChooseOption = (optId) => {
    if (!currentStep) return;
    updateStepRecord(currentStep.id, {
      selectedOptionId: optId,
      status: stepRecord.status === 'done' ? 'done' : 'pending',
    });
  };

  const handleNoteChange = (val) => {
    if (!currentStep) return;
    updateStepRecord(currentStep.id, { note: val });
  };

  const goToStepByGlobalOffset = (delta) => {
    if (!currentStep) return;
    const idx = sectionSteps.findIndex((s) => s.id === currentStep.id);
    const next = sectionSteps[idx + delta];
    if (next) {
      if (section === 'multimeter') {
        setDmmStageId(next.stage);
      } else {
        setScopeStageId(next.stage);
      }
      setActiveStepId(next.id);
    }
  };

  const handleMarkDoneAndNext = () => {
    if (!currentStep) return;
    const fallbackOptId =
      stepRecord.selectedOptionId ||
      currentStep.options.find((o) => o.verdict === 'good')?.id ||
      currentStep.options[0].id;

    updateStepRecord(currentStep.id, {
      status: 'done',
      selectedOptionId: fallbackOptId,
    });
    goToStepByGlobalOffset(1);
  };

  const handleSkipAndNext = () => {
    if (!currentStep) return;
    updateStepRecord(currentStep.id, { status: 'skipped' });
    goToStepByGlobalOffset(1);
  };

  const handleToggleDoneStatus = () => {
    if (!currentStep) return;
    if (stepRecord.status === 'done') {
      updateStepRecord(currentStep.id, { status: 'pending' });
    } else {
      const fallbackOptId =
        stepRecord.selectedOptionId ||
        currentStep.options.find((o) => o.verdict === 'good')?.id ||
        currentStep.options[0].id;
      updateStepRecord(currentStep.id, { status: 'done', selectedOptionId: fallbackOptId });
    }
  };

  const handleResetAll = () => {
    if (window.confirm('Clear all saved Done/Skipped statuses, selected results, and notes?')) {
      setProgress({});
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('wm2_pcb_v21_test_guide_progress_v2');
      localStorage.removeItem('wm2_pcb_v21_test_guide_progress_v1');
    }
  };

  const countCompleted = (steps) =>
    steps.filter((s) => {
      const st = progress[s.id]?.status;
      return st === 'done' || st === 'skipped';
    }).length;

  const dmmDone = countCompleted(MULTIMETER_STEPS);
  const scopeDone = countCompleted(OSCILLOSCOPE_STEPS);
  const totalStepsCount = MULTIMETER_STEPS.length + OSCILLOSCOPE_STEPS.length;
  const totalDoneCount = dmmDone + scopeDone;
  const overallPct = Math.round((totalDoneCount / totalStepsCount) * 100);

  const globalIdx = currentStep ? sectionSteps.findIndex((s) => s.id === currentStep.id) : -1;

  const getStepStatusIcon = (step) => {
    const rec = progress[step.id];
    if (!rec || rec.status === 'pending') return <Circle size={15} className="st-pending" />;
    if (rec.status === 'skipped') return <SkipForward size={15} className="st-skipped" />;
    const opt = step.options.find((o) => o.id === rec.selectedOptionId);
    if (opt?.verdict === 'bad') return <XCircle size={15} className="st-bad" />;
    if (opt?.verdict === 'caution') return <AlertTriangle size={15} className="st-caution" />;
    return <CheckCircle2 size={15} className="st-good" />;
  };

  return (
    <div className="app-root">
      {/* ================= TOP HEADER BAR ================= */}
      <header className="top-header">
        <div className="brand-block">
          <div className="brand-logo">WM2</div>
          <div>
            <h1>Sensor PCB Rev 2.1 — Bench Test Guide</h1>
            <div className="brand-sub">
              65 × 45 mm 4-Layer · JLCPCB Y5 · Offline Interactive 3D Verification
            </div>
          </div>
        </div>

        {/* Separated Instrument Sections: 1) Multimeter & 2) Oscilloscope */}
        <nav className="section-switcher" aria-label="Test instrument sections">
          <button
            type="button"
            className={`sec-tab ${section === 'multimeter' ? 'active-dmm' : ''}`}
            onClick={() => handleSelectSection('multimeter')}
          >
            <Gauge size={17} />
            <div className="sec-tab-text">
              <strong>1. Multimeter Section</strong>
              <span>
                Stages 0–4 · {dmmDone}/{MULTIMETER_STEPS.length} checked
              </span>
            </div>
          </button>

          <button
            type="button"
            className={`sec-tab ${section === 'oscilloscope' ? 'active-scope' : ''}`}
            onClick={() => handleSelectSection('oscilloscope')}
          >
            <Activity size={17} />
            <div className="sec-tab-text">
              <strong>2. Oscilloscope Section</strong>
              <span>
                Stages 2–4 · 4 Setups (~17 min) · {scopeDone}/{OSCILLOSCOPE_STEPS.length}
              </span>
            </div>
          </button>
        </nav>

        {/* Overall Progress & Report Export */}
        <div className="header-actions">
          <div className="overall-progress">
            <div className="op-row">
              <span>Total Progress</span>
              <strong>{overallPct}%</strong>
            </div>
            <div className="op-track">
              <div className="op-fill" style={{ width: `${overallPct}%` }} />
            </div>
          </div>

          <button type="button" className="btn-report" onClick={() => setShowReport(true)}>
            <FileText size={15} />
            <span>Sign-Off Report</span>
          </button>
          <button
            type="button"
            className="btn-icon-hdr"
            onClick={handleResetAll}
            title="Reset all test progress"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </header>

      {/* ================= STAGE BAR: DMM (STAGES 0-4) OR OSCILLOSCOPE (STAGES 2-4 WITH HARDWARE HOOKUP!) ================= */}
      {section === 'multimeter' ? (
        <div className="stage-bar">
          {STAGES.map((st) => {
            const stepsInStage = MULTIMETER_STEPS.filter((s) => s.stage === st.id);
            const doneInStage = countCompleted(stepsInStage);
            const isComplete = stepsInStage.length > 0 && doneInStage === stepsInStage.length;
            return (
              <button
                key={st.id}
                type="button"
                className={`stage-pill ${dmmStageId === st.id ? 'active' : ''} ${
                  isComplete ? 'complete-stage' : ''
                }`}
                onClick={() => handleSelectDmmStage(st.id)}
              >
                <div className="sp-top">
                  <span className="sp-code">{st.code}</span>
                  <span className={`pwr-dot ${st.powerState === 'OFF' ? 'off' : 'on'}`}>
                    {st.powerState}
                  </span>
                </div>
                <div className="sp-title">{st.title}</div>
                <div className="sp-meta">
                  <span>
                    {doneInStage}/{stepsInStage.length} done
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="stage-bar scope-stage-bar">
          {SCOPE_STAGES.map((st) => {
            const stepsInStage = OSCILLOSCOPE_STEPS.filter((s) => s.stage === st.id);
            const doneInStage = countCompleted(stepsInStage);
            const isComplete = doneInStage === stepsInStage.length;
            return (
              <button
                key={st.id}
                type="button"
                className={`stage-pill preset-pill ${scopeStageId === st.id ? 'active' : ''} ${
                  isComplete ? 'complete-stage' : ''
                }`}
                onClick={() => handleSelectScopeStage(st.id)}
              >
                <div className="sp-top">
                  <span className="sp-code">
                    {st.code} · {st.powerState}
                  </span>
                  <span className="time-pill">
                    <Clock size={10} /> {st.estTime}
                  </span>
                </div>
                <div className="sp-title">{st.title}</div>
                <div className="sp-preset-spec">{st.setupOverview}</div>
                <div className="sp-meta-row">
                  <span>
                    {doneInStage}/{stepsInStage.length} done
                  </span>
                  <span className="sp-stage-chip">{st.subtitle}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ================= MAIN 3-COLUMN WORKSPACE ================= */}
      <main className="workspace">
        {/* LEFT RAIL: STEP CHECKLIST */}
        <aside className="checklist-rail">
          {section === 'multimeter' ? (
            <div className="rail-header">
              <div className="rail-stage-tag">{currentDmmStage.code}</div>
              <h2>{currentDmmStage.title}</h2>
              <p>{currentDmmStage.description}</p>
            </div>
          ) : (
            <div className="rail-header scope-rail-hdr">
              <div className="rail-top-flex">
                <div className="rail-stage-tag">
                  {currentScopeStage.code} · {currentScopeStage.estTime}
                </div>
                <button
                  type="button"
                  className={`cheat-btn ${showCheatSheet ? 'open' : ''}`}
                  onClick={() => setShowCheatSheet((v) => !v)}
                >
                  <HelpCircle size={12} />
                  <span>Scope Basics</span>
                </button>
              </div>
              <h2>{currentScopeStage.title}</h2>

              {/* UNMISTAKABLE HARDWARE HOOKUP CHECKLIST */}
              <div className="hookup-box">
                <div className="hb-title">Hardware Plugged In Right Now:</div>
                <div className="hb-grid">
                  {currentScopeStage.hookup.map((item) => (
                    <div key={item.label} className={`hb-pill ${item.state}`}>
                      {item.state === 'off' ? <Unplug size={11} /> : <Plug size={11} />}
                      <span>
                        {item.state === 'on'
                          ? `ON: ${item.label}`
                          : item.state === 'opt'
                          ? `${item.label}`
                          : `UNPLUG: ${item.label}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {showCheatSheet && (
                <div className="cheatsheet-box">
                  <div className="cs-title">First Time on a Uni Lab Scope?</div>
                  {SCOPE_BEGINNER_CHEATSHEET.map((item) => (
                    <div key={item.step} className="cs-item">
                      <strong>{item.step}:</strong> {item.detail}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="step-list">
            {groupSteps.map((s, idx) => {
              const rec = progress[s.id];
              const isActive = currentStep?.id === s.id;
              const opt = s.options.find((o) => o.id === rec?.selectedOptionId);
              const prevSetupId = idx > 0 ? groupSteps[idx - 1].setupId : null;
              const showSetupDivider =
                section === 'oscilloscope' && s.setupId && s.setupId !== prevSetupId;
              const setupMeta = s.setupId ? SCOPE_SETUPS[s.setupId] : null;

              return (
                <React.Fragment key={s.id}>
                  {showSetupDivider && setupMeta && (
                    <div className="setup-divider">
                      <Sliders size={11} />
                      <span>
                        {setupMeta.code}: {setupMeta.shortSpec}
                      </span>
                    </div>
                  )}
                  <button
                    type="button"
                    className={`step-list-item ${isActive ? 'active' : ''} ${
                      rec?.status === 'done' ? 'is-done' : ''
                    } ${rec?.status === 'skipped' ? 'is-skipped' : ''}`}
                    onClick={() => setActiveStepId(s.id)}
                  >
                    <div className="sli-icon">{getStepStatusIcon(s)}</div>
                    <div className="sli-body">
                      <div className="sli-top">
                        <span className="sli-id">{s.id}</span>
                        <span className="sli-num">
                          Step {idx + 1}/{groupSteps.length}
                        </span>
                      </div>
                      <div className="sli-title">{s.title}</div>

                      {section === 'oscilloscope' && s.knobChange && (
                        <div className={`sli-knob-tag ${s.knobChange.type}`}>
                          {s.knobChange.type === 'none'
                            ? '✓ No Knob Change'
                            : s.knobChange.type === 'one-knob'
                            ? '↻ 1 Knob Tweak'
                            : `⚙ Dial Setup ${s.setupId} Once`}
                        </div>
                      )}

                      {rec?.status === 'done' && opt && (
                        <span className={`sli-verdict ${opt.verdict}`}>
                          {opt.verdict.toUpperCase()}
                        </span>
                      )}
                      {rec?.status === 'skipped' && (
                        <span className="sli-verdict skipped">SKIPPED</span>
                      )}
                    </div>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </aside>

        {/* CENTER: INTERACTIVE 3D BLENDER PCB MODEL */}
        <section className="viewport-col">
          <PCBViewer3D
            step={currentStep || MULTIMETER_STEPS[0]}
            focusedPinId={focusedPinId}
            inspectComponent={inspectComponent}
            onSelectComponent={setInspectComponent}
          />
        </section>

        {/* RIGHT: STEP-BY-STEP GUIDE, INSTRUMENT VISUAL, RESULT OPTIONS & DIAGNOSIS */}
        <section className="guide-col">
          {currentStep && (
            <>
              <div className="guide-scroll">
                {/* Step Title & Badges */}
                <div className="step-head">
                  <div className="step-badges">
                    <span className={`id-pill ${section}`}>{currentStep.id}</span>
                    <span
                      className={`power-pill ${
                        currentStep.powerState === 'OFF' ? 'off' : 'on'
                      }`}
                    >
                      <Power size={12} /> POWER {currentStep.powerState}
                    </span>
                    {section === 'oscilloscope' && currentStep.hardwareBadge ? (
                      <span className="hw-state-pill">
                        <Plug size={12} /> {currentStep.hardwareBadge}
                      </span>
                    ) : (
                      <span className="loc-pill">
                        <MapPin size={12} /> {currentStep.locationTag}
                      </span>
                    )}
                  </div>
                  <h2 className="step-title">{currentStep.title}</h2>
                </div>

                {/* OSCILLOSCOPE DIAL-ONCE / ZERO-KNOB-CHANGE BANNER */}
                {section === 'oscilloscope' && currentStep.knobChange && currentScopeSetup && (
                  <div className={`knob-banner ${currentStep.knobChange.type}`}>
                    <div className="kb-head">
                      <div className="kb-title">
                        {currentStep.knobChange.type === 'none' ? (
                          <Zap size={15} />
                        ) : (
                          <Sliders size={15} />
                        )}
                        <span>{currentStep.knobChange.text}</span>
                      </div>
                      <button
                        type="button"
                        className="kb-toggle"
                        onClick={() => setShowDialCard((v) => !v)}
                      >
                        <span>
                          {showDialCard ? 'Hide Knobs' : `Show Setup ${currentScopeSetup.id}`}
                        </span>
                        {showDialCard ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    </div>

                    {showDialCard && (
                      <div className="dial-checklist">
                        <div className="dc-caption">
                          {currentScopeSetup.code} — {currentScopeSetup.name}:
                        </div>
                        {currentScopeSetup.dialChecklist.map((row) => (
                          <div key={row.knob} className="dc-row">
                            <span className="dc-knob">{row.knob}</span>
                            <span className="dc-val">{row.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Critical Safety Banner */}
                {currentStep.safetyNote && (
                  <div className="safety-banner">
                    <ShieldAlert size={18} className="safety-icon" />
                    <div>
                      <strong>Bench Safety Warning:</strong> {currentStep.safetyNote}
                    </div>
                  </div>
                )}

                {/* Visual Instrument Preview */}
                {section === 'multimeter' ? (
                  <MultimeterVisual step={currentStep} selectedOption={selectedOption} />
                ) : (
                  <OscilloscopeVisual step={currentStep} selectedOption={selectedOption} />
                )}

                {/* Probe Placement Cards */}
                <div className="card-block">
                  <div className="block-title">
                    <Crosshair size={15} />
                    <span>Where to Place Probes (Click a probe to zoom 3D)</span>
                  </div>
                  <div className="probe-cards">
                    {currentStep.probes.map((p, idx) => {
                      const pinInfo = PIN_COORDS[p.pinId];
                      const col = ROLE_COLORS[p.role] || '#ef4444';
                      return (
                        <button
                          key={`${p.role}-${p.pinId}-${idx}`}
                          type="button"
                          className={`probe-target-btn ${
                            focusedPinId === p.pinId ? 'focused' : ''
                          }`}
                          style={{ borderLeftColor: col }}
                          onClick={() =>
                            setFocusedPinId((prev) => (prev === p.pinId ? null : p.pinId))
                          }
                        >
                          <div className="ptb-top">
                            <span className="ptb-role" style={{ color: col }}>
                              {p.label}
                            </span>
                            <span className="ptb-pin">{pinInfo?.label || p.pinId}</span>
                            {pinInfo?.side && (
                              <span className="ptb-side">{pinInfo.side.toUpperCase()}</span>
                            )}
                          </div>
                          <div className="ptb-note">{p.note}</div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="step-instruction">{currentStep.instruction}</p>
                  <div className="expected-box">
                    <Sparkles size={14} className="exp-icon" />
                    <div>
                      <strong>Expected Result:</strong> {currentStep.expectedSummary}
                    </div>
                  </div>
                </div>

                {/* Interactive Result Options */}
                <div className="card-block">
                  <div className="block-title">
                    <CheckCircle2 size={15} />
                    <span>Select Your Observed Result</span>
                  </div>
                  <div className="options-list">
                    {currentStep.options.map((opt) => {
                      const isSelected = stepRecord.selectedOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`option-card ${isSelected ? `selected ${opt.verdict}` : ''}`}
                          onClick={() => handleChooseOption(opt.id)}
                        >
                          <div className="opt-head">
                            <span className={`opt-radio ${isSelected ? 'checked' : ''}`}>
                              {isSelected && <Check size={11} />}
                            </span>
                            <span className="opt-label">{opt.label}</span>
                            <span className={`verdict-tag ${opt.verdict}`}>
                              {opt.verdict === 'good'
                                ? 'GOOD'
                                : opt.verdict === 'caution'
                                ? 'CAUTION'
                                : 'BAD'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Meaning + Smart Fault Diagnosis Panel */}
                  {selectedOption && (
                    <div className={`feedback-panel ${selectedOption.verdict}`}>
                      <div className="fb-header">
                        {selectedOption.verdict === 'good' && <CheckCircle2 size={18} />}
                        {selectedOption.verdict === 'caution' && <AlertTriangle size={18} />}
                        {selectedOption.verdict === 'bad' && <XCircle size={18} />}
                        <strong>
                          {selectedOption.verdict === 'good'
                            ? 'GOOD — PASSES SPECIFICATION'
                            : selectedOption.verdict === 'caution'
                            ? 'CAUTION — MARGINAL / CHECK RECOMMENDED'
                            : 'BAD — FAULT DETECTED (DO NOT IGNORE)'}
                        </strong>
                      </div>
                      <p className="fb-meaning">{selectedOption.meaning}</p>

                      {selectedOption.diagnosis && (
                        <div className="diagnosis-box">
                          <div className="diag-title">
                            <Wrench size={14} /> Smart Fault Diagnosis
                          </div>

                          {selectedOption.diagnosis.causes?.length > 0 && (
                            <div className="diag-section">
                              <span className="diag-sub">Likely Root Causes:</span>
                              <ul>
                                {selectedOption.diagnosis.causes.map((c, i) => (
                                  <li key={i}>{c}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {selectedOption.diagnosis.inspect?.length > 0 && (
                            <div className="diag-section">
                              <span className="diag-sub">
                                Inspect on 3D PCB (click to zoom &amp; pulse):
                              </span>
                              <div className="inspect-chips">
                                {selectedOption.diagnosis.inspect.map((comp) => (
                                  <button
                                    key={comp}
                                    type="button"
                                    className={`inspect-chip ${
                                      inspectComponent === comp ? 'active' : ''
                                    }`}
                                    onClick={() =>
                                      setInspectComponent((prev) => (prev === comp ? null : comp))
                                    }
                                  >
                                    <Crosshair size={12} /> {comp}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {selectedOption.diagnosis.fixes?.length > 0 && (
                            <div className="diag-section">
                              <span className="diag-sub">How to Fix:</span>
                              <ul>
                                {selectedOption.diagnosis.fixes.map((f, i) => (
                                  <li key={i}>{f}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Optional Bench Measurement Note */}
                <div className="card-block note-block">
                  <label htmlFor="bench-note">Measured Value / Bench Note (saved to Report)</label>
                  <input
                    id="bench-note"
                    type="text"
                    placeholder={
                      section === 'multimeter'
                        ? 'e.g. Measured 3.298 V, idle current 5.1 mA...'
                        : 'e.g. tr = 410 ns, Vpp = 3.2 mV, 0% overshoot...'
                    }
                    value={stepRecord.note || ''}
                    onChange={(e) => handleNoteChange(e.target.value)}
                  />
                </div>
              </div>

              {/* Sticky Action Footer */}
              <div className="step-footer sticky-footer">
                <button
                  type="button"
                  className="btn-nav"
                  disabled={globalIdx <= 0}
                  onClick={() => goToStepByGlobalOffset(-1)}
                >
                  <ChevronLeft size={16} /> Prev
                </button>

                <div className="footer-right">
                  <button
                    type="button"
                    className={`btn-tick ${stepRecord.status === 'done' ? 'ticked' : ''}`}
                    onClick={handleToggleDoneStatus}
                    title="Toggle Done checkbox without moving step"
                  >
                    <Check size={15} />
                    {stepRecord.status === 'done' ? 'Done ✓' : 'Tick Done'}
                  </button>

                  <button type="button" className="btn-skip" onClick={handleSkipAndNext}>
                    <SkipForward size={15} /> Skip
                  </button>

                  <button type="button" className="btn-done-next" onClick={handleMarkDoneAndNext}>
                    <span>
                      {globalIdx >= sectionSteps.length - 1 ? 'Finish Section ✓' : 'Done & Next'}
                    </span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {/* Sign-Off Report Modal */}
      {showReport && (
        <ReportModal
          progress={progress}
          onClose={() => setShowReport(false)}
          onImportProgress={(imported) => {
            setProgress(imported);
            alert('Test progress imported successfully!');
          }}
        />
      )}
    </div>
  );
}
