import { useState } from 'react';
import { Check, Copy, KeyRound, ShieldAlert, X } from 'lucide-react';

export default function ApiKeyRevealModal({ payload, onClose }) {
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  if (!payload) return null;

  const { service, apiKey } = payload;
  const baseUrl =
    (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '') || window.location.origin;

  const curlSnippet = [
    `curl -X POST "${baseUrl}/api/webhooks/deployments" \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "x-api-key: ${apiKey}" \\`,
    `  -d '{"version":"v1.0.0","environment":"production","tags":["config-change"],"linesChanged":42}'`,
  ].join('\n');

  async function copyText(text, setFlag) {
    try {
      await navigator.clipboard.writeText(text);
      setFlag(true);
      setTimeout(() => setFlag(false), 1800);
    } catch {
      // Clipboard access can be blocked by the browser.
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-surface/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apikey-modal-title"
    >
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="w-full max-w-xl bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window my-8">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-primary shrink-0" />
              <div>
                <h2 id="apikey-modal-title" className="font-headline text-title-lg text-on-surface">
                  Webhook Key for {service?.name}
                </h2>
                <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                  One-time credential generated for deployment webhook ingestion.
                </p>
              </div>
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

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-recessed border border-accent-amber/30 mb-5">
            <ShieldAlert className="h-4 w-4 text-accent-amber shrink-0 mt-0.5" />
            <p className="font-body text-body-sm text-on-surface text-pretty">
              Store this API key now. DeployTrace only stores its SHA-256 hash and will not show the raw key again.
            </p>
          </div>

          <div className="mb-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">Raw API Key</span>
              <button
                type="button"
                onClick={() => copyText(apiKey, setCopiedKey)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-elevated hover:bg-surface-recessed text-on-surface border border-white/10 font-label text-label-sm transition-colors duration-150"
              >
                {copiedKey ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-accent-cyan" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-accent-cyan" />
                    Copy Key
                  </>
                )}
              </button>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-surface-recessed border border-white/[0.06] overflow-x-auto">
              <code className="font-mono text-mono-md text-accent-lime break-all select-all">{apiKey}</code>
            </div>
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">
                Sample Webhook Request
              </span>
              <button
                type="button"
                onClick={() => copyText(curlSnippet, setCopiedCurl)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-elevated hover:bg-surface-recessed text-on-surface border border-white/10 font-label text-label-sm transition-colors duration-150 shrink-0"
              >
                {copiedCurl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-accent-cyan" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-accent-cyan" />
                    Copy curl
                  </>
                )}
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-surface-recessed border border-white/[0.06] font-mono text-mono-sm text-on-surface-variant overflow-x-auto leading-relaxed">
              {curlSnippet}
            </pre>
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-150"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
