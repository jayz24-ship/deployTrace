import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import BrandLogo from './BrandLogo';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-md transition-colors duration-150 ${
      isActive
        ? 'bg-surface-elevated text-on-surface border border-white/10'
        : 'text-on-surface-variant hover:text-on-surface border border-transparent'
    }`;

  return (
    <div className="min-h-screen bg-graph-grid flex flex-col bg-surface text-on-surface">
      <header className="sticky top-0 z-30 bg-surface/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 min-h-16 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-6 min-w-0">
            <NavLink to="/services" className="inline-flex items-center gap-2 shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-accent-cyan">
              <BrandLogo size={28} rectFill="#111216" />
              <span className="font-headline text-title-md text-on-surface">DeployTrace</span>
            </NavLink>

            <nav aria-label="Primary navigation" className="flex items-center gap-1">
              <NavLink to="/services" className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />}
                    <span>Services</span>
                  </>
                )}
              </NavLink>
              <NavLink to="/incidents" className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-primary" aria-hidden="true" />}
                    <span>Incidents</span>
                  </>
                )}
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2 md:gap-4 shrink-0">
            {user?.email && (
              <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-recessed border border-white/[0.06] font-mono text-mono-sm text-on-surface-variant">
                {user.email}
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-elevated text-on-surface-variant hover:text-on-surface border border-white/10 font-label text-label-md transition-colors duration-150"
            >
              <LogOut className="h-4 w-4" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-8 md:py-10">
        <Outlet />
      </main>
    </div>
  );
}
