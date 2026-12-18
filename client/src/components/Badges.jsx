const STATUS_STYLES = {
  OPEN: {
    pill: 'bg-surface-elevated text-accent-coral border-accent-coral/30',
    dot: 'bg-accent-coral',
    label: 'OPEN',
  },
  INVESTIGATING: {
    pill: 'bg-surface-elevated text-accent-amber border-accent-amber/30',
    dot: 'bg-accent-amber',
    label: 'INVESTIGATING',
  },
  MITIGATED: {
    pill: 'bg-surface-elevated text-accent-cyan border-accent-cyan/30',
    dot: 'bg-accent-cyan',
    label: 'MITIGATED',
  },
  RESOLVED: {
    pill: 'bg-surface-elevated text-accent-emerald border-accent-emerald/30',
    dot: 'bg-accent-emerald',
    label: 'RESOLVED',
  },
};

export function StatusPill({ status }) {
  const style = STATUS_STYLES[status] || {
    pill: 'bg-surface-elevated text-on-surface-variant border-white/10',
    dot: 'bg-on-surface-variant',
    label: status || 'UNKNOWN',
  };

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-mono text-mono-sm ${style.pill}`}
    >
      <span className={`w-2 h-2 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}

export function ScorePill({ score }) {
  if (score === null || score === undefined) {
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full border border-white/10 bg-surface-elevated text-on-surface-variant font-mono text-mono-sm">
        No suspects
      </span>
    );
  }

  let tone = 'bg-surface-elevated text-on-surface border-white/10';
  if (score >= 70) {
    tone = 'bg-surface-elevated text-accent-lime border-accent-lime/30';
  } else if (score >= 45) {
    tone = 'bg-surface-elevated text-accent-cyan border-accent-cyan/30';
  }

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full border font-mono text-mono-sm tabular-nums ${tone}`}>
      {score} pts
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-elevated text-accent-cyan border border-accent-cyan/30 font-mono text-mono-sm">
      Demo
    </span>
  );
}

export function EnvironmentBadge({ environment }) {
  const tone =
    environment === 'production'
      ? 'bg-surface-recessed text-accent-coral border-white/[0.06]'
      : 'bg-surface-recessed text-accent-amber border-white/[0.06]';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full border font-mono text-mono-sm ${tone}`}>
      {environment}
    </span>
  );
}
