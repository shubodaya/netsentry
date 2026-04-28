import { Activity, Database, Github, ShieldCheck } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";

import { isDemoMode } from "../api";

function navClass({ isActive }: { isActive: boolean }) {
  return `rounded-md px-3 py-2 text-sm font-semibold transition ${
    isActive ? "bg-teal-700 text-white" : "text-zinc-700 hover:bg-zinc-100"
  }`;
}

export function Layout() {
  return (
    <main className="min-h-screen bg-[#f7f8fb] text-ink">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-teal-700 text-white">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <h1 className="text-2xl font-bold text-ink">NetSentry</h1>
                <p className="mt-1 text-sm text-zinc-600">
                  AI-ready network incident triage for RCA and security operations automation.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-md bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-600 ring-1 ring-zinc-200">
                <Activity className="h-4 w-4 text-signal" />
                {isDemoMode ? "GitHub Pages Demo" : "FastAPI Backend"}
              </span>
              <span className="inline-flex items-center gap-2 rounded-md bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-600 ring-1 ring-zinc-200">
                <Database className="h-4 w-4 text-signal" />
                {isDemoMode ? "Browser Storage" : "SQLite"}
              </span>
              <a
                href="https://github.com/shubodaya/netsentry"
                className="inline-flex items-center gap-2 rounded-md bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
              >
                <Github className="h-4 w-4" />
                GitHub
              </a>
            </div>
          </div>

          <nav className="flex flex-wrap gap-2">
            <NavLink to="/" className={navClass}>
              Analyse
            </NavLink>
            <NavLink to="/history" className={navClass}>
              History
            </NavLink>
          </nav>
        </div>
      </header>

      {isDemoMode ? (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto max-w-7xl px-4 py-3 text-sm text-amber-900 sm:px-6 lg:px-8">
            Demo mode is running static frontend analysis for GitHub Pages. Run Docker locally for the FastAPI backend,
            SQLite persistence, and report API.
          </div>
        </div>
      ) : null}

      <Outlet />

      <footer className="border-t border-zinc-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 text-sm text-zinc-600 sm:px-6 lg:px-8">
          Built for network incident triage, RCA, and security operations automation.
        </div>
      </footer>
    </main>
  );
}
