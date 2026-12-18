import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Hexagon, LogIn, Network, Play } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import BrandLogo from '../components/BrandLogo';
import ArcGraphic from '../components/landing/ArcGraphic';
import WebhooksSection from '../components/landing/WebhooksSection';
import ServiceGraphSection from '../components/landing/ServiceGraphSection';
import RankingSection from '../components/landing/RankingSection';
import StateMachineSection from '../components/landing/StateMachineSection';
import AuditSection from '../components/landing/AuditSection';
import { DOCK_LINKS, TELEMETRY_CARDS } from '../components/landing/landingData';

const HEADER_LINKS = [
  { href: '#service-graph', label: 'Architecture' },
  { href: '#suspect-ranking', label: 'Scoring Engine' },
  { href: '#webhooks', label: 'API & Webhooks' },
  { href: '#timeline', label: 'Live Demo' },
];

const STACK_PRIMARY = ['React', 'Vite', 'Express', 'MongoDB', 'Zod'];
const STACK_SECONDARY = ['JWT', 'SHA-256', 'Node.js', 'Tailwind CSS'];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const workspacePath = isAuthenticated ? '/services' : '/login';
  const [activeSection, setActiveSection] = useState('webhooks');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );

    DOCK_LINKS.forEach((link) => {
      const el = document.getElementById(link.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-graph-grid bg-surface text-on-surface relative overflow-x-hidden">
      <header className="sticky top-0 z-50 w-full bg-surface/80 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <BrandLogo size={28} rectFill="#111216" />
            <span className="font-headline text-title-lg text-on-surface tracking-tight">DeployTrace</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
            {HEADER_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="font-label text-label-md text-on-surface-variant hover:text-on-surface transition-colors duration-150"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4 shrink-0">
            <Link
              to="/login"
              className="hidden sm:inline-block font-label text-label-md text-on-surface-variant hover:text-on-surface transition-colors duration-150"
            >
              Sign in
            </Link>
            <Link
              to={workspacePath}
              className="inline-flex items-center justify-center px-3.5 sm:px-6 py-2 sm:py-2.5 rounded-full bg-primary text-on-primary font-label text-label-sm sm:text-label-lg transition-all duration-150 hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-accent-cyan whitespace-nowrap"
            >
              Launch Demo Workspace
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative hero-glow pt-12 pb-20 md:pt-20 md:pb-28 px-6 overflow-hidden">
          <div className="max-w-[1200px] mx-auto text-center relative z-10">
            <a
              href="#timeline"
              className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-surface-container border border-white/[0.10] hover:border-accent-cyan/40 transition-colors mb-8 shadow-lg"
            >
              <span className="w-2 h-2 rounded-full bg-accent-emerald animate-pulse" />
              <span className="font-mono text-mono-sm text-on-surface-variant">INC-1042 ·</span>
              <span className="font-mono text-mono-sm text-accent-cyan">payments-api v2.4.1</span>
              <span className="font-mono text-mono-sm text-primary font-semibold">92 pts</span>
              <span className="text-on-surface-variant text-sm" aria-hidden="true">→</span>
            </a>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance max-w-4xl mx-auto">
              <span className="relative inline-block">
                Incident
                <svg
                  className="w-full h-3.5 absolute -bottom-1 left-0 text-primary pointer-events-none"
                  viewBox="0 0 220 14"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    className="animate-swoosh"
                    d="M3 10C62 3 156 2 217 9"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{' '}
              Investigation &amp;
              <br className="hidden sm:inline" />{' '}
              <span className="relative inline-block">
                Deployment
                <svg
                  className="w-full h-3.5 absolute -bottom-1 left-0 text-accent-cyan pointer-events-none"
                  viewBox="0 0 260 14"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    className="animate-swoosh"
                    d="M4 9C78 2 184 3 256 10"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{' '}
              Tracing Suite
            </h1>

            <p className="mt-6 font-body text-body-lg text-on-surface-variant max-w-2xl mx-auto text-pretty">
              Correlate production outages to recent code and config rollouts in seconds. Traverse upstream dependencies up to 2 hops and rank suspects deterministically.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to={workspacePath}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg hover:opacity-90 active:scale-95 transition-all duration-150 shadow-xl"
              >
                <Play className="h-4 w-4" />
                <span>Launch Demo Workspace</span>
              </Link>
              <a
                href="#suspect-ranking"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-surface-container border border-white/[0.12] text-on-surface font-label text-label-lg hover:border-accent-cyan/50 transition-colors duration-150"
              >
                <Network className="h-4 w-4 text-accent-cyan" />
                <span>Explore Scoring Engine</span>
              </a>
            </div>

            <div className="mt-14 md:mt-20 flex flex-wrap lg:flex-nowrap items-end justify-center gap-4 lg:gap-0 max-w-5xl mx-auto pb-8">
              {TELEMETRY_CARDS.map((card) => (
                <a
                  key={card.id}
                  href={card.href}
                  onClick={() => setActiveSection(card.href.slice(1))}
                  className={`group relative w-48 h-56 sm:w-52 sm:h-60 rounded-2xl bg-surface-container border ${card.borderClass} obsidian-window p-4 flex flex-col justify-between text-left transition-all duration-250 ${card.motionClass}`}
                >
                  <div className="flex items-start justify-between">
                    <ArcGraphic accentClass={card.accentClass} cx={card.cx} cy={card.cy} />
                    <span className={`px-2 py-0.5 rounded-full font-mono text-mono-sm ${card.badgeClass}`}>
                      {card.badge}
                    </span>
                  </div>
                  <div>
                    <span className={`block font-mono text-mono-sm mb-1 ${card.accentClass}`}>
                      {card.kicker}
                    </span>
                    <span className="font-title text-title-md text-on-surface block">{card.title}</span>
                  </div>
                </a>
              ))}
            </div>

            <div className="mt-6 max-w-3xl mx-auto rounded-full bg-surface-container/80 border border-white/[0.08] px-5 py-2.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-mono text-mono-sm">
              <span className="text-on-surface-variant">
                Target: <span className="text-accent-lime">checkout-service</span>
              </span>
              <span className="text-on-surface-variant" aria-hidden="true">→</span>
              <span className="text-on-surface-variant">
                Hop 1: <span className="text-accent-cyan">payments-api (92 pts)</span>
              </span>
              <span className="text-on-surface-variant" aria-hidden="true">→</span>
              <span className="text-on-surface-variant">
                Window: <span className="text-on-surface">6h</span>
              </span>
            </div>

            <div className="mt-12">
              <p className="font-label text-label-sm uppercase tracking-widest text-on-surface-variant mb-6">
                Engineered with deterministic full-stack reliability
              </p>
              <div className="flex flex-col items-center gap-4">
                <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-on-surface-variant font-headline text-title-md">
                  {STACK_PRIMARY.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-on-surface-variant font-mono text-mono-md">
                  {STACK_SECONDARY.map((item) => (
                    <span key={item}>{item}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <WebhooksSection />
        <ServiceGraphSection />
        <RankingSection />
        <StateMachineSection />
        <AuditSection />

        <section id="cta-banner" className="py-16 px-6">
          <div className="max-w-[1120px] mx-auto rounded-3xl p-8 md:p-14 bg-gradient-to-r from-cta-cyan via-cta-emerald to-cta-lime text-surface grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-2xl">
            <div className="lg:col-span-7">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-surface mb-4">
                Start tracing incidents
              </h2>
              <p className="font-body text-body-lg text-surface/85 max-w-xl text-pretty">
                Launch the seeded demo workspace, trigger a simulated outage, and inspect BFS suspect rankings in seconds.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3">
              <Link
                to={workspacePath}
                className="w-full inline-flex items-center justify-start gap-3 px-6 py-3.5 rounded-full bg-surface text-on-surface font-label text-label-lg hover:bg-surface-container transition-colors duration-150"
              >
                <Play className="h-4 w-4 text-primary" />
                <span>Launch Live Demo</span>
              </Link>

              <Link
                to="/login"
                className="w-full inline-flex items-center justify-start gap-3 px-6 py-3.5 rounded-full bg-surface text-on-surface font-label text-label-lg hover:bg-surface-container transition-colors duration-150"
              >
                <LogIn className="h-4 w-4 text-accent-cyan" />
                <span>Sign in to Dashboard</span>
              </Link>

              <a
                href="#webhooks"
                className="w-full inline-flex items-center justify-start gap-3 px-6 py-3.5 rounded-full bg-surface text-on-surface font-label text-label-lg hover:bg-surface-container transition-colors duration-150"
              >
                <Code2 className="h-4 w-4 text-accent-emerald" />
                <span>Explore GitHub &amp; API Docs</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="pt-16 pb-0 px-6 border-t border-white/[0.08] bg-surface overflow-hidden">
        <div className="max-w-[1200px] mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-12 border-b border-white/[0.08]">
            <div>
              <h3 className="font-label text-label-sm uppercase tracking-wider text-on-surface mb-4">Platform</h3>
              <ul className="space-y-2.5 font-body text-body-sm text-on-surface-variant">
                <li><a href="#webhooks" className="hover:text-on-surface transition-colors">Deployment Webhooks</a></li>
                <li><a href="#service-graph" className="hover:text-on-surface transition-colors">Service Graph</a></li>
                <li><a href="#suspect-ranking" className="hover:text-on-surface transition-colors">BFS Suspect Ranking</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-label text-label-sm uppercase tracking-wider text-on-surface mb-4">Architecture</h3>
              <ul className="space-y-2.5 font-body text-body-sm text-on-surface-variant">
                <li><a href="#state-machine" className="hover:text-on-surface transition-colors">Incident State Machine</a></li>
                <li><a href="#timeline" className="hover:text-on-surface transition-colors">Audit Timelines</a></li>
                <li><a href="#cta-banner" className="hover:text-on-surface transition-colors">Seed Engine</a></li>
              </ul>
            </div>
            <div>
              <h3 className="font-label text-label-sm uppercase tracking-wider text-on-surface mb-4">Developer Docs</h3>
              <ul className="space-y-2.5 font-body text-body-sm text-on-surface-variant">
                <li><a href="#webhooks" className="hover:text-on-surface transition-colors">Webhook Schema</a></li>
                <li><a href="#webhooks" className="hover:text-on-surface transition-colors">SHA-256 Auth</a></li>
                <li><a href="#cta-banner" className="hover:text-on-surface transition-colors">REST API Reference</a></li>
              </ul>
            </div>
            <div className="flex flex-col items-start md:items-end justify-start">
              <div className="px-4 py-2.5 rounded-2xl bg-surface-container border border-white/[0.08] flex items-center gap-2">
                <Hexagon className="h-4 w-4 text-accent-cyan" />
                <span className="font-mono text-mono-sm text-on-surface">MERN · ZOD · SHA-256</span>
              </div>
            </div>
          </div>

          <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="font-body text-body-sm text-on-surface-variant">© 2026 DeployTrace</span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent-emerald animate-pulse" />
              <span className="font-mono text-mono-sm text-on-surface-variant">
                All systems operational · Seed Engine Ready
              </span>
            </div>
          </div>

          <div className="pt-4 text-center overflow-hidden" aria-hidden="true">
            <div className="watermark-text">DeployTrace</div>
          </div>
        </div>
      </footer>

      <nav
        aria-label="Section dock"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[95vw] overflow-x-auto bg-surface-container/90 backdrop-blur-md border border-white/[0.12] rounded-full p-1.5 shadow-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex items-center gap-1 whitespace-nowrap">
          {DOCK_LINKS.map((link) => {
            const active = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={() => setActiveSection(link.id)}
                className={`px-4 py-1.5 rounded-full font-label text-label-md transition-colors duration-150 ${
                  active
                    ? 'bg-on-surface text-surface font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
