import React from "react";
import { handbookLink } from "../domain/catalogue.js";

export default function ModuleReference({ module: m, expanded = false }) {
  if (m.source !== "handbook")
    return (
      <p className="reference-note">
        {m.source === "legacy"
          ? "Preserved from the illustrative catalogue. Review the original entry and recorded history before replacing it with a handbook module."
          : "Custom entry; excluded from handbook requirement checks."}
      </p>
    );
  return (
    <details className="module-reference" open={expanded || void 0}>
      <summary>Handbook details · {m.id}</summary>
      <div className="reference-body">
        <p>
          {m.offering} · {m.duration}
          {m.language ? ` · ${m.language}` : ""}
        </p>
        <a href={handbookLink(m.page)} target="_blank" rel="noreferrer">
          Open module entry · p. {m.page}
        </a>
        {m.workload && (
          <p>
            Teaching plan: {m.workload.map((w) => `${w.label} (${w.lp} LP)`).join(" → ")}. Move the
            module by changing its starting semester.
          </p>
        )}
        {m.id === "M-MATH-107702" && (
          <p>
            5 LP according to the module entry and degree table. The introductory text on p. 11
            instead states 6 LP.
          </p>
        )}
        {m.id === "M-INFO-107243" && (
          <p>First use permitted until 31 March 2027 in this handbook edition.</p>
        )}
        <h3>Assessment</h3>
        <p className="source-text">{m.assessment || "See the individual assessments below."}</p>
        {m.prerequisites && (
          <>
            <h3>Prerequisites</h3>
            <p className="source-text">{m.prerequisites}</p>
          </>
        )}
        {m.modeledPrerequisites && <p className="source-text">{m.modeledPrerequisites}</p>}
        <h3>Individual assessments / Teilleistungen</h3>
        <p>
          Some modules offer a choice of assessments. Follow the module entry when choosing which
          are required.
        </p>
        {m.components.map((c) => (
          <details key={c.id} className="component-reference">
            <summary>
              {c.name} · {c.lp} LP
            </summary>
            <p>
              {c.id} · {c.type}
            </p>
            <p className="source-text">{c.assessment}</p>
            {c.prerequisites && <p className="source-text">Prerequisites: {c.prerequisites}</p>}
            {c.modeledPrerequisites && <p className="source-text">{c.modeledPrerequisites}</p>}
            <a href={handbookLink(c.page)} target="_blank" rel="noreferrer">
              Assessment entry · p. {c.page}
            </a>
          </details>
        ))}
      </div>
    </details>
  );
}
