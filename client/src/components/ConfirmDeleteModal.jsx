import { Trash2, X } from 'lucide-react';

export default function ConfirmDeleteModal({ service, deleting, onCancel, onConfirm }) {
  if (!service) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-surface/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="w-full max-w-md bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window my-8">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-surface-recessed border border-accent-coral/30 flex items-center justify-center shrink-0">
              <Trash2 className="h-4 w-4 text-accent-coral" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 id="delete-modal-title" className="font-headline text-title-lg text-on-surface mb-1">
                Delete {service.name}?
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                This removes the service and cleans up references from other services&apos; dependency lists. Services referenced by non-resolved incidents cannot be deleted.
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full p-1.5 text-on-surface-variant hover:text-on-surface hover:bg-surface-elevated transition-colors"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onCancel}
              disabled={deleting}
              className="px-6 py-2 rounded-full bg-surface-recessed hover:bg-surface-elevated text-on-surface border border-white/10 font-label text-label-md transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={deleting}
              className="px-6 py-2 rounded-full bg-accent-coral text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {deleting ? 'Deleting...' : 'Delete Service'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
