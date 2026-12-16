import React, { useState } from "react";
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
  setSearch,
  setPlan,
  patch,
  setActive,
  setAddTo,
  setAddPlaceholder,
  setCategoryFilter,
  setPage,
}) {
  const [reservationSemester, setReservationSemester] = useState(null);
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
          setSearch("");
          setCategoryFilter("");
          setPage("Catalogue");
        }}
        onAddModule={(n) => {
          setAddTo(n);
          setAddPlaceholder(null);
          setSearch("");
          setCategoryFilter("");
          setPage("Catalogue");
        }}
        onAddPlaceholder={setReservationSemester}
      />
      {reservationSemester && (
        <form
          className="panel"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const lp = Number(data.get("lp"));
            const category = String(data.get("category"));
            patch((p) => {
              p.placeholders.push({
                id: crypto.randomUUID(),
                semester: reservationSemester,
                category,
                lp,
              });
              return p;
            });
            setReservationSemester(null);
          }}
        >
          <h2>Reserve credits for semester {reservationSemester}</h2>
          <label>
            Area
            <select name="category" autoFocus>
              {[
                "Wahlbereich Informatik",
                "Stammmodul",
                "Ergänzungsfach",
                "Schlüsselqualifikationen",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Reserved LP
            <input name="lp" type="number" step="0.5" min="0.5" required defaultValue="6" />
          </label>
          <button className="primary">Reserve credits</button>
          <button className="outline" type="button" onClick={() => setReservationSemester(null)}>
            Cancel
          </button>
        </form>
      )}
    </>
  );
}
