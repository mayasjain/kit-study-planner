import React from "react";
import { Search } from "lucide-react";
import ModuleReference from "../components/ModuleReference.jsx";

export default function CataloguePage({
  plan,
  modules,
  placed,
  addTo,
  addPlaceholder,
  setAddTo,
  setAddPlaceholder,
  setCategoryFilter,
  categoryFilter,
  search,
  setSearch,
  addModule,
  patch,
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Explore modules</h2>
          <p>
            126 modules from the handbook dated 12 October 2026. Module details link to the source
            page.
          </p>
        </div>
      </div>
      {addTo && (
        <div className="callout">
          Adding a module to <b>Semester {addTo}</b>
          {addPlaceholder &&
            " · Selecting for a placeholder; its reserved credits will be reduced."}
          .{" "}
          <button
            className="text-button"
            onClick={() => {
              setAddTo(null);
              setAddPlaceholder(null);
              setCategoryFilter("");
            }}
          >
            Clear
          </button>
        </div>
      )}
      <div className="search">
        <Search size={18} />
        <input
          placeholder="Search module name or code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <label className="catalogue-filter">
        Area
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All areas</option>
          {[...new Set(modules.filter((m) => m.source !== "legacy").map((m) => m.category))]
            .sort()
            .map((c) => (
              <option key={c}>{c}</option>
            ))}
        </select>
      </label>
      <div className="catalogue">
        {!modules.some(
          (m) =>
            m.source !== "legacy" &&
            (!categoryFilter || m.category === categoryFilter) &&
            (m.name + " " + m.category + " " + m.id).toLowerCase().includes(search.toLowerCase()),
        ) && (
          <p className="catalogue-empty">
            No modules match your search. Try another name, code or area.
          </p>
        )}
        {modules
          .filter(
            (m) =>
              m.source !== "legacy" &&
              (!categoryFilter || m.category === categoryFilter) &&
              (m.name + " " + m.category + " " + m.id).toLowerCase().includes(search.toLowerCase()),
          )
          .map((m) => (
            <div className="catalogue-item" key={m.id}>
              <div>
                <strong>{m.name}</strong>
                <small>
                  {m.category} · {m.lp} LP
                  {m.suggested ? ` · Suggested start: semester ${m.suggested}` : ""}
                  {m.core ? " · Stammmodul" : ""}
                </small>
                <ModuleReference module={m} />
              </div>
              <div className="catalogue-actions">
                <select
                  aria-label={`Semester for ${m.name}`}
                  id={`semester-${m.id}`}
                  key={`${addTo}-${addPlaceholder}`}
                  defaultValue={addTo || m.suggested || plan.currentSemester}
                >
                  {Array.from({ length: plan.semesters }, (_, i) => (
                    <option key={i} value={i + 1}>
                      Sem. {i + 1}
                    </option>
                  ))}
                </select>
                <button
                  className="outline small"
                  disabled={placed.some((p) => p.moduleId === m.id)}
                  onClick={() =>
                    addModule(m.id, Number(document.getElementById(`semester-${m.id}`).value))
                  }
                >
                  {placed.some((p) => p.moduleId === m.id) ? "Added" : "Add"}
                </button>
              </div>
            </div>
          ))}
      </div>
      <div className="panel">
        <h2>Add a custom module</h2>
        <p className="muted">
          For exploration only. Custom entries are excluded from handbook requirement checks.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              name = String(f.get("name")).trim(),
              lp = Number(f.get("lp"));
            if (!name || !Number.isFinite(lp) || lp <= 0) return;
            patch((p) => {
              p.customModules.push({
                id: "custom-" + crypto.randomUUID(),
                name,
                lp,
                category: "Custom / unverified",
                suggested: plan.currentSemester,
              });
              return p;
            });
            e.currentTarget.reset();
          }}
          className="custom-form"
        >
          <input name="name" placeholder="Module name" required />
          <input name="lp" type="number" min="1" max="30" placeholder="LP" required />
          <button className="primary">Add custom</button>
        </form>
      </div>
    </>
  );
}
