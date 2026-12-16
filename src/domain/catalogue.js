import handbook from "../data/handbook.json" with { type: "json" };

export const HANDBOOK_VERSION = "2026-09-10";
export const RULESET_VERSION = "spo-2022-r1";
export const handbookLink = (page = 1) => `/handbook-2026.pdf#page=${page}`;
export const recommended = {
  "M-INFO-106111": 6,
  "M-INFO-101170": 1,
  "M-INFO-100030": 2,
  "M-INFO-101172": 3,
  "M-INFO-101174": 1,
  "M-INFO-101175": 2,
  "M-INFO-101176": 3,
  "M-INFO-101177": 3,
  "M-INFO-101178": 4,
  "M-INFO-106015": 4,
  "M-INFO-101179": 5,
  "M-INFO-106014": 5,
  "M-INFO-101180": 2,
  "M-MATH-101308": 3,
  "M-MATH-101305": 1,
  "M-MATH-101306": 1,
  "M-MATH-101307": 1,
  "M-MATH-101309": 1,
  "M-INFO-101225": 3,
  "M-INFO-101181": 4,
};
const workloads = {
  "M-INFO-101180": [
    ["Digitaltechnik und Entwurfsverfahren", 6],
    ["Rechnerorganisation", 6],
  ],
  "M-MATH-101305": [
    ["Höhere Mathematik 1", 9],
    ["Höhere Mathematik 2", 6],
  ],
  "M-MATH-101308": [
    ["Wahrscheinlichkeitstheorie und Statistik", 4.5],
    ["Numerische Mathematik", 4.5],
  ],
  "M-MATH-101306": [
    ["Analysis 1", 9],
    ["Analysis 2", 9],
  ],
  "M-MATH-101307": [
    ["Lineare Algebra I für Informatik", 9],
    ["Lineare Algebra II für Informatik", 5],
  ],
  "M-MATH-101309": [
    ["Lineare Algebra 1", 9],
    ["Lineare Algebra 2", 9],
  ],
};
export const catalogue = handbook.map((m) => ({
  ...m,
  suggested: recommended[m.id],
  independentTeachingParts: m.id === "M-INFO-101180",
  workload: workloads[m.id]?.map(([label, lp], offset) => ({ label, lp, offset })),
  required:
    (!m.category.startsWith("Ergänzungsfach") && m.groups.includes("Pflichtbestandteile")) ||
    m.id === "M-INFO-101225",
  core: m.groups.some((g) => g.startsWith("Stammmodule (")),
  elective:
    m.groups.some((g) => g.startsWith("Wahlmodule (")) && m.category === "Wahlbereich Informatik",
  seminar: m.category === "Wahlbereich Informatik" && /seminar|praktikum/i.test(m.name),
  source: "handbook",
}));
export const requiredIds = catalogue.filter((m) => m.required).map((m) => m.id);
