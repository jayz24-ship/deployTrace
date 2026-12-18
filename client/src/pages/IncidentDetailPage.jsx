import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { incidentsApi } from '../api/endpoints';
import {
  DemoBadge,
  EnvironmentBadge,
  ScorePill,
  StatusPill,
} from '../components/Badges';
import {
  formatApiError,
  formatDateTime,
  formatMinutesBefore,
  formatRelativeAgo,
  getServiceDisplayName,
  resolveRootCauseLabel,
} from '../components/formatters';

const NEXT_STATUS_ACTION = {
  OPEN: { nextStatus: 'INVESTIGATING', label: 'Start Investigating' },
  INVESTIGATING: { nextStatus: 'MITIGATED', label: 'Mark Mitigated' },
  MITIGATED: { nextStatus: 'RESOLVED', label: 'Resolve Incident' },
};

const NOT_CAUSED_BY_DEPLOY = 'Not caused by a deploy';

function timelineDotClass(action = '') {
  if (action.startsWith('Root cause confirmed')) return 'bg-accent-emerald';
  if (action.startsWith('Incident opened')) return 'bg-accent-cyan';
  if (action.endsWith('RESOLVED')) return 'bg-accent-lime';
  if (action.endsWith('INVESTIGATING')) return 'bg-accent-amber';
  return 'bg-accent-cyan';
}

