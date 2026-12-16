import ModuleCompletion from "./ModuleCompletion.jsx";
import React, { useState } from "react";
import { GripVertical, Plus, ArrowUpRight, Undo2, Trash2 } from "lucide-react";
import {
  allModules,
  semesterPlacements,
  semesterLP,
  placementWorkload,
  semesterName,
  modulePassed,
  completionPartPassed,
  canSplitCourseReservations,
  splitCourseReservations,
} from "../domain/index.js";
import {
  roadmapColumns,
  roadmapArea,
  placeholderArea,
  moveRoadmapItem,
} from "../domain/roadmap.js";
export default function StudyGrid({
  plan,
  onChange,
  onOpenModule,
  onChooseModule,
  onAddModule,
  onAddPlaceholder,
  onRemovePlaceholder,
}) {
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(null);
  const [message, setMessage] = useState("");
  const [lastMove, setLastMove] = useState(null);
  const modules = allModules(plan),
    find = (id) => modules.find((m) => m.id === id);
  const custom =
    plan.placements.some((p) => roadmapArea(find(p.moduleId)) === "custom") ||
    plan.placeholders.some((p) => placeholderArea(p) === "custom");
  const columns = custom
    ? [
        ...roadmapColumns,
        {
          id: "custom",
          label: "Custom modules",
          credits: "Unverified",
          category: "Custom / unverified",
        },
      ]
    : roadmapColumns;
  const semesters = Array.from({ length: plan.semesters }, (_, i) => i + 1);
  const showRemainingSupplementSlots =
    canSplitCourseReservations(plan, "supplement") &&
    !plan.placeholders.some((placeholder) => placeholder.category === "Ergänzungsfach");
  const clearDrag = () => {
    setDragged(null);
    setOver(null);
  };
  const splitSlots = (type) => {
    try {
      onChange(splitCourseReservations(plan, type));
      setMessage(
        type === "supplement"
          ? "Remaining Ergänzungsfach slots created; matching selected modules are counted."
          : "Remaining Wahlbereich slots created; matching selected modules are counted.",
      );
    } catch (error) {
      setMessage(error.message);
    }
  };
  const moveSemester = (row, item) =>
    item.partIndex === undefined
      ? row.semester
      : placementWorkload(row, find(row.moduleId))[item.partIndex].semester;
  const move = (item, semester) => {
    try {
      const key = item.kind === "module" ? "placements" : "placeholders";
      const row = plan[key].find((p) => p.id === item.id);
      if (!row) throw Error("This item is no longer in the plan.");
      const previous = moveSemester(row, item),
        next = moveRoadmapItem(plan, { ...item, semester });
      const updated = next[key].find((p) => p.id === item.id);
      if (previous === moveSemester(updated, item)) {
        clearDrag();
        return;
      }
      onChange(next);
      setLastMove({
        kind: item.kind,
        id: item.id,
        from: previous,
        to: moveSemester(updated, item),
        partIndex: item.partIndex,
        name: item.name,
      });
      setMessage(
        `${item.name} moved to semester ${semester}.${item.multi ? " All teaching parts moved together." : ""}${next.semesters > plan.semesters ? " The plan was extended to fit the full module." : ""}`,
      );
    } catch (error) {
      setMessage(error.message);
    }
    clearDrag();
  };
  const undo = () => {
    if (!lastMove) return;
    const key = lastMove.kind === "module" ? "placements" : "placeholders";
    const row = plan[key].find((p) => p.id === lastMove.id);
    if (!row || moveSemester(row, lastMove) !== lastMove.to) {
      setMessage(
        "This item has changed since the move. Use its Move control to choose a semester.",
      );
      setLastMove(null);
      return;
    }
    try {
      onChange(
        moveRoadmapItem(plan, {
          kind: lastMove.kind,
          id: lastMove.id,
          semester: lastMove.from,
          partIndex: lastMove.partIndex,
        }),
      );
      setMessage(`Move undone for ${lastMove.name}.`);
      setLastMove(null);
    } catch (error) {
      setMessage(error.message);
    }
  };
  const startDrag = (event, item) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", item.id);
    setDragged(item);
    setMessage("");
  };
  const allowed = (area) =>
    !!dragged &&
    (dragged.area === area ||
      (dragged.area === "thesis" && ["theory", "software", "math", "technical"].includes(area)) ||
      (area === "foundation" &&
        ["theory", "software", "math", "technical", "thesis"].includes(dragged.area)));
  const targetProps = (semester, area) => ({
    onDragOver: (event) => {
      if (allowed(area)) {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOver(`${semester}-${area}`);
      } else {
        event.dataTransfer.dropEffect = "none";
      }
    },
    onDrop: (event) => {
      event.preventDefault();
      if (allowed(area)) move(dragged, semester);
      else clearDrag();
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOver(null);
    },
  });
  const card = (row) => {
    const m = find(row.moduleId);
    if (!m) return null;
    const area = roadmapArea(m),
      offset = row.displaySemester - row.semester,
      combined = m.combineTeachingParts,
      workload = placementWorkload(row, m);
    const plannedLp = combined
      ? workload
          .filter((part) => part.semester === row.displaySemester)
          .reduce((total, part) => total + part.lp, 0)
      : row.plannedLp;
    const item = {
      kind: "module",
      id: row.id,
      area,
      offset,
      name: combined ? m.name : row.partLabel || m.name,
      partIndex: m.independentTeachingParts && !combined ? row.partIndex : undefined,
      multi: !!m.workload && (!m.independentTeachingParts || combined),
    };
    const completionPart =
      m.independentCompletionParts && !combined ? workload[row.partIndex] : null;
    const passed = completionPart
      ? completionPartPassed(plan, m.id, completionPart)
      : modulePassed(plan, m.id);
    return (
      <article
        key={`${row.id}-${row.partIndex ?? 0}`}
        className={`grid-module area-${area}${passed ? " is-passed" : ""}${dragged?.id === row.id ? " is-dragged" : ""}`}
        draggable
        onDragStart={(e) => startDrag(e, item)}
        onDragEnd={clearDrag}
      >
        <div className="grid-card-top">
          <span className="grid-drag-hint" title="Drag to another semester">
            <GripVertical size={15} />
          </span>
          <span>
            {row.continuation
              ? "Continued module"
              : m.required
                ? "Compulsory"
                : m.core
                  ? "Stammmodul"
                  : "Selected module"}
          </span>
        </div>
        <button className="grid-module-title" onClick={() => onOpenModule(row)} draggable={false}>
          {combined ? m.name : row.partLabel || m.name}
          <ArrowUpRight size={13} />
        </button>
        {!combined && row.partLabel && <span className="grid-module-parent">{m.name}</span>}
        <div className="grid-card-bottom">
          <strong>
            {plannedLp} LP
            {!combined && m.workload && <small> / {m.lp} total</small>}
            {combined && <small> / {m.lp} total</small>}
          </strong>
          {combined ? (
            <div className="grid-combined-moves">
              {workload.map((part, partIndex) => (
                <label className="grid-move-label" key={partIndex}>
                  <span>
                    Move{" "}
                    {part.label === "Digitaltechnik und Entwurfsverfahren"
                      ? "TI"
                      : part.label.split(" ")[0]}
                  </span>
                  <select
                    draggable={false}
                    aria-label={`Move ${part.label} to semester`}
                    value={part.semester}
                    onChange={(e) =>
                      move(
                        { ...item, name: part.label, partIndex, multi: false },
                        Number(e.target.value),
                      )
                    }
                  >
                    {semesters.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          ) : (
            <label className="grid-move-label">
              <span>Move</span>
              <select
                draggable={false}
                aria-label={`Move ${item.name} to semester`}
                value={row.displaySemester}
                onChange={(e) => move(item, Number(e.target.value))}
              >
                {semesters.map((n) => (
                  <option
                    key={n}
                    value={n}
                    disabled={!m.independentTeachingParts && n - offset < 1}
                  >
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <ModuleCompletion
          plan={plan}
          module={m}
          onChange={onChange}
          partIndex={m.independentCompletionParts && !combined ? row.partIndex : undefined}
        />
      </article>
    );
  };
  const placeholder = (row) => {
    const area = placeholderArea(row),
      item = { kind: "placeholder", id: row.id, area, offset: 0, name: row.category };
    return (
      <article
        key={row.id}
        className={`grid-placeholder area-${area}${dragged?.id === row.id ? " is-dragged" : ""}`}
        draggable
        onDragStart={(e) => startDrag(e, item)}
        onDragEnd={clearDrag}
      >
        <div className="grid-card-top">
          <GripVertical size={15} />
          <span>Reserved · choose a module</span>
          <button
            className="grid-remove-placeholder"
            aria-label={`Remove ${row.category} placeholder from semester ${row.semester}`}
            title="Remove placeholder"
            onClick={() => onRemovePlaceholder(row.id)}
          >
            <Trash2 size={12} />
          </button>
        </div>
        <strong>
          {row.category}
          {row.courseSlot && " · Course slot"}
        </strong>
        <div className="grid-card-bottom">
          <strong>{row.lp} LP</strong>
          <label className="grid-move-label">
            <span>Move</span>
            <select
              draggable={false}
              aria-label={`Move ${row.category} placeholder from semester ${row.semester}`}
              value={row.semester}
              onChange={(e) => move(item, Number(e.target.value))}
            >
              {semesters.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="grid-choose" onClick={() => onChooseModule(row)}>
          Choose module <Plus size={13} />
        </button>
      </article>
    );
  };
  const cell = (semester, col, rows, placeholders, rowSpan) => {
    const content = rows
        .filter((row) => roadmapArea(find(row.moduleId)) === col.id)
        .filter((row, _, candidates) => {
          const module = find(row.moduleId);
          return (
            !module?.combineTeachingParts ||
            (!row.continuation &&
              !candidates.some(
                (other) =>
                  other.id === row.id && !other.continuation && other.partIndex < row.partIndex,
              ))
          );
        }),
      reserved = placeholders.filter((row) => placeholderArea(row) === col.id);
    const target = `${semester}-${col.id}`,
      canDrop = allowed(col.id);
    return (
      <td
        key={col.id}
        rowSpan={rowSpan}
        data-label={col.label}
        className={`grid-cell area-${col.id}${!content.length && !reserved.length ? " is-empty" : ""}${dragged ? (canDrop ? " can-drop" : " no-drop") : ""}${over === target ? " drop-over" : ""}`}
        {...targetProps(semester, col.id)}
      >
        <div className="grid-cell-content">
          {content.map(card)}
          {reserved.map(placeholder)}
          {!content.length && !reserved.length && (
            <span className="grid-empty">{dragged && canDrop ? "Drop here" : "—"}</span>
          )}
        </div>
      </td>
    );
  };
  return (
    <section className="study-grid-view" aria-labelledby="study-grid-title">
      <div className="grid-toolbar">
        <div>
          <h2 id="study-grid-title">Your study roadmap</h2>
          <p id="grid-help">
            Drag modules up or down to change semester, or use Move. Subject areas stay fixed.
          </p>
        </div>
        <button
          className="outline"
          onClick={() => onChange({ ...plan, semesters: plan.semesters + 1 })}
          disabled={plan.semesters >= 30}
        >
          <Plus size={16} /> Add semester
        </button>
      </div>
      <details className="panel grid-slot-templates" open={showRemainingSupplementSlots}>
        <summary>Optional course-slot layouts</summary>
        <p>
          Fill each slot with one matching handbook module. The selected module then provides its
          own exam history and completion status.
        </p>
        <div className="grid-slot-template-actions">
          <button
            className="outline"
            disabled={!canSplitCourseReservations(plan, "supplement")}
            onClick={() => splitSlots("supplement")}
          >
            Ergänzungsfach: 6 / 6 / 9 LP
          </button>
          <button
            className="outline"
            disabled={!canSplitCourseReservations(plan, "elective")}
            onClick={() => splitSlots("elective")}
          >
            Wahlbereich: 3 / 6 / 6 / 4 / 6 LP
          </button>
        </div>
        <small>
          The 3-LP Proseminar and any matching selected modules are counted already. The layout
          includes the 6-LP Stammmodul slot.
        </small>
      </details>
      <div className="grid-feedback" aria-live="polite" role="status">
        <span>
          {message ||
            "Move split teaching parts separately where supported. Parts still count toward their handbook module."}
        </span>
        {lastMove && (
          <button className="text-button" onClick={undo}>
            <Undo2 size={14} /> Undo move
          </button>
        )}
      </div>
      <div
        className="study-grid-frame"
        role="region"
        aria-label="Semester and subject table"
        aria-describedby="grid-help"
        tabIndex={0}
      >
        <table className="study-grid">
          <caption className="sr-only">
            SPO 2022 study plan. Rows are semesters; columns are subject areas. Each module has a
            Move semester control.
          </caption>
          <colgroup>
            <col className="grid-semester-col" />
          </colgroup>
          <colgroup>
            {columns.slice(0, 4).map((c) => (
              <col key={c.id} />
            ))}
          </colgroup>
          <colgroup>
            {columns.slice(4).map((c) => (
              <col key={c.id} />
            ))}
          </colgroup>
          <thead>
            <tr className="grid-super-head">
              <th scope="col" rowSpan={2} className="grid-semester-heading">
                Semester
              </th>
              <th colSpan={4} scope="colgroup">
                Grundlagenstudium
              </th>
              {columns.slice(4).map((c) => (
                <th key={c.id} scope="col" rowSpan={2} className={`area-${c.id}`}>
                  <span lang="de">{c.label}</span>
                  <small>{c.credits}</small>
                </th>
              ))}
            </tr>
            <tr className="grid-subject-head">
              {columns.slice(0, 4).map((c) => (
                <th key={c.id} scope="col" className={`area-${c.id}`}>
                  <span lang="de">{c.label}</span>
                  <small>{c.credits}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {semesters.map((n) => {
              const rows = semesterPlacements(plan, n),
                ph = plan.placeholders.filter((p) => p.semester === n),
                thesis = rows.filter((r) => roadmapArea(find(r.moduleId)) === "thesis");
              const onlyThesis =
                thesis.length > 0 &&
                !rows.some((r) =>
                  ["theory", "software", "math", "technical"].includes(
                    roadmapArea(find(r.moduleId)),
                  ),
                ) &&
                !ph.some((p) =>
                  ["theory", "software", "math", "technical"].includes(placeholderArea(p)),
                );
              const extraThesis = thesis.length > 0 && !onlyThesis,
                rowSpan = extraThesis ? 2 : void 0;
              return (
                <React.Fragment key={n}>
                  <tr className={n === plan.currentSemester ? "grid-current-row" : ""}>
                    <th scope="row" rowSpan={rowSpan} className="grid-semester">
                      <span className="grid-semester-number">{String(n).padStart(2, "0")}</span>
                      <span>{semesterName(plan, n)}</span>
                      <strong>{semesterLP(plan, n)} LP</strong>
                      {n === plan.currentSemester && <small>Current</small>}
                      <div className="grid-row-actions">
                        <button
                          title={`Add module to semester ${n}`}
                          aria-label={`Add module to semester ${n}`}
                          onClick={() => onAddModule(n)}
                        >
                          <Plus size={14} /> Module
                        </button>
                        <button
                          title={`Reserve credits in semester ${n}`}
                          aria-label={`Reserve credits in semester ${n}`}
                          onClick={() => onAddPlaceholder(n)}
                        >
                          Reserve LP
                        </button>
                      </div>
                    </th>
                    {onlyThesis ? (
                      <td
                        colSpan={4}
                        data-label="Bachelorarbeit"
                        className={`grid-cell grid-thesis-cell${allowed("foundation") ? " can-drop" : ""}${over === `${n}-foundation` ? " drop-over" : ""}`}
                        {...targetProps(n, "foundation")}
                      >
                        {thesis.map(card)}
                      </td>
                    ) : (
                      columns.slice(0, 4).map((c) => cell(n, c, rows, ph))
                    )}
                    {columns.slice(4).map((c) => cell(n, c, rows, ph, rowSpan))}
                  </tr>
                  {extraThesis && (
                    <tr className="grid-thesis-row">
                      <td
                        colSpan={4}
                        data-label="Bachelorarbeit"
                        className={`grid-cell grid-thesis-cell${allowed("thesis") ? " can-drop" : ""}${over === `${n}-thesis` ? " drop-over" : ""}`}
                        {...targetProps(n, "thesis")}
                      >
                        {thesis.map(card)}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="grid-mobile-hint">Use Move to choose a semester, or drag a module.</p>
    </section>
  );
}
