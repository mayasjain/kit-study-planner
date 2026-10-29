import React from "react";
import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import Metric from "../components/Metric.jsx";
import { handbookLink } from "../domain/catalogue.js";

export default function RequirementsPage({ checks, earned, assigned, reserved, warnings }) {
  return (
    <>
      <div className="panel">
        <h2>SPO 2026 requirements</h2>
        <p>
          Degree rules use the SPO dated 20 May 2026 (§ 20), with module choices from the SPO 2026
          handbook. Reservations do not satisfy selection requirements; earned credits are tracked
          separately.
        </p>
        {checks.map((c) => (
          <div className="requirement-row" key={c.label}>
            {c.ok ? <CheckCircle2 size={18} className="green" /> : <Clock3 size={18} />}
            <div>
              <strong>{c.label}</strong>
              <p>
                {c.detail}{" "}
                <a href={c.url || handbookLink(c.page)} target="_blank" rel="noreferrer">
                  {c.reference || `Handbook p. ${c.page}`}
                </a>
              </p>
            </div>
            <span>{c.ok ? "Met" : "Review"}</span>
          </div>
        ))}
      </div>
      <div className="panel">
        <h2>Planning coverage</h2>
        <p>Planned workload includes selected modules and unfilled placeholders.</p>
        <div className="metrics inner">
          <Metric label="Earned" value={`${earned} LP`} />
          <Metric label="Assigned" value={`${assigned} LP`} />
          <Metric label="Reserved" value={`${reserved} LP`} />
        </div>
        <div className="progress">
          <div style={{ width: `${Math.min(100, ((assigned + reserved) / 180) * 100)}%` }} />
        </div>
        <p>
          {assigned + reserved} / 180 LP assigned or reserved. Placeholder LP are not earned
          credits.
        </p>
      </div>
      <div className="panel">
        <h2>Plan advisories</h2>
        {warnings.length ? (
          warnings.map((w, i) => (
            <div className="warning-row" key={i}>
              <AlertTriangle size={16} />
              {w.text}
            </div>
          ))
        ) : (
          <p>No planning advisories detected.</p>
        )}
      </div>
      <div className="callout">
        <AlertTriangle size={18} />
        <span>
          <b>Source discrepancy:</b> Page 11 describes LA 2 for Informatik as 6 LP; pages 15 and 111
          list 5 LP, used here. The handbook also states a 43 LP combined elective/supplementary
          cap, while SPO § 20 specifies the area ranges and at least 82 LP across mathematics,
          electives and the supplementary subject. This unresolved handbook statement is shown here
          instead of being enforced as a strict SPO rule. Registration order, subject combinations
          and individual exceptions still need review.
        </span>
      </div>
    </>
  );
}
