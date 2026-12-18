import { useState } from 'react';
import { CheckCircle2, KeyRound, ListChecks, Send, Tag, Webhook } from 'lucide-react';
import { WEBHOOK_INITIAL_FEED } from './landingData';

const VALIDATION_CHECKS = [
  'Verify SHA-256 API Key',
  'Validate Zod Payload Schema',
  'Resolve Service Graph Node',
  'Index Risk & Recency Metadata',
  'Attach to Active Incident Window',
];

export default function WebhooksSection() {
  const [feed, setFeed] = useState(WEBHOOK_INITIAL_FEED);
  const [webhookCount, setWebhookCount] = useState(3);
  const [newestId, setNewestId] = useState(null);

  function handleSimulateWebhook() {
    const id = `sim-${Date.now()}`;
    const nextItem = {
      id,
      service: 'payments-api',
      env: 'PROD',
      envClass: 'bg-accent-coral/15 text-accent-coral',
      tags: ['db-migration'],
      time: 'just now',
    };
    setFeed((prev) => [nextItem, ...prev].slice(0, 3));
    setNewestId(id);
    setWebhookCount((count) => count + 1);
  }

  return (
    <section id="webhooks" className="py-20 md:py-24 px-6">
      <div className="max-w-[1200px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h2 className="font-headline text-headline-xl-mobile md:text-headline-xl text-on-surface mb-4">
              Deployment ingestion,{' '}
              <span className="relative inline-block px-2 py-0.5 rounded-md bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30">
                verified.
              </span>
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant max-w-[620px] text-pretty">
              Capture every production, staging, and config rollout via SHA-256 authenticated webhooks. Strict Zod schema validation with zero-noise ingestion.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSimulateWebhook}
            className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container border border-accent-cyan/40 text-accent-cyan hover:bg-accent-cyan/10 font-mono text-mono-sm transition-colors duration-150 shrink-0"
          >
            <Send className="h-4 w-4" />
            <span>Simulate Webhook</span>
          </button>
        </div>

        <div className="relative flex flex-col lg:flex-row items-stretch lg:items-center justify-center gap-4 lg:gap-0 mb-14 lg:mb-16">
          <div className="w-full lg:w-[34%] bg-surface-recessed border border-white/[0.06] rounded-2xl p-6 obsidian-window lg:-mr-6 z-[1]">
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/[0.06]">
              <span className="font-mono text-mono-sm text-accent-cyan">POST /api/webhooks/deployments</span>
              <span className="px-2 py-0.5 rounded-full bg-accent-emerald/15 text-accent-emerald font-mono text-mono-sm shrink-0">
                201 Created
              </span>
            </div>
            <pre className="font-mono text-mono-sm text-on-surface-variant leading-relaxed overflow-x-auto">
              <code>
                <span className="text-on-surface">X-API-Key:</span>{' '}
                <span className="text-accent-amber">sha256_9f82a4e1c0...</span>
                {'\n'}
                <span className="text-on-surface">Content-Type:</span> application/json
                {'\n\n{\n  '}
                <span className="text-accent-cyan">&quot;service&quot;</span>: <span className="text-accent-lime">&quot;payments-api&quot;</span>,{'\n  '}
                <span className="text-accent-cyan">&quot;env&quot;</span>: <span className="text-accent-coral">&quot;production&quot;</span>,{'\n  '}
                <span className="text-accent-cyan">&quot;version&quot;</span>: <span className="text-on-surface">&quot;v2.4.1&quot;</span>,{'\n  '}
                <span className="text-accent-cyan">&quot;commit&quot;</span>: <span className="text-on-surface">&quot;a4f91c2&quot;</span>,{'\n  '}
                <span className="text-accent-cyan">&quot;riskTags&quot;</span>: [{'\n    '}
                <span className="text-accent-amber">&quot;db-migration&quot;</span>,{'\n    '}
                <span className="text-accent-violet">&quot;auth&quot;</span>
                {'\n  ]\n}'}
              </code>
            </pre>
          </div>

          <div className="w-full lg:w-[42%] bg-surface-container border border-white/[0.12] rounded-2xl p-6 pb-8 lg:py-8 lg:pb-10 mb-5 lg:mb-0 obsidian-window relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Webhook className="h-5 w-5 text-accent-cyan" />
                <span className="font-title text-title-md text-on-surface">Ingestion Feed</span>
              </div>
              <span className="font-mono text-mono-sm text-accent-emerald">{webhookCount} Verified</span>
            </div>

            <div className="space-y-3">
              {feed.map((item) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl bg-surface-recessed border flex items-center justify-between gap-3 ${
                    item.id === newestId ? 'border-accent-cyan/40' : 'border-white/[0.06]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-mono-md text-on-surface">{item.service}</span>
                      <span className={`px-2 py-0.5 rounded-full font-mono text-mono-sm ${item.envClass}`}>
                        {item.env}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-surface-elevated text-on-surface-variant font-mono text-mono-sm"
                        >
                          {tag}
                        </span>
                      ))}
                      <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        {item.time}
                      </span>
                    </div>
                  </div>
                  <span className="w-9 h-5 rounded-full bg-accent-emerald/20 border border-accent-emerald/40 flex items-center justify-end p-0.5 shrink-0">
                    <span className="w-3.5 h-3.5 rounded-full bg-accent-emerald" />
                  </span>
                </div>
              ))}
            </div>

            <div className="flex absolute -bottom-4 left-1/2 -translate-x-1/2 z-20 px-3.5 sm:px-4 py-1.5 rounded-full bg-surface border border-on-surface/80 shadow-2xl items-center gap-2 whitespace-nowrap">
              <CheckCircle2 className="h-4 w-4 text-accent-emerald shrink-0" />
              <span className="font-mono text-[11px] sm:text-mono-sm text-on-surface">
                SHA-256 Verified &amp; Zod Validated
              </span>
            </div>
          </div>

          <div className="w-full lg:w-[28%] bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window lg:-ml-4 z-[2]">
            <div className="mb-4">
              <span className="font-title text-title-md text-on-surface block">Validation Pipeline</span>
              <span className="font-body text-body-sm text-on-surface-variant">Deterministic checks</span>
            </div>
            <ul className="space-y-3">
              {VALIDATION_CHECKS.map((check) => (
                <li key={check} className="flex items-center gap-2.5 text-body-sm text-on-surface">
                  <CheckCircle2 className="h-4 w-4 text-accent-emerald shrink-0" />
                  <span>{check}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-white/[0.08]">
          <div className="flex items-start gap-3">
            <KeyRound className="h-5 w-5 text-accent-cyan shrink-0" />
            <div>
              <p className="font-title text-title-md text-on-surface mb-1">SHA-256 Hashed Keys</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Per-service secrets hashed at rest with constant-time verification and drop-in CI curl support.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ListChecks className="h-5 w-5 text-accent-lime shrink-0" />
            <div>
              <p className="font-title text-title-md text-on-surface mb-1">Strict Zod Contracts</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Consistent structured error shapes reject malformed payloads before they touch incident scoring.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Tag className="h-5 w-5 text-accent-coral shrink-0" />
            <div>
              <p className="font-title text-title-md text-on-surface mb-1">Env &amp; Risk Tagging</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                Tag prod, staging, and dev rollouts with db-migration, auth, and config risk multipliers.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
