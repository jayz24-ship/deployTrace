import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  Server,
} from 'lucide-react';
import { incidentsApi, servicesApi } from '../api/endpoints';
import { DemoBadge, ScorePill, StatusPill } from '../components/Badges';
import {
  formatApiError,
  formatDateTime,
  formatRelativeAgo,
  getServiceDisplayName,
  resolveRootCauseLabel,
} from '../components/formatters';
import OpenIncidentModal from '../components/OpenIncidentModal';

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const shouldAutoOpen = searchParams.get('open') === '1';
  const queryServiceId = searchParams.get('serviceId') || '';
  const [modalOpen, setModalOpen] = useState(shouldAutoOpen);

  useEffect(() => {
    if (shouldAutoOpen) {
      setModalOpen(true);
    }
  }, [shouldAutoOpen]);

  const fetchData = useCallback(async () => {
    setError('');
    try {
      const [incData, svcData] = await Promise.all([
        incidentsApi.list(),
        servicesApi.list(),
      ]);
      const sorted = [...(incData.incidents || [])].sort(
        (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
      );
      setIncidents(sorted);
      setServices(svcData.services || []);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  function handleCloseModal() {
    setModalOpen(false);
    if (searchParams.has('open') || searchParams.has('serviceId')) {
      setSearchParams({}, { replace: true });
    }
  }

  async function handleCreateIncident(payload) {
    const data = await incidentsApi.create(payload);
    setModalOpen(false);
    navigate(`/incidents/${data.incident._id}`);
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance mb-2">
            Incidents
          </h1>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            Open incidents against a failing service to inspect ranked deployment suspects and confirm root cause.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 self-start md:self-auto px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-all duration-150 hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-accent-cyan"
        >
          <Plus className="h-4 w-4" />
          Open Incident
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-accent-coral/40 bg-surface-container px-4 py-3.5 text-body-sm text-on-surface obsidian-window"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent-coral" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-surface-container border border-white/[0.08] rounded-2xl obsidian-window px-6 py-16 text-center font-body text-body-md text-on-surface-variant">
          Loading incidents...
        </div>
      ) : incidents.length === 0 ? (
        <div className="bg-surface-container border border-white/[0.08] rounded-2xl obsidian-window px-6 py-16 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-full bg-surface-recessed border border-white/[0.06] flex items-center justify-center">
            <Activity className="h-5 w-5 text-on-surface-variant" />
          </div>
          <h2 className="font-title text-title-md text-on-surface">No incidents recorded</h2>
          <p className="font-body text-body-sm text-on-surface-variant max-w-md text-pretty">
            Open an incident when a service degrades to rank recent deployments across its upstream dependency chain.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {incidents.map((incident) => {
            const topScore =
              incident.suspects && incident.suspects.length > 0
                ? incident.suspects[0].score
                : null;
            const rootCauseLabel = resolveRootCauseLabel(
              incident.rootCause,
              incident.suspects
            );

            return (
              <Link
                key={incident._id}
                to={`/incidents/${incident._id}`}
                className="group block rounded-2xl bg-surface-container border border-white/[0.08] hover:border-white/20 p-4 sm:p-5 transition-colors duration-150 obsidian-window"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={incident.status} />
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-recessed border border-white/[0.08] font-mono text-mono-sm text-accent-cyan">
                        <Server className="h-3.5 w-3.5" />
                        {getServiceDisplayName(incident.serviceId)}
                      </span>
                      {incident.isDemo && <DemoBadge />}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <h2 className="truncate font-title text-title-md text-on-surface group-hover:underline">
                        {incident.title}
                      </h2>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-on-surface-variant transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-body text-body-sm text-on-surface-variant tabular-nums">
                      <span>Started {formatRelativeAgo(incident.startedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateTime(incident.startedAt)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 lg:justify-end shrink-0">
                    <ScorePill score={topScore} />

                    {rootCauseLabel ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-accent-emerald/30 bg-surface-recessed font-mono text-mono-sm text-accent-emerald">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {rootCauseLabel}
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-3 py-1 rounded-full border border-white/10 bg-surface-elevated font-mono text-mono-sm text-on-surface-variant">
                        Root cause pending
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <OpenIncidentModal
        isOpen={modalOpen}
        services={services}
        initialServiceId={queryServiceId}
        onClose={handleCloseModal}
        onCreate={handleCreateIncident}
      />
    </div>
  );
}
