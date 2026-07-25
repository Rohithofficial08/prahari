"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LayoutDashboard, MessagesSquare, Waypoints, Map, Shield, Cpu, Sun, Moon, LogIn, LogOut, ChevronUp, BadgeCheck, ShieldAlert } from "lucide-react";
import { api, navUrl } from "@/lib/api";
import { useTheme } from "@/components/theme";
import { useLang, t } from "@/components/lang";
import { Languages } from "lucide-react";

const nav = [
  { href: "/", key: "dashboard" as const, Icon: LayoutDashboard },
  { href: "/search", key: "askPrahari" as const, Icon: MessagesSquare },
  { href: "/graph", key: "networkGraph" as const, Icon: Waypoints },
  { href: "/map", key: "crimeMap" as const, Icon: Map },
  { href: "/registry", key: "riskRegistry" as const, Icon: ShieldAlert },
];

export default function Sidebar() {
  const path = usePathname();
  const { mode, toggle } = useTheme();
  const { lang, setLang } = useLang();
  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_BASE || "http://localhost:3000/server/prahari_api"}/whoami`)
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-[var(--grid)] bg-[var(--surface)]/80 p-4 backdrop-blur">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--s1-soft)] glow-blue">
          <Shield size={20} className="text-[var(--s1)]" />
        </div>
        <div>
          <div className="text-[15px] font-bold tracking-wide">PRAHARI</div>
          <div className="text-[10px] leading-tight text-[var(--ink-muted)]">AI Investigation Co-pilot</div>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {nav.map(({ href, key, Icon }) => {
          const clean = (path || "/").replace(/\.html$/, "").replace(/\/index$/, "/");
          const active = clean === href || (href !== "/" && clean.startsWith(href));
          return (
            <Link
              key={href}
              href={navUrl(href)}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-150 ${
                active
                  ? "bg-[var(--s1-soft)] text-[var(--ink)]"
                  : "text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
              }`}
            >
              <Icon
                size={16}
                className={active ? "text-[var(--s1)]" : "text-[var(--ink-muted)] group-hover:text-[var(--ink-2)]"}
              />
              {t(lang, key)}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--s1)]" />}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-2 px-2">
        {user ? (
          <div ref={profileRef} className="relative">
            {profileOpen && (
              <div className="absolute bottom-full left-0 z-50 mb-2 w-56 rounded-xl border border-[var(--baseline)] bg-[var(--surface-2)] p-3 shadow-2xl">
                <div className="mb-2 flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--s1)] text-[13px] font-bold text-white">
                    {(user.name || user.email)[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-semibold text-[var(--ink)]">{user.name || "Officer"}</div>
                    <div className="truncate text-[10px] text-[var(--ink-muted)]">{user.email}</div>
                  </div>
                </div>
                <div className="mb-2 flex items-center gap-1.5 rounded-lg bg-[var(--good-soft)] px-2 py-1.5 text-[10px] text-[var(--good)]">
                  <BadgeCheck size={12} /> Investigating Officer · verified
                </div>
                <div className="mb-2 text-[9.5px] leading-relaxed text-[var(--ink-muted)]">
                  Profile is managed by your department administrator. All co-pilot actions are logged against this identity.
                </div>
                <a
                  href="/app/logout.html"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--grid)] px-3 py-2 text-[11px] font-semibold text-[var(--bad)] transition-colors hover:border-[var(--bad)]"
                >
                  <LogOut size={12} /> Sign out
                </a>
              </div>
            )}
            <button
              onClick={() => setProfileOpen((o) => !o)}
              className="flex w-full items-center gap-2 rounded-lg border border-[var(--grid)] bg-[var(--surface-2)] px-3 py-2 transition-colors hover:border-[var(--baseline)]"
            >
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--s1)] text-[10px] font-bold text-white">
                {(user.name || user.email)[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1 text-left text-[10px] leading-tight">
                <div className="truncate font-semibold text-[var(--ink)]">{user.name || "Officer"}</div>
                <div className="truncate text-[var(--ink-muted)]">{user.email}</div>
              </div>
              <ChevronUp size={12} className={`shrink-0 text-[var(--ink-muted)] transition-transform ${profileOpen ? "rotate-180" : ""}`} />
            </button>
          </div>
        ) : (
          <a
            href="/app/login.html"
            className="flex items-center gap-2 rounded-lg border border-[var(--grid)] bg-[var(--surface-2)] px-3 py-2 text-[11px] text-[var(--ink-2)] transition-colors hover:border-[var(--baseline)] hover:text-[var(--ink)]"
          >
            <LogIn size={13} /> Officer sign in
          </a>
        )}
        <div className="flex items-center justify-between rounded-lg border border-[var(--grid)] bg-[var(--surface-2)] px-3 py-2 text-[11px] text-[var(--ink-muted)]">
          Quick search
          <span className="chip">Ctrl K</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={toggle}
            className="flex flex-1 items-center gap-2 rounded-lg border border-[var(--grid)] bg-[var(--surface-2)] px-3 py-2 text-[11px] text-[var(--ink-2)] transition-colors hover:border-[var(--baseline)] hover:text-[var(--ink)]"
          >
            {mode === "dark" ? <Sun size={13} /> : <Moon size={13} />}
            {mode === "dark" ? t(lang, "lightMode") : t(lang, "darkMode")}
          </button>
          <button
            onClick={() => setLang(lang === "en" ? "kn" : "en")}
            title="ಕನ್ನಡ / English"
            className="flex items-center gap-1 rounded-lg border border-[var(--grid)] bg-[var(--surface-2)] px-2.5 py-2 text-[11px] font-semibold text-[var(--ink-2)] transition-colors hover:border-[var(--baseline)] hover:text-[var(--ink)]"
          >
            <Languages size={13} /> {lang === "en" ? "ಕನ್ನಡ" : "EN"}
          </button>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-[var(--grid)] bg-[var(--surface-2)] px-3 py-2">
          <Cpu size={13} className="text-[var(--s2)]" />
          <div className="text-[10px] leading-tight text-[var(--ink-muted)]">
            GLM-4.7-Flash
            <br />
            <span className="text-[var(--s2)]">● online</span> · QuickML
          </div>
        </div>
        <div className="text-[10px] text-[var(--ink-muted)]">Karnataka State Police · Zoho Catalyst</div>
      </div>
    </aside>
  );
}
