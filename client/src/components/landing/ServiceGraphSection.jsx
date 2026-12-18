import { useState } from 'react';
import { GRAPH_SERVICES, HOP_FILTERS } from './landingData';

const CAPABILITY_CHIPS = [
  'Full service & dependency CRUD',
  'Directed upstream & downstream edges',
  'Bounded BFS traversal (max depth 2)',
  'MongoDB-persisted topology',
  'JWT-protected operations',
];

export default function ServiceGraphSection() {
  const [hopFilter, setHopFilter] = useState('all');
  const [selectedName, setSelectedName] = useState('checkout-service');

  const selectedService =
    GRAPH_SERVICES.find((service) => service.name === selectedName) || GRAPH_SERVICES[1];

  const visibleServices = GRAPH_SERVICES.filter(
    (service) => hopFilter === 'all' || service.hop === hopFilter
  );

  return (
    <section id="service-graph" className="py-20 md:py-24 px-6">
      <div className="max-w-[1200px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
          <div className="lg:col-span-8">
            <h2 className="font-headline text-headline-xl-mobile md:text-headline-xl text-on-surface mb-4">
              Map dependencies &amp; blast radius.
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant max-w-[620px] text-pretty">
              Maintain a live directed service graph with full CRUD control. Automatically traverse upstream dependencies up to 2 hops when an outage strikes.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-2">
            <span className="px-3 py-1.5 rounded-full bg-surface-container border border-white/[0.08] font-mono text-mono-sm text-accent-lime">
              Max Depth: 2 Hops
            </span>
            <span className="px-3 py-1.5 rounded-full bg-surface-container border border-white/[0.08] font-mono text-mono-sm text-on-surface-variant">
              9 Nodes Active
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-10">
          <div className="lg:col-span-3 bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window">
            <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-white/[0.06]">
              <span className="font-title text-title-md text-on-surface">Service Inspector</span>
              <span className="font-mono text-mono-sm text-accent-lime truncate">{selectedService.name}</span>
            </div>
            <div className="space-y-4">
              <div>
                <span className="block font-label text-label-sm text-on-surface-variant mb-1.5">Team Owner</span>
                <div className="px-3 py-2 rounded-md bg-surface-recessed border border-white/[0.06] font-mono text-mono-sm text-on-surface">
                  {selectedService.team}
                </div>
              </div>
              <div>
                <span className="block font-label text-label-sm text-on-surface-variant mb-1.5">Environment</span>
                <div
                  className={`px-3 py-2 rounded-md bg-surface-recessed border border-white/[0.06] font-mono text-mono-sm ${
                    selectedService.env === 'production' ? 'text-accent-coral' : 'text-accent-amber'
                  }`}
                >
                  {selectedService.env}
                </div>
              </div>
              <div>
                <span className="block font-label text-label-sm text-on-surface-variant mb-1.5">
                  Upstream Dependencies
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedService.deps.length === 0 ? (
                    <span className="px-2.5 py-1 rounded-full bg-surface-recessed text-on-surface-variant border border-white/[0.06] font-mono text-mono-sm">
                      none
                    </span>
                  ) : (
                    selectedService.deps.map((dep) => (
                      <span
                        key={dep}
                        className="px-2.5 py-1 rounded-full bg-accent-cyan/15 text-accent-cyan border border-accent-cyan/30 font-mono text-mono-sm"
                      >
                        {dep}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window">
            <div
              role="tablist"
              aria-label="Service hop filters"
              className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-surface-recessed border border-white/[0.06] mb-5"
            >
              {HOP_FILTERS.map((filter) => {
                const active = hopFilter === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setHopFilter(filter.value)}
                    className={`px-3 py-1.5 rounded-md font-label text-label-sm transition-colors duration-150 ${
                      active
                        ? 'bg-surface-elevated text-on-surface'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {visibleServices.map((service) => (
                <button
                  key={service.name}
                  type="button"
                  onClick={() => setSelectedName(service.name)}
                  className={`text-left p-3 rounded-xl bg-surface-recessed border transition-colors duration-150 ${service.borderClass}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${service.dotClass}`} />
                    <span className={`font-mono text-mono-sm ${service.hopClass}`}>{service.hopLabel}</span>
                  </div>
                  <p className="font-mono text-mono-sm text-on-surface truncate">{service.name}</p>
                  <p className="font-mono text-mono-sm text-on-surface-variant mt-1">{service.ago}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 bg-surface-container border border-white/[0.08] rounded-2xl p-6 obsidian-window">
            <div className="mb-4 pb-3 border-b border-white/[0.06]">
              <span className="font-title text-title-md text-on-surface block">Dependency Map</span>
              <span className="font-body text-body-sm text-on-surface-variant">BFS Traversal Depth 2</span>
            </div>
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-surface-recessed border border-accent-lime/30">
                <span className="inline-block px-2 py-0.5 rounded-full bg-accent-lime/15 text-accent-lime font-mono text-mono-sm mb-1">
                  Hop 0
                </span>
                <p className="font-mono text-mono-sm text-on-surface">→ checkout-service</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-recessed border border-accent-cyan/30">
                <span className="inline-block px-2 py-0.5 rounded-full bg-accent-cyan/15 text-accent-cyan font-mono text-mono-sm mb-1">
                  Hop 1
                </span>
                <p className="font-mono text-mono-sm text-on-surface">→ payments-api</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-recessed border border-accent-violet/30">
                <span className="inline-block px-2 py-0.5 rounded-full bg-accent-violet/15 text-accent-violet font-mono text-mono-sm mb-1">
                  Hop 2
                </span>
                <p className="font-mono text-mono-sm text-on-surface">→ auth-service</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          {CAPABILITY_CHIPS.map((chip) => (
            <span
              key={chip}
              className="px-4 py-2 rounded-full bg-surface-container border border-white/[0.08] font-body text-body-sm text-on-surface-variant"
            >
              {chip}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
