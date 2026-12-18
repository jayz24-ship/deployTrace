import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { formatApiError } from './formatters';

export default function ServiceFormModal({
  isOpen,
  initialService,
  allServices,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(initialService);
  const [name, setName] = useState('');
  const [dependsOn, setDependsOn] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName(initialService?.name || '');
    setDependsOn((initialService?.dependsOn || []).map((id) => String(id)));
    setError('');
    setSubmitting(false);
  }, [isOpen, initialService]);

  if (!isOpen) return null;

  const candidateDependencies = (allServices || []).filter(
    (svc) => !initialService || svc._id !== initialService._id
  );

  function toggleDependency(id) {
    setDependsOn((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Service name is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onSave({ name: name.trim(), dependsOn });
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
      aria-labelledby="service-modal-title"
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="w-full max-w-lg bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window my-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 id="service-modal-title" className="font-headline text-title-lg text-on-surface">
              {isEditing ? `Edit ${initialService.name}` : 'Register Service'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-recessed text-on-surface-variant hover:text-on-surface border border-white/10 transition-colors duration-150"
              aria-label="Close service form"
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
              <label htmlFor="service-name" className="block font-label text-label-md text-on-surface mb-2">
                Service Name <span className="text-accent-coral" aria-hidden="true">*</span>
              </label>
              <input
                id="service-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. api-gateway"
                className="dt-input font-mono text-mono-md"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-label text-label-md text-on-surface">Depends On</span>
                <span className="font-mono text-mono-sm text-accent-cyan tabular-nums">
                  {dependsOn.length} selected
                </span>
              </div>

              {candidateDependencies.length === 0 ? (
                <div className="rounded-xl bg-surface-recessed border border-white/[0.06] px-3.5 py-3 text-body-sm text-on-surface-variant">
                  No other services registered yet. You can add dependencies later.
                </div>
              ) : (
                <div className="max-h-48 overflow-y-auto rounded-xl bg-surface-recessed border border-white/[0.06] divide-y divide-white/[0.06]">
                  {candidateDependencies.map((svc) => {
                    const checked = dependsOn.includes(svc._id);
                    return (
                      <label
                        key={svc._id}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-surface-elevated/60"
                      >
                        <span className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDependency(svc._id)}
                            className="h-4 w-4 rounded border-white/20 bg-surface-container accent-[#B4F74E]"
                          />
                          <span className="font-mono text-mono-sm text-on-surface">{svc.name}</span>
                        </span>
                        {svc.isDemo && (
                          <span className="font-label text-label-sm text-on-surface-variant">Demo</span>
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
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
                disabled={submitting}
                className="px-6 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-150 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Service'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
