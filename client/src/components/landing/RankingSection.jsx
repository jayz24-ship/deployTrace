import { useState } from 'react';
import { BFS_FACTORS } from './landingData';

const GLYPHS = [
  'BFS(depth<=2)',
  'score(deploy)',
  'recency_decay',
  'hop=0',
  'riskTags[]',
  'env:prod',
  'pure_fn',
  'POST /incidents',
  'window=6h',
  'hop=1',
  'sha256_verify',
  'zod.parse()',
];

export default function RankingSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeFactor = BFS_FACTORS[activeIndex];

  const otherFactors = BFS_FACTORS.map((factor, idx) => ({ factor, idx })).filter(
    ({ idx }) => idx !== activeIndex
  );

  return (
    <section
      id="suspect-ranking"
      className="relative py-20 md:py-24 px-6 bg-surface-elevated spotlight-band border-y border-white/[0.08] overflow-hidden"
    >
      <div
        className="absolute inset-0 pointer-events-none select-none opacity-[0.07] font-mono text-mono-md text-on-surface flex flex-wrap justify-between gap-12 p-8"
        aria-hidden="true"
      >
        {GLYPHS.map((glyph) => (
          <span key={glyph}>{glyph}</span>
        ))}
      </div>

      <div className="relative z-10 max-w-[1200px] mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-headline text-headline-xl-mobile md:text-headline-xl text-on-surface mb-4">
            Deterministic BFS Suspect Ranking
          </h2>
          <p className="font-body text-body-lg text-on-surface-variant text-pretty">
            A pure-function scoring engine that ranks likely culprit deployments across four transparent dimensions.
          </p>
        </div>

        <div className="max-w-[680px] mx-auto">
          <div
            className={`relative z-40 rounded-3xl ${activeFactor.bgClass} text-surface p-8 md:p-10 shadow-2xl transition-colors duration-150`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <span
                className={`px-3 py-1 rounded-full bg-surface font-mono text-mono-sm font-semibold ${activeFactor.tagTextClass}`}
              >
                {activeFactor.tag}
              </span>
              <span className="font-mono text-mono-sm text-surface/80 font-semibold">
                {activeFactor.meta}
              </span>
            </div>

            <p className="font-headline text-headline-md text-surface leading-snug mb-8">
              {activeFactor.quote}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-surface/15">
              <span className="px-3 py-1 rounded-full bg-surface/10 font-mono text-mono-sm text-surface font-semibold">
                {activeFactor.formula}
              </span>
              <span className="font-label text-label-md text-surface/80 font-semibold">
                Click any card below to inspect →
              </span>
            </div>
          </div>

          {otherFactors.map(({ factor, idx }, position) => (
            <button
              key={factor.tag}
              type="button"
              onClick={() => setActiveIndex(idx)}
              style={{ width: `calc(100% - ${(position + 1) * 8}px)`, zIndex: 30 - position }}
              className={`relative -mt-3 mx-auto block rounded-b-3xl ${factor.bgClass} text-surface px-6 pt-5 pb-4 shadow-xl hover:brightness-95 transition-all`}
            >
              <span className="font-mono text-mono-sm font-semibold text-surface">
                {factor.stripLabel}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
