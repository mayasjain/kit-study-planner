import React from "react";
import { catalogue, matchesReservation, selectionIssue } from "../domain/index.js";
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
  const slot = plan.placeholders.find((p) => p.id === addPlaceholder);
  const candidates = modules.filter(
    (m) =>
      m.source !== "legacy" &&
      (!slot || (matchesReservation(m, slot.category) && !selectionIssue(plan, m.id))),
  );
  const areas = [...new Set(candidates.map((m) => m.category))].sort();
  const chooseSubject = slot?.category === "Ergänzungsfach" && areas.length > 1;
  const visible = candidates.filter(
    (m) =>
      (!chooseSubject || categoryFilter) &&
      (!categoryFilter || m.category === categoryFilter) &&
      (m.name + " " + m.category + " " + m.id).toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Explore modules</h2>
          <p>
            {catalogue.length} modules from the handbook dated 10 September 2026. Module details
            link to the source page.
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
        {chooseSubject ? "Ergänzungsfach" : "Area"}
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">
            {chooseSubject ? "Choose your Ergänzungsfach" : slot?.category || "All areas"}
          </option>
          {areas.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <div className="catalogue">
        {!visible.length && (
          <p className="catalogue-empty">
            {chooseSubject && !categoryFilter
              ? "Select a supplementary subject to see its modules."
              : "No matching modules are available."}
          </p>
        )}
        {visible.map((m) => (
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
                disabled={Boolean(selectionIssue(plan, m.id))}
                title={selectionIssue(plan, m.id)}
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
      {!slot && (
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
      )}
    </>
  );
}