export default function IncidentDetailPage() {
  const { id } = useParams();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [expandedRanks, setExpandedRanks] = useState(() => new Set([0]));
  const [advancing, setAdvancing] = useState(false);

  const [selectedCause, setSelectedCause] = useState('');
  const [savingCause, setSavingCause] = useState(false);
  const [causeFeedback, setCauseFeedback] = useState('');

  const syncSelectedCause = useCallback((inc) => {
    if (!inc) return;
    if (inc.rootCause) {
      setSelectedCause(inc.rootCause);
    } else if (inc.suspects && inc.suspects.length > 0) {
      const top = inc.suspects[0];
      setSelectedCause(top.deploymentId || top.serviceName);
    } else {
      setSelectedCause(NOT_CAUSED_BY_DEPLOY);
    }
  }, []);

  const fetchIncident = useCallback(async () => {
    setError('');
    try {
      const data = await incidentsApi.getById(id);
      setIncident(data.incident);
      syncSelectedCause(data.incident);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id, syncSelectedCause]);

  useEffect(() => {
    fetchIncident();
  }, [fetchIncident]);

  function mergeIncidentUpdate(updated) {
    setIncident((prev) => {
      if (!prev) return updated;
      const preservedServiceId =
        typeof updated.serviceId === 'string' &&
        prev.serviceId &&
        typeof prev.serviceId === 'object'
          ? prev.serviceId
          : updated.serviceId;
      return { ...updated, serviceId: preservedServiceId };
    });
  }

  async function handleAdvanceStatus() {
    if (!incident) return;
    const transition = NEXT_STATUS_ACTION[incident.status];
    if (!transition) return;

    setError('');
    setCauseFeedback('');
    setAdvancing(true);
    try {
      const data = await incidentsApi.updateStatus(incident._id, transition.nextStatus);
      mergeIncidentUpdate(data.incident);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setAdvancing(false);
    }
  }

  async function handleConfirmRootCause(e) {
    e.preventDefault();
    if (!incident || !selectedCause) return;

    setError('');
    setCauseFeedback('');
    setSavingCause(true);
    try {
      const data = await incidentsApi.confirmRootCause(incident._id, selectedCause);
      mergeIncidentUpdate(data.incident);
      setCauseFeedback('Root cause saved.');
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSavingCause(false);
    }
  }

  function toggleSuspectExpand(index) {
    setExpandedRanks((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  if (loading) {
    return (
      <div className="bg-surface-container border border-white/[0.08] rounded-2xl obsidian-window px-6 py-16 text-center font-body text-body-md text-on-surface-variant">
        Loading incident details...
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="flex flex-col gap-6">
        <Link
          to="/incidents"
          className="inline-flex items-center gap-2 self-start text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Incidents
        </Link>
        <div className="bg-surface-container border border-accent-coral/40 rounded-2xl obsidian-window px-6 py-10 text-center font-body text-body-md text-accent-coral">
          {error || 'Incident not found.'}
        </div>
      </div>
    );
  }

  const transition = NEXT_STATUS_ACTION[incident.status];
  const hasRootCause = Boolean(
    typeof incident.rootCause === 'string'
      ? incident.rootCause.trim()
      : incident.rootCause
  );
  const resolveBlocked =
    incident.status === 'MITIGATED' && !hasRootCause;
  const canConfirmRootCause =
    incident.status === 'INVESTIGATING' || incident.status === 'MITIGATED';
  const suspects = incident.suspects || [];
  const confirmedCauseLabel = resolveRootCauseLabel(incident.rootCause, suspects);
  const timeline = incident.timeline || [];
  const timelineForDisplay = [...timeline].reverse();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          to="/incidents"
          className="inline-flex items-center gap-2 text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors duration-150"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Incidents
        </Link>
      </div>

      <section
        aria-label="Incident summary"
        className="bg-surface-container border border-white/[0.08] rounded-2xl p-5 sm:p-6 obsidian-window"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusPill status={incident.status} />
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-recessed border border-white/[0.08] font-mono text-mono-sm text-accent-cyan">
                <Server className="h-3.5 w-3.5" />
                {getServiceDisplayName(incident.serviceId)}
              </span>
              {incident.isDemo && <DemoBadge />}
            </div>

            <h1 className="font-headline text-headline-lg-mobile md:text-headline-md text-on-surface text-balance">
              {incident.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                Opened {formatRelativeAgo(incident.startedAt)} · {formatDateTime(incident.startedAt)}
              </p>
              {confirmedCauseLabel && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-surface-recessed border border-accent-emerald/30 font-mono text-mono-sm text-accent-emerald">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Root cause: {confirmedCauseLabel}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            {transition ? (
              <button
                type="button"
                onClick={handleAdvanceStatus}
                disabled={advancing || resolveBlocked}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-all duration-150 hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {advancing ? 'Updating...' : transition.label}
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-surface-recessed border border-accent-emerald/30 font-label text-label-lg text-accent-emerald">
                <ShieldCheck className="h-4 w-4" />
                Incident Resolved
              </span>
            )}

            {resolveBlocked && (
              <p className="font-body text-body-sm text-accent-amber">
                Confirm a root cause before resolving
              </p>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-accent-coral/35 bg-accent-coral/10 px-4 py-2.5 text-body-sm text-accent-coral"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section aria-label="Ranked deployment suspects" className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-headline text-title-lg text-on-surface">Ranked Deployment Suspects</h2>
            <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
              {suspects.length} {suspects.length === 1 ? 'candidate' : 'candidates'} · 6h lookback
            </span>
          </div>

          {suspects.length === 0 ? (
            <div className="bg-surface-container border border-white/[0.08] rounded-2xl p-8 text-center space-y-2 obsidian-window">
              <p className="font-body text-body-md text-on-surface">
                No eligible deployments found within the 6-hour lookback window.
              </p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Check whether deployments were recorded for this service or its 1–2 hop dependencies prior to incident start.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {suspects.map((suspect, index) => {
                const isExpanded = expandedRanks.has(index);
                const factors = suspect.factors || [];
                const isConfirmed =
                  Boolean(incident.rootCause) &&
                  (incident.rootCause === suspect.deploymentId ||
                    incident.rootCause === suspect.serviceName);

                return (
                  <article
                    key={suspect.deploymentId || `${suspect.serviceId}-${index}`}
                    className={`bg-surface-container border ${
                      isConfirmed ? 'border-accent-emerald/40' : 'border-white/[0.08]'
                    } rounded-2xl p-5 sm:p-6 obsidian-window`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-col gap-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                            #{index + 1}
                          </span>
                          <h3 className="font-mono text-mono-md text-on-surface">
                            {suspect.serviceName} {suspect.version}
                          </h3>
                          <EnvironmentBadge environment={suspect.environment} />
                          {isConfirmed && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-recessed text-accent-emerald border border-accent-emerald/30 font-mono text-mono-sm">
                              <BadgeCheck className="h-3.5 w-3.5" />
                              Confirmed Cause
                            </span>
                          )}
                        </div>
                        <p className="font-body text-body-sm text-on-surface-variant tabular-nums">
                          Deployed {formatMinutesBefore(suspect.deployedAt, incident.startedAt)} ·{' '}
                          {formatDateTime(suspect.deployedAt)}
                        </p>
                      </div>

                      <ScorePill score={suspect.score} />
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => toggleSuspectExpand(index)}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1.5 font-label text-label-sm text-accent-cyan hover:opacity-80 transition-opacity duration-150"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>Score Breakdown</span>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-white/[0.06] flex flex-col gap-2">
                        {factors.map((factor, fIdx) => (
                          <div
                            key={`${factor.label}-${fIdx}`}
                            className="flex items-center justify-between gap-2 font-body text-body-sm"
                          >
                            <span className="text-on-surface-variant">{factor.label}</span>
                            <span className="font-mono text-mono-sm text-accent-cyan tabular-nums">
                              +{factor.points} pts
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between gap-2 pt-2 mt-1 border-t border-white/[0.06]">
                          <span className="font-label text-label-sm text-on-surface">Total Suspect Score</span>
                          <span className="font-mono text-mono-sm text-accent-lime tabular-nums">
                            {suspect.score} pts
                          </span>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <div className="lg:col-span-5 flex flex-col gap-6">
          <section
            aria-label="Root cause confirmation"
            className="bg-surface-container border border-white/[0.08] rounded-2xl p-5 sm:p-6 obsidian-window flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-title-lg text-on-surface">Root Cause Confirmation</h2>
              {!canConfirmRootCause && (
                <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-on-surface-variant">
                  <Lock className="h-3.5 w-3.5" />
                  {incident.status === 'OPEN' ? 'Locked' : 'Finalized'}
                </span>
              )}
            </div>

            {incident.status === 'OPEN' && (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-recessed border border-white/[0.06]">
                <Lock className="h-4 w-4 text-on-surface-variant shrink-0 mt-0.5" />
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                  Advance status to <span className="font-semibold text-on-surface">INVESTIGATING</span> before confirming a root cause.
                </p>
              </div>
            )}

            {incident.status === 'RESOLVED' && (
              <div className="p-3.5 rounded-xl bg-surface-recessed border border-accent-emerald/30 flex flex-col gap-1">
                <span className="font-label text-label-sm uppercase text-on-surface-variant">
                  Confirmed Root Cause
                </span>
                <span className="font-mono text-mono-md text-accent-emerald">
                  {confirmedCauseLabel || '—'}
                </span>
              </div>
            )}

            {canConfirmRootCause && (
              <form onSubmit={handleConfirmRootCause} className="flex flex-col gap-4">
                {confirmedCauseLabel && (
                  <p className="px-3 py-2 rounded-xl bg-surface-recessed border border-accent-emerald/30 font-mono text-mono-sm text-accent-emerald">
                    Current root cause: {confirmedCauseLabel}
                  </p>
                )}

                <fieldset className="flex flex-col gap-2">
                  <legend className="sr-only">Select root cause candidate</legend>

                  {suspects.map((suspect, idx) => {
                    const value = suspect.deploymentId || suspect.serviceName;
                    const selected = selectedCause === value;
                    return (
                      <label
                        key={value}
                        className={`flex items-start gap-3 p-3 rounded-xl bg-surface-recessed border cursor-pointer transition-colors duration-150 ${
                          selected ? 'border-primary/50' : 'border-white/[0.06] hover:border-white/20'
                        }`}
                      >
                        <input
                          type="radio"
                          name="rootCause"
                          value={value}
                          checked={selected}
                          onChange={(e) => setSelectedCause(e.target.value)}
                          className="mt-0.5 h-4 w-4 bg-surface-container border-white/20 accent-[#B4F74E]"
                        />
                        <span className="flex flex-wrap items-center justify-between gap-2 flex-1 min-w-0">
                          <span className="font-mono text-mono-sm text-on-surface">
                            #{idx + 1} {suspect.serviceName} {suspect.version}
                          </span>
                          <span className="font-mono text-mono-sm text-accent-lime tabular-nums">
                            {suspect.score} pts
                          </span>
                        </span>
                      </label>
                    );
                  })}

                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl bg-surface-recessed border cursor-pointer transition-colors duration-150 ${
                      selectedCause === NOT_CAUSED_BY_DEPLOY
                        ? 'border-primary/50'
                        : 'border-white/[0.06] hover:border-white/20'
                    }`}
                  >
                    <input
                      type="radio"
                      name="rootCause"
                      value={NOT_CAUSED_BY_DEPLOY}
                      checked={selectedCause === NOT_CAUSED_BY_DEPLOY}
                      onChange={(e) => setSelectedCause(e.target.value)}
                      className="mt-0.5 h-4 w-4 bg-surface-container border-white/20 accent-[#B4F74E]"
                    />
                    <span className="font-body text-body-sm text-on-surface">{NOT_CAUSED_BY_DEPLOY}</span>
                  </label>
                </fieldset>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={savingCause || !selectedCause}
                    className="px-6 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-150 disabled:opacity-50"
                  >
                    {savingCause ? 'Saving root cause...' : 'Confirm Root Cause'}
                  </button>
                  {causeFeedback && (
                    <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-accent-emerald">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {causeFeedback}
                    </span>
                  )}
                </div>
              </form>
            )}
          </section>

          <section
            aria-label="Incident timeline"
            className="bg-surface-container border border-white/[0.08] rounded-2xl p-5 sm:p-6 obsidian-window flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-title-lg text-on-surface">Incident Timeline</h2>
              <Clock className="h-4 w-4 text-on-surface-variant" />
            </div>

            {timelineForDisplay.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-variant">
                No timeline entries recorded yet.
              </p>
            ) : (
              <ol className="flex flex-col gap-4">
                {timelineForDisplay.map((entry, idx) => (
                  <li key={`${entry.timestamp}-${idx}`} className="flex items-center gap-3">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${timelineDotClass(entry.action)}`}
                      aria-hidden="true"
                    />
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <p className="font-body text-body-sm text-on-surface text-pretty">{entry.action}</p>
                      <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        {entry.user} · {formatDateTime(entry.timestamp)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
