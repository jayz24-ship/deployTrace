import { useState } from 'react';
import { BarChart3, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import {
  AUDIT_INITIAL,
  LANDING_SUSPECTS,
  SEGMENT_COLORS,
  getAuditTime,
} from './landingData';

export default function AuditSection() {
  const [selectedSuspect, setSelectedSuspect] = useState(LANDING_SUSPECTS[0].label);
  const [confirmedLabel, setConfirmedLabel] = useState(null);
  const [auditEntries, setAuditEntries] = useState(AUDIT_INITIAL);

  function handleConfirm() {
    if (confirmedLabel) return;
    setConfirmedLabel(selectedSuspect);
    setAuditEntries((prev) => [
      ...prev,
      {
        time: getAuditTime(),
        text: `Root Cause Confirmed: ${selectedSuspect}`,
        dotClass: 'bg-primary',
      },
    ]);
  }

  const confirmLabel = confirmedLabel
    ? 'Confirmed ✓'
    : `Confirm ${selectedSuspect.split(' ')[0]} Root Cause`;

  return (
    <section id="timeline" className="py-20 md:py-24 px-6">
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <h2 className="font-headline text-headline-xl-mobile md:text-headline-xl text-on-surface mb-4">
            Transparent suspect scoring &amp; audit timelines.
          </h2>
          <p className="font-body text-body-lg text-on-surface-variant mb-8 text-pretty">
            Inspect exact point breakdowns for every ranked deployment alongside a chronological audit trail of state transitions and remediation notes.
          </p>
          <div className="space-y-4 pt-6 border-t border-white/[0.08]">
            <div className="flex items-start gap-2.5">
              <BarChart3 className="h-4 w-4 text-accent-cyan shrink-0 mt-0.5" />
              <p className="font-body text-body-sm text-on-surface-variant">
                <strong className="text-on-surface font-medium">Factor-by-factor math:</strong> Click any suspect to inspect its score breakdown.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-accent-lime shrink-0 mt-0.5" />
              <p className="font-body text-body-sm text-on-surface-variant">
                <strong className="text-on-surface font-medium">Snapshot integrity:</strong> Post-incident audits match the exact graph seen during triage.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <Zap className="h-4 w-4 text-accent-amber shrink-0 mt-0.5" />
              <p className="font-body text-body-sm text-on-surface-variant">
                <strong className="text-on-surface font-medium">One-command seeding:</strong> Populate services, webhooks, and INC-1042 out of the box.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-white/[0.06]">
              <span className="font-title text-title-md text-on-surface">Ranked Suspects — INC-1042</span>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={Boolean(confirmedLabel)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-mono text-mono-sm font-semibold hover:opacity-90 transition-opacity disabled:cursor-default"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{confirmLabel}</span>
              </button>
            </div>

            <div className="space-y-3">
              {LANDING_SUSPECTS.map((suspect) => {
                const selected = selectedSuspect === suspect.label;
                const isConfirmedRow = confirmedLabel === suspect.label;
                return (
                  <button
                    key={suspect.label}
                    type="button"
                    onClick={() => {
                      if (!confirmedLabel) setSelectedSuspect(suspect.label);
                    }}
                    className={`w-full text-left p-4 rounded-xl bg-surface-recessed border transition-colors duration-150 ${
                      selected || isConfirmedRow
                        ? 'border-accent-cyan/40'
                        : 'border-white/[0.06] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-mono-md text-on-surface font-semibold">
                        {suspect.label}
                      </span>
                      <span className={`font-mono text-mono-md font-semibold tabular-nums ${suspect.scoreClass}`}>
                        {suspect.score} pts
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden flex mb-2.5" aria-hidden="true">
                      {suspect.segments.map((width, index) => (
                        <div
                          key={`${suspect.label}-${index}`}
                          className={`h-full ${SEGMENT_COLORS[index]}`}
                          style={{ width: `${width}%` }}
                        />
                      ))}
                    </div>
                    <p className="font-mono text-mono-sm text-on-surface-variant">{suspect.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window">
            <div className="flex items-center justify-between gap-3 mb-5 pb-3 border-b border-white/[0.06]">
              <span className="font-title text-title-md text-on-surface">Chronological Audit Timeline</span>
              <span className="font-mono text-mono-sm text-on-surface-variant">Immutable Log</span>
            </div>

            <ol className="space-y-4 border-l border-white/[0.12] pl-5 ml-2">
              {auditEntries.map((entry, index) => (
                <li key={`${entry.time}-${index}`} className="relative">
                  <span
                    className={`absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full ${entry.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums block">
                    {entry.time}
                  </span>
                  <span className="font-body text-body-md text-on-surface">{entry.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
