import React from "react";
import {
  GraduationCap,
  LayoutDashboard,
  Route,
  CalendarDays,
  BookOpen,
  ClipboardCheck,
  Settings,
  X,
} from "lucide-react";
import { handbookLink } from "../domain/catalogue.js";

export default function AppShell({
  children,
  overlay,
  plan,
  page,
  setPage,
  setActive,
  notice,
  setNotice,
  patch,
}) {
  const nav = [
    ["Overview", LayoutDashboard],
    ["Study Plan", Route],
    ["Exams", CalendarDays],
    ["Catalogue", BookOpen],
    ["Requirements", ClipboardCheck],
  ];
  return (
    <div className={page === "Study Plan" ? "app app-plan" : "app"}>
      <aside>
        <div className="brand">
          <GraduationCap /> <span>KIT Study Planner</span>
        </div>
        <div className="aside-sub">INFORMATIK B.SC. · SPO 2022</div>
        <nav>
          {nav.map(([n, Icon]) => (
            <button
              key={n}
              aria-label={n}
              title={n}
              className={page === n ? "nav active" : "nav"}
              onClick={() => {
                setPage(n);
                setActive(null);
              }}
            >
              <Icon size={18} />
              {n}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button
            className="nav"
            aria-label="Settings"
            title="Settings"
            onClick={() => setPage("Settings")}
          >
            <Settings size={18} />
            Settings
          </button>
          <div className="local">
            <span className="dot" /> Saved locally
          </div>
        </div>
      </aside>
      <main>
        <header>
          <div className="mobile-brand">
            <GraduationCap size={20} /> KIT Study Planner
          </div>
          <div>
            <span className="eyebrow">YOUR WORKSPACE</span>
            <h1>{page}</h1>
          </div>
          <div className="header-actions">
            <span className="pill">SPO 2022</span>
            <button className="icon-button" title="Settings" onClick={() => setPage("Settings")}>
              <Settings size={18} />
            </button>
          </div>
        </header>
        <div className={page === "Study Plan" ? "content content-plan" : "content"}>
          {notice && (
            <div className="toast" onClick={() => setNotice("")}>
              {notice} <X size={15} />
            </div>
          )}
          <div className="handbook-banner">
            <BookOpen size={17} />
            <span>
              <b>SPO 2022</b> ·{" "}
              <a href={handbookLink()} target="_blank" rel="noreferrer">
                Module handbook · 10 September 2026
              </a>
            </span>
          </div>
          {plan.handbookMigration && (
            <div className="callout">
              <span>
                <b>SPO 2022 roadmap applied:</b> Review your selections and archived entries in
                Settings. You can export your previous plan there.
              </span>
              <button
                className="text-button"
                onClick={() =>
                  patch((p) => {
                    p.handbookMigration = false;
                    return p;
                  })
                }
              >
                Dismiss
              </button>
            </div>
          )}
          {children}
        </div>
      </main>
      <div className="mobile-nav">
        {nav.map(([n, Icon]) => (
          <button key={n} className={page === n ? "selected" : ""} onClick={() => setPage(n)}>
            <Icon size={19} />
            <span>{n === "Study Plan" ? "Plan" : n === "Requirements" ? "Rules" : n}</span>
          </button>
        ))}
      </div>
      {overlay}
    </div>
  );
}
