import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { INCIDENT_STATES, OTHER_INCIDENTS } from './landingData';

const SHIELDS = [
  'Pure-Function BFS',
  'Atomic State Machine',
  'SHA-256 Webhooks',
  'Zod Contract Validated',
  'JWT Auth Secured',
];

export default function StateMachineSection() {
  const [currentState, setCurrentState] = useState(0);
  const [blockedText, setBlockedText] = useState('MITIGATED → OPEN');

  const current = INCIDENT_STATES[currentState];
  const isTerminal = currentState === INCIDENT_STATES.length - 1;

  function handleAdvance() {
    if (!isTerminal) {
      setCurrentState((state) => state + 1);
    }
  }

  function handleReset() {
    setCurrentState(0);
    setBlockedText('MITIGATED → OPEN');
  }

  function handleStepClick(index) {
    if (index === currentState + 1) {
      setCurrentState(index);
    } else if (index < currentState) {
      setBlockedText(`${current.name} → ${INCIDENT_STATES[index].name} (Rejected)`);
    }
  }

  function getStepLabel(index) {
    if (index < currentState) return 'Done';
    if (index === currentState) return 'Active';
    if (index === currentState + 1) return 'Next →';
    return 'Locked';
  }

  return (
    <section id="state-machine" className="py-20 md:py-24 px-6">
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-headline text-headline-xl-mobile md:text-headline-xl text-on-surface mb-4">
            Atomic incident lifecycle management.
          </h2>
          <p className="font-body text-body-lg text-on-surface-variant text-pretty">
            Enforce strict forward-only transitions from first alert to verified resolution. Every state change preserves an immutable investigation snapshot.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mb-12">
          <div className="lg:col-span-3 bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window">
            <div className="flex items-center justify-between gap-2 mb-4">
              <span className="font-title text-title-md text-on-surface">INC-1042 State</span>
              <button
                type="button"
                onClick={handleAdvance}
                disabled={isTerminal}
                className="px-3 py-1 rounded-full bg-primary text-on-primary font-mono text-mono-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Advance →
              </button>
            </div>
            <div className="space-y-3">
              {INCIDENT_STATES.map((state, index) => {
                const isCurrent = index === currentState;
                return (
                  <button
                    key={state.name}
                    type="button"
                    onClick={() => handleStepClick(index)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl bg-surface-recessed border text-left transition-colors ${
                      isCurrent ? state.borderClass : 'border-white/[0.06] hover:border-white/20'
                    } ${index > currentState + 1 ? 'opacity-60' : ''}`}
                  >
                    <span className={`font-mono text-mono-sm ${state.textClass}`}>{state.name}</span>
                    <span
                      className={`font-mono text-mono-sm ${
                        isCurrent ? 'text-on-surface' : 'text-on-surface-variant'
                      }`}
                    >
                      {getStepLabel(index)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 bg-surface-container border border-white/[0.12] rounded-2xl p-6 obsidian-window">
            <div className="flex items-center justify-between gap-3 mb-5 pb-3 border-b border-white/[0.06]">
              <span className="font-title text-title-lg text-on-surface">Incidents</span>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-1.5 rounded-full bg-accent-cyan text-surface font-label text-label-sm font-semibold hover:opacity-90 transition-opacity"
              >
                + Report Incident
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-surface-recessed border border-accent-coral/30">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${current.dotClass}`} />
                    <span className={`font-mono text-mono-sm ${current.textClass}`}>{current.name}</span>
                  </div>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    Service: checkout-service
                  </span>
                </div>
                <p className="font-title text-title-md text-on-surface">INC-1042 · Checkout 502 Spike</p>
                <p className="font-mono text-mono-sm text-accent-cyan mt-1">
                  Top Suspect: payments-api v2.4.1 (Score 92)
                </p>
              </div>

              {OTHER_INCIDENTS.map((incident) => (
                <div
                  key={incident.title}
                  className="p-3.5 rounded-xl bg-surface-recessed border border-white/[0.06]"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${incident.dotClass}`} />
                      <span className={`font-mono text-mono-sm ${incident.statusClass}`}>
                        {incident.status}
                      </span>
                    </div>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      Service: {incident.service}
                    </span>
                  </div>
                  <p className="font-title text-title-md text-on-surface">{incident.title}</p>
                  <p className={`font-mono text-mono-sm mt-1 ${incident.suspectClass}`}>
                    {incident.suspect}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window">
            <span className="font-title text-title-md text-on-surface block mb-4">Atomic Guardrails</span>
            <div className="space-y-3 font-mono text-mono-sm">
              <div className="p-3 rounded-xl bg-surface-recessed border border-white/[0.06]">
                <span className="text-accent-emerald block mb-1">ALLOWED</span>
                <span className="text-on-surface">{current.next}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-recessed border border-white/[0.06]">
                <span className="text-accent-coral block mb-1">BLOCKED (409)</span>
                <span className="text-on-surface-variant">{blockedText}</span>
              </div>
              <div className="p-3 rounded-xl bg-surface-recessed border border-white/[0.06]">
                <span className="text-accent-cyan block mb-1">SNAPSHOT</span>
                <span className="text-on-surface-variant">Immutable SHA-256 hash</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          {SHIELDS.map((shield) => (
            <div
              key={shield}
              className="px-5 py-3 rounded-2xl bg-surface-container border border-accent-amber/30 flex items-center gap-2.5"
            >
              <ShieldCheck className="h-4 w-4 text-accent-amber" />
              <span className="font-mono text-mono-sm text-on-surface">{shield}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
