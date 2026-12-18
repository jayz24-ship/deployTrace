import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { formatApiError, toLocalDateTimeInputValue } from './formatters';

export default function OpenIncidentModal({
  isOpen,
  services,
  initialServiceId,
  onClose,
  onCreate,
}) {
  const [title, setTitle] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [startedAt, setStartedAt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTitle('');
    setStartedAt(toLocalDateTimeInputValue(new Date()));
    setError('');
    setSubmitting(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialServiceId && services.some((s) => s._id === initialServiceId)) {
      setServiceId(initialServiceId);
    } else if (services.length > 0) {
      setServiceId((prev) =>
        prev && services.some((s) => s._id === prev) ? prev : services[0]._id
      );
    } else {
      setServiceId('');
    }
  }, [isOpen, initialServiceId, services]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        serviceId,
      };
      if (startedAt) {
        const parsed = new Date(startedAt);
        if (Number.isNaN(parsed.getTime())) {
          setError('Please enter a valid incident start time.');
          setSubmitting(false);
          return;
        }
        payload.startedAt = parsed.toISOString();
      }
      await onCreate(payload);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-surface/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="open-incident-title"
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="w-full max-w-lg bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window my-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 id="open-incident-title" className="font-headline text-title-lg text-on-surface">
                Open Incident
              </h2>
              <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                DeployTrace will inspect upstream dependencies within 2 hops and rank deployments from the prior 6 hours.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-full bg-surface-recessed text-on-surface-variant hover:text-on-surface border border-white/10 transition-colors duration-150"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-accent-coral/35 bg-accent-coral/10 px-3.5 py-2.5 text-body-sm text-accent-coral"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            <div>
              <label htmlFor="incident-title" className="block font-label text-label-md text-on-surface mb-2">
                Incident Title <span className="text-accent-coral" aria-hidden="true">*</span>
              </label>
              <input
                id="incident-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Elevated 502 responses on api-gateway"
                className="dt-input"
              />
            </div>

            <div>
              <label htmlFor="incident-service" className="block font-label text-label-md text-on-surface mb-2">
                Failing Service <span className="text-accent-coral" aria-hidden="true">*</span>
              </label>
              <select
                id="incident-service"
                required
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
                disabled={services.length === 0}
                className="dt-input font-mono text-mono-md"
              >
                {services.length === 0 ? (
                  <option value="">No services registered</option>
                ) : (
                  services.map((svc) => (
                    <option key={svc._id} value={svc._id}>
                      {svc.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label htmlFor="incident-started-at" className="block font-label text-label-md text-on-surface">
                  Started At (Optional)
                </label>
                {startedAt && (
                  <button
                    type="button"
                    onClick={() => setStartedAt('')}
                    className="text-xs font-medium text-accent-cyan hover:opacity-80 underline cursor-pointer"
                  >
                    Use server time
                  </button>
                )}
              </div>
              <input
                id="incident-started-at"
                type="datetime-local"
                value={startedAt}
                onChange={(e) => setStartedAt(e.target.value)}
                className="dt-input font-mono text-mono-md tabular-nums"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 rounded-full bg-surface-recessed hover:bg-surface-elevated text-on-surface border border-white/10 font-label text-label-md transition-colors duration-150"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !serviceId}
                className="px-6 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Ranking suspects...' : 'Open Incident'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
