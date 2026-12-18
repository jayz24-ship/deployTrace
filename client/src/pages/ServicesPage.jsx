import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  Loader2,
  Pencil,
  Plus,
  Server,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { demoApi, servicesApi } from '../api/endpoints';
import { DemoBadge } from '../components/Badges';
import { formatApiError } from '../components/formatters';
import ServiceFormModal from '../components/ServiceFormModal';
import ApiKeyRevealModal from '../components/ApiKeyRevealModal';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';

export default function ServicesPage() {
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoSummary, setDemoSummary] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [revealedKeyPayload, setRevealedKeyPayload] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const serviceById = useMemo(() => {
    const map = new Map();
    for (const svc of services) {
      map.set(svc._id, svc);
    }
    return map;
  }, [services]);

  const fetchServices = useCallback(async () => {
    setError('');
    try {
      const data = await servicesApi.list();
      setServices(data.services || []);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  async function handleLoadDemo() {
    setError('');
    setDemoLoading(true);
    try {
      const summary = await demoApi.load();
      setDemoSummary(summary);
      await fetchServices();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setDemoLoading(false);
    }
  }

  async function handleSaveService(payload) {
    if (editingService) {
      const data = await servicesApi.update(editingService._id, payload);
      setServices((prev) =>
        prev.map((item) => (item._id === editingService._id ? data.service : item))
      );
      setFormOpen(false);
      setEditingService(null);
      return;
    }

    const data = await servicesApi.create(payload);
    setServices((prev) => [data.service, ...prev]);
    setFormOpen(false);
    setEditingService(null);
    setRevealedKeyPayload({ service: data.service, apiKey: data.apiKey });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    const targetId = deleteTarget._id;
    try {
      await servicesApi.remove(targetId);
      setServices((prev) =>
        prev
          .filter((svc) => svc._id !== targetId)
          .map((svc) => ({
            ...svc,
            dependsOn: (svc.dependsOn || []).filter((depId) => depId !== targetId),
          }))
      );
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      if (err.code === 'ACTIVE_INCIDENT_EXISTS') {
        setError(
          `Cannot delete "${deleteTarget.name}": an active (non-resolved) incident still references this service. Resolve the incident first.`
        );
      } else {
        setError(formatApiError(err));
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance mb-2">
            Services &amp; Dependencies
          </h1>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            Register services, map upstream dependencies, and generate webhook API keys for CI deployments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLoadDemo}
            disabled={demoLoading}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-surface-container text-on-surface border border-white/10 font-label text-label-lg hover:bg-surface-elevated transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {demoLoading ? (
              <Loader2 className="h-4 w-4 text-accent-cyan animate-spin" />
            ) : (
              <Database className="h-4 w-4 text-accent-cyan" />
            )}
            {demoLoading ? 'Loading Demo...' : 'Load Demo Scenario'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingService(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-all duration-150 hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-accent-cyan"
          >
            <Plus className="h-4 w-4" />
            New Service
          </button>
        </div>
      </section>

      {(demoSummary || error) && (
        <div className="flex flex-col gap-2">
          {demoSummary && (
            <div
              role="status"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3.5 rounded-2xl bg-surface-container border border-accent-emerald/30 obsidian-window"
            >
              <div className="flex items-start sm:items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-accent-emerald shrink-0" />
                <p className="font-body text-body-sm text-on-surface text-pretty">
                  <span className="font-semibold">Demo scenario loaded:</span>{' '}
                  <span className="tabular-nums">
                    {demoSummary.servicesCount} services, {demoSummary.deploymentsCount} deployments
                  </span>{' '}
                  seeded across the{' '}
                  <span className="font-mono text-mono-sm text-accent-cyan">web-app → postgres-cluster</span>{' '}
                  chain.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/incidents?open=1&serviceId=${demoSummary.targetServiceId}`)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-elevated hover:bg-surface-recessed text-accent-lime border border-accent-lime/30 font-label text-label-sm transition-colors duration-150"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Open Incident on api-gateway
                </button>
                <button
                  type="button"
                  onClick={() => setDemoSummary(null)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-elevated transition-colors duration-150"
                  aria-label="Dismiss demo banner"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start sm:items-center justify-between gap-4 px-4 py-3.5 rounded-2xl bg-surface-container border border-accent-coral/40 obsidian-window"
            >
              <div className="flex items-start sm:items-center gap-3">
                <AlertCircle className="h-5 w-5 text-accent-coral shrink-0" />
                <p className="font-body text-body-sm text-on-surface text-pretty">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => setError('')}
                className="inline-flex items-center justify-center w-8 h-8 shrink-0 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-elevated transition-colors duration-150"
                aria-label="Dismiss error banner"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      <section
        aria-label="Registered services"
        className="bg-surface-container border border-white/[0.08] rounded-2xl obsidian-window overflow-hidden"
      >
        <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-3 bg-surface-recessed border-b border-white/[0.06] items-center">
          <div className="col-span-4">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">Service</span>
          </div>
          <div className="col-span-5">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">
              Depends On (Upstream)
            </span>
          </div>
          <div className="col-span-3 text-right">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">Actions</span>
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-16 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="h-6 w-6 text-accent-cyan animate-spin" />
            <p className="font-body text-body-md text-on-surface-variant">Loading services...</p>
          </div>
        ) : services.length === 0 ? (
          <div className="px-6 py-16 flex flex-col items-center justify-center gap-3 text-center">
            <div className="w-12 h-12 rounded-full bg-surface-recessed border border-white/[0.06] flex items-center justify-center">
              <Server className="h-5 w-5 text-on-surface-variant" />
            </div>
            <p className="font-title text-title-md text-on-surface">No services registered yet</p>
            <p className="font-body text-body-sm text-on-surface-variant max-w-md text-pretty">
              Create your first service to receive a webhook API key, or click Load Demo Scenario to populate a realistic 5-service dependency graph.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {services.map((service) => {
              const deps = service.dependsOn || [];
              return (
                <article
                  key={service._id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 px-4 sm:px-6 py-4 items-start md:items-center hover:bg-surface-elevated/50 transition-colors duration-150"
                >
                  <div className="md:col-span-4 flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-mono-md text-on-surface">{service.name}</span>
                    {service.isDemo && <DemoBadge />}
                  </div>

                  <div className="md:col-span-5 flex flex-wrap items-center gap-2">
                    {deps.length === 0 ? (
                      <span className="font-body text-body-sm text-on-surface-variant">
                        Leaf service (no dependencies)
                      </span>
                    ) : (
                      deps.map((depId) => {
                        const resolved = serviceById.get(String(depId));
                        return (
                          <span
                            key={depId}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-recessed border border-white/[0.06] font-mono text-mono-sm text-on-surface"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-accent-lime" aria-hidden="true" />
                            {resolved ? resolved.name : String(depId)}
                          </span>
                        );
                      })
                    )}
                  </div>

                  <div className="md:col-span-3 flex items-center md:justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingService(service);
                        setFormOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-recessed hover:bg-surface-elevated text-on-surface border border-white/10 font-label text-label-sm transition-colors duration-150"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(service)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-recessed hover:bg-surface-elevated text-accent-coral border border-white/10 font-label text-label-sm transition-colors duration-150"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ServiceFormModal
        isOpen={formOpen}
        initialService={editingService}
        allServices={services}
        onClose={() => {
          setFormOpen(false);
          setEditingService(null);
        }}
        onSave={handleSaveService}
      />

      <ApiKeyRevealModal
        payload={revealedKeyPayload}
        onClose={() => setRevealedKeyPayload(null)}
      />

      <ConfirmDeleteModal
        service={deleteTarget}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
