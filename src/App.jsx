import React, { useState } from "react";
import {
  catalogue,
  migratePlan,
  matchesReservationSlot,
  selectionIssue,
  requiredIds,
  ensureSupplementaryReservation,
} from "./domain/index.js";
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
    const m = find(id);
    if (!m) {
      setNotice("This module is no longer available in the catalogue.");
      return;
    }
    const h =
      plan.placeholders.find((p) => p.id === addPlaceholder) ||
      (m.category.startsWith("Ergänzungsfach")
        ? plan.placeholders.find(
            (placeholder) => placeholder.category === "Ergänzungsfach" && !placeholder.courseSlot,
          )
        : undefined);
    if (h) {
      if (!matchesReservationSlot(m, h)) {
        setNotice(
          h.courseSlot
            ? `Choose a ${h.lp}-LP module matching this course slot.`
            : "Choose a module matching this placeholder, or clear the placeholder selection to add it separately.",
        );
        return;
      }
    }
    patch((p) => {
      p.placements.push({ id: crypto.randomUUID(), moduleId: id, semester: sem });
      if (h) {
        const target = p.placeholders.find((x) => x.id === h.id);
        if (target.category === "Ergänzungsfach" && !target.courseSlot)
          return ensureSupplementaryReservation(p, sem, target.id);
        target.lp = Math.max(0, target.lp - m.lp);
        if (!target.lp) p.placeholders = p.placeholders.filter((x) => x.id !== h.id);
      }
      if (m.category.startsWith("Ergänzungsfach")) return ensureSupplementaryReservation(p, sem);
      return p;
    });
    if (!h || m.lp >= h.lp) {
      setAddTo(null);
      setAddPlaceholder(null);
      setCategoryFilter("");
      if (h) setPage("Study Plan");
    } else {
      setSearch("");
      if (h.category === "Ergänzungsfach") setCategoryFilter(m.category);
    }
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
      setPage={(next) => {
        setAddPlaceholder(null);
        setAddTo(null);
        setCategoryFilter("");
        setSearch("");
        setPage(next);
      }}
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
            managingExams={page === "Exams"}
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
          setSearch={setSearch}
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
