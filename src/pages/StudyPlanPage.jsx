import React from "react";
import { Plus } from "lucide-react";
import Metric from "../components/Metric.jsx";
import StudyGrid from "../components/StudyGrid.jsx";
import { requiredIds } from "../domain/catalogue.js";

export default function StudyPlanPage({
  plan,
  earned,
  assigned,
  reserved,
  placed,
  addMissingRequired,
  setPlan,
  patch,
  setActive,
  setAddTo,
  setAddPlaceholder,
  setCategoryFilter,
  setPage,
}) {
  return (
    <>
      <div className="metrics">
        <Metric label="Earned" value={`${earned} LP`} note="Passed modules" />
        <Metric label="Assigned" value={`${assigned} LP`} note="Selected modules, counted once" />
        <Metric label="Reserved" value={`${reserved} LP`} note="Modules still to choose" />
        <Metric label="Semesters" value={plan.semesters} />
      </div>
      {requiredIds.some((id) => !placed.some((p) => p.moduleId === id)) && (
        <button className="outline missing-modules" onClick={addMissingRequired}>
          <Plus size={16} /> Add missing compulsory modules
        </button>
      )}
      <StudyGrid
        plan={plan}
        onChange={setPlan}
        onRemovePlaceholder={(id) =>
          patch((p) => {
            p.placeholders = p.placeholders.filter((h) => h.id !== id);
            return p;
          })
        }
        onOpenModule={(p) => {
          setActive(p);
        }}
        onChooseModule={(h) => {
          setAddTo(h.semester);
          setAddPlaceholder(h.id);
          setCategoryFilter(
            h.category === "Stammmodul"
              ? "Wahlbereich Informatik"
              : h.category === "Schlüsselqualifikationen"
                ? "Überfachliche Qualifikationen"
                : h.category === "Ergänzungsfach"
                  ? ""
                  : h.category,
          );
          setPage("Catalogue");
        }}
        onAddModule={(n) => {
          setAddTo(n);
          setAddPlaceholder(null);
          setCategoryFilter("");
          setPage("Catalogue");
        }}
        onAddPlaceholder={(n) => {
          const category = prompt(
            "Placeholder category (e.g. Wahlbereich Informatik, Ergänzungsfach)",
          );
          if (!category) return;
          const lp = Number(prompt("Reserved LP", "6"));
          if (!Number.isFinite(lp) || lp <= 0) return;
          patch((p) => {
            p.placeholders.push({ id: crypto.randomUUID(), semester: n, category, lp });
            return p;
          });
        }}
      />
    </>
  );
}
