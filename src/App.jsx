import React, { useState } from "react";
import { catalogue, migratePlan, selectionIssue, requiredIds } from "./domain/index.js";
import useStudyPlan from "./hooks/useStudyPlan.js";
import ModuleDrawer from "./components/ModuleDrawer.jsx";
import AppShell from "./components/AppShell.jsx";
import Onboarding from "./pages/Onboarding.jsx";
import OverviewPage from "./pages/OverviewPage.jsx";
import StudyPlanPage from "./pages/StudyPlanPage.jsx";
import ExamsPage from "./pages/ExamsPage.jsx";
import CataloguePage from "./pages/CataloguePage.jsx";
import RequirementsPage from "./pages/RequirementsPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";

export default function App() {
  const {
    plan,
    setPlan,
    patch,
    modules,
    find,
    placed,
    earned,
    assigned,
    reserved,
    checks,
    warnings,
  } = useStudyPlan();
  const [page, setPage] = useState("Study Plan");
  const [active, setActive] = useState(null);
  const [search, setSearch] = useState("");
  const [addTo, setAddTo] = useState(null);
  const [addPlaceholder, setAddPlaceholder] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [notice, setNotice] = useState("");
  const importFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const x = JSON.parse(await f.text());
      if (
        x.schemaVersion !== 1 ||
        !Array.isArray(x.placements) ||
        !Array.isArray(x.attempts) ||
        !Array.isArray(x.placeholders) ||
        !Number.isInteger(x.semesters)
      )
        throw Error("Invalid or unsupported backup");
      if (!confirm("Replace the current local study plan with this backup?")) return;
      setPlan(migratePlan(x));
      setNotice("Backup imported successfully; handbook catalogue applied.");
    } catch (err) {
      setNotice("Import failed: " + err.message);
    }
    e.target.value = "";
  };
  const addModule = (id, sem) => {
    const issue = selectionIssue(plan, id);
    if (issue) {
      setNotice(issue);
      return;
    }
    const m = find(id),
      h = plan.placeholders.find((p) => p.id === addPlaceholder);
    if (h) {
      const fits =
        h.category === "Stammmodul"
          ? m.core
          : h.category === "Schlüsselqualifikationen"
            ? m.id === "M-INFO-101723"
            : h.category.startsWith("Ergänzungsfach")
              ? m.category.startsWith("Ergänzungsfach")
              : h.category.startsWith("Wahlbereich")
                ? m.category === "Wahlbereich Informatik"
                : m.category === h.category;
      if (!fits) {
        setNotice(
          "Choose a module matching this placeholder, or clear the placeholder selection to add it separately.",
        );
        return;
      }
    }
    patch((p) => {
      p.placements.push({ id: crypto.randomUUID(), moduleId: id, semester: sem });
      if (h) {
        const target = p.placeholders.find((x) => x.id === h.id);
        target.lp = Math.max(0, target.lp - m.lp);
        if (!target.lp) p.placeholders = p.placeholders.filter((x) => x.id !== h.id);
      }
      return p;
    });
    setAddTo(null);
    setAddPlaceholder(null);
    setNotice("Module added to semester " + sem + (h ? " and reserved credits adjusted." : ""));
  };
  const addMissingRequired = () => {
    patch((p) => {
      for (const id of requiredIds)
        if (!p.placements.some((x) => x.moduleId === id)) {
          const m = catalogue.find((m2) => m2.id === id);
          p.placements.push({ id: crypto.randomUUID(), moduleId: id, semester: m.suggested });
          p.semesters = Math.max(p.semesters, m.suggested);
        }
      return p;
    });
    setNotice(
      "Missing compulsory modules added at the handbook’s recommended starting semesters. Review legacy entries and elective placeholders.",
    );
  };
  const record = (id, semester, status, date, grade, componentId2) => {
    patch((p) => {
      p.attempts.push({
        id: crypto.randomUUID(),
        moduleId: id,
        semester,
        status,
        date: date || "",
        grade: grade || "",
        componentId: componentId2 || void 0,
        createdAt: /* @__PURE__ */ new Date().toISOString(),
      });
      return p;
    });
    setActive(null);
  };
  if (!plan) return <Onboarding setPlan={setPlan} />;
  return (
    <AppShell
      plan={plan}
      page={page}
      setPage={setPage}
      setActive={setActive}
      notice={notice}
      setNotice={setNotice}
      patch={patch}
      overlay={
        active && (
          <ModuleDrawer
            key={active.id}
            active={active}
            setActive={setActive}
            plan={plan}
            find={find}
            patch={patch}
            record={record}
          />
        )
      }
    >
      {page === "Overview" && (
        <OverviewPage
          plan={plan}
          earned={earned}
          assigned={assigned}
          reserved={reserved}
          warnings={warnings}
          setPage={setPage}
        />
      )}
      {page === "Study Plan" && (
        <StudyPlanPage
          plan={plan}
          earned={earned}
          assigned={assigned}
          reserved={reserved}
          placed={placed}
          addMissingRequired={addMissingRequired}
          setPlan={setPlan}
          patch={patch}
          setActive={setActive}
          setAddTo={setAddTo}
          setAddPlaceholder={setAddPlaceholder}
          setCategoryFilter={setCategoryFilter}
          setPage={setPage}
        />
      )}
      {page === "Exams" && (
        <ExamsPage placed={placed} find={find} plan={plan} setActive={setActive} />
      )}
      {page === "Catalogue" && (
        <CataloguePage
          plan={plan}
          modules={modules}
          placed={placed}
          addTo={addTo}
          addPlaceholder={addPlaceholder}
          setAddTo={setAddTo}
          setAddPlaceholder={setAddPlaceholder}
          setCategoryFilter={setCategoryFilter}
          categoryFilter={categoryFilter}
          search={search}
          setSearch={setSearch}
          addModule={addModule}
          patch={patch}
        />
      )}
      {page === "Requirements" && (
        <RequirementsPage
          checks={checks}
          earned={earned}
          assigned={assigned}
          reserved={reserved}
          warnings={warnings}
        />
      )}
      {page === "Settings" && (
        <SettingsPage
          plan={plan}
          patch={patch}
          find={find}
          setPlan={setPlan}
          importFile={importFile}
        />
      )}
    </AppShell>
  );
}
