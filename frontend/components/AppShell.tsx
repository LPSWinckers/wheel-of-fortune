"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const links = [
  { href: "/", label: "Draaien", icon: "✦" },
  { href: "/boards", label: "Boards", icon: "◈" },
  { href: "/players", label: "Teamleden", icon: "♧" },
  { href: "/history", label: "Historie", icon: "↺" }
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><span>↻</span></div>
          <div>
            <div className="brand-name">punishment</div>
            <div className="brand-subtitle">team wheel</div>
          </div>
        </div>
        <div className="sidebar-rule" />
        <p className="nav-label">Werkruimte</p>
        <nav className="main-nav" aria-label="Hoofdnavigatie">
          {links.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link className={`nav-link ${active ? "active" : ""}`} href={link.href} key={link.href}>
                <span className="nav-icon">{link.icon}</span>
                <span>{link.label}</span>
                {active && <span className="nav-active-dot" />}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <div className="status-pip" />
          <span>Lokale teamruimte</span>
        </div>
      </aside>
      <main className="main-content">
        <div className="ambient-glow" />
        {children}
      </main>
    </div>
  );
}
