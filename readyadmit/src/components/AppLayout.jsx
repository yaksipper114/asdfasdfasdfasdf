// client/src/components/AppLayout.jsx
import { useEffect, useState } from "react";

export default function AppLayout({ children, active = "overview" }) {
  const [authed, setAuthed] = useState(false);
  useEffect(() => setAuthed(!!localStorage.getItem("token")), []);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Topbar authed={authed} />
      <div className="max-w-7xl mx-auto px-2 md:px-4">
        <div className="grid grid-cols-12 gap-4 pt-4">
          <aside className="col-span-12 md:col-span-3 lg:col-span-2">
            <Sidebar active={active} />
          </aside>
          <main className="col-span-12 md:col-span-9 lg:col-span-10 pb-16">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

function Topbar({ authed }) {
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-2 md:px-4 py-3 flex items-center gap-3">
        <a href="/" className="flex items-center gap-2 shrink-0">
          {/* subtle gradient brand chip */}
          <div
            className="w-7 h-7 rounded-lg"
            style={{ background: "linear-gradient(135deg, #0b63ff, #4dc6ff)" }}
            aria-hidden
          />
          <span className="font-semibold">ReadyAdmit</span>
        </a>

        <div className="flex-1">
          <input
            placeholder="Search…"
            className="w-full md:w-96 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-100"
            aria-label="Search"
          />
        </div>

        <div className="flex items-center gap-2">
          {authed ? (
            <>
              <a
                href="/dashboard"
                className="hidden md:inline-block px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm"
              >
                Overview
              </a>
              <button
                onClick={() => {
                  localStorage.removeItem("token");
                  window.location.href = "/signin";
                }}
                className="px-3 py-2 rounded-lg text-sm text-gray-700 hover:text-gray-900"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <a href="/signin" className="text-sm text-gray-700 hover:text-gray-900">
                Sign In
              </a>
              <a
                href="/signup"
                className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
              >
                Sign Up
              </a>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Sidebar({ active }) {
  const items = [
    { key: "overview", label: "Overview", href: "/dashboard" },
    { key: "essays", label: "Essays", href: "/essays" },
    { key: "ecs", label: "Extracurriculars", href: "/ecs" },
    { key: "counselor", label: "Counselor", href: "/counselor" },
    { key: "apps", label: "Applications", href: "/applications" },
  ];

  return (
    <nav
      className="rounded-2xl border border-gray-200 bg-white p-2 sticky top-[64px]"
      aria-label="Dashboard Navigation"
    >
      {items.map((it) => {
        const isActive = active === it.key;
        return (
          <a
            key={it.key}
            href={it.href}
            className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm mb-1 transition
              ${isActive ? "bg-blue-50 text-blue-700 border border-blue-100" : "hover:bg-gray-50"}`}
            aria-current={isActive ? "page" : undefined}
          >
            <span>{it.label}</span>
            {isActive && (
              <span className="text-[10px] px-2 py-0.5 rounded-full text-white"
                style={{ background: "linear-gradient(90deg, #0b63ff, #4dc6ff)" }}>
                Active
              </span>
            )}
          </a>
        );
      })}

      <div className="mt-2 border-t pt-2">
        <a
          href="/pricing"
          className="block px-3 py-2 rounded-lg text-sm hover:bg-gray-50"
        >
          Upgrade
        </a>
      </div>
    </nav>
  );
}
