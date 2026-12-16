import React from "react";
import { AlertTriangle, CheckCircle2, Clock3 } from "lucide-react";
import Metric from "../components/Metric.jsx";
import { handbookLink } from "../domain/catalogue.js";

export default function RequirementsPage({ checks, earned, assigned, reserved, warnings }) {
  return (
    <>
      <div className="panel">
        <h2>SPO 2022 requirements</h2>
        <p>
          Checks use the SPO 2022 handbook dated 10 September 2026. Reserved credits count toward
          planning coverage only.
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
    </>
  );
}
