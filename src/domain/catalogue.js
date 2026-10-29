import handbook from "../data/handbook.json" with { type: "json" };
export const HANDBOOK_VERSION = "2026-10-12";
export const RULESET_VERSION = "spo-2026-r2";
export const SPO_SOURCE = "https://publikationen.bibliothek.kit.edu/1000193883/182643268";
export const spoLink = (page = 1) => `${SPO_SOURCE}#page=${page}`;
export const handbookLink = (page = 1) => `/handbook-2026.pdf#page=${page}`;
export const recommended = {
  "M-INFO-107706": 1,
  "M-INFO-100030": 2,
  "M-INFO-107707": 3,
  "M-INFO-107736": 1,
  "M-INFO-107737": 2,
  "M-INFO-107795": 2,
  "M-INFO-107796": 3,
  "M-INFO-107797": 1,
  "M-INFO-107705": 3,
  "M-INFO-104921": 4,
  "M-INFO-103455": 4,
  "M-INFO-106014": 5,
  "M-INFO-106015": 4,
  "M-MATH-107704": 3,
  "M-MATH-107738": 2,
  "M-MATH-107701": 1,
  "M-MATH-107702": 2,
  "M-INFO-107713": 1,
  "M-INFO-107885": 6,
  "M-INFO-101181": 3,
  "M-MATH-101306": 1,
  "M-MATH-101309": 1,
};
const workloads = {
  "M-INFO-107797": [
    { offset: 0, lp: 6, label: "Digitaltechnik und Rechnerentwurf" },
    { offset: 1, lp: 5, label: "Rechnerorganisation" },
  ],
  "M-MATH-107738": [
    { offset: 0, lp: 9, label: "Höhere Mathematik 1" },
    { offset: 1, lp: 6, label: "Höhere Mathematik 2" },
  ],
  "M-MATH-107704": [
    { offset: 0, lp: 5, label: "Wahrscheinlichkeitstheorie und Statistik" },
    { offset: 1, lp: 5, label: "Grundlagen der Numerischen Mathematik" },
  ],
  "M-MATH-101306": [
    { offset: 0, lp: 9, label: "Analysis 1" },
    { offset: 1, lp: 9, label: "Analysis 2" },
  ],
  "M-MATH-101309": [
    { offset: 0, lp: 9, label: "Lineare Algebra 1" },
    { offset: 1, lp: 9, label: "Lineare Algebra 2" },
  ],
};
export const requiredIds = [
  "M-INFO-107706",
  "M-INFO-100030",
  "M-INFO-107707",
  "M-INFO-107736",
  "M-INFO-107737",
  "M-INFO-107795",
  "M-INFO-107796",
  "M-INFO-107797",
  "M-INFO-107705",
  "M-INFO-104921",
  "M-INFO-103455",
  "M-INFO-106014",
  "M-INFO-106015",
  "M-MATH-107704",
  "M-INFO-107713",
  "M-INFO-107885",
  "M-INFO-101181",
];
const coreIds = [
  "M-INFO-107201",
  "M-INFO-100856",
  "M-INFO-100799",
  "M-INFO-107166",
  "M-INFO-106998",
  "M-INFO-107169",
  "M-INFO-107676",
  "M-INFO-100818",
  "M-INFO-107162",
  "M-INFO-107235",
  "M-INFO-107243",
];
export const catalogue = handbook.map((m) => ({
  ...m,
  suggested: recommended[m.id],
  workload: workloads[m.id],
  required: requiredIds.includes(m.id),
  core: coreIds.includes(m.id),
  seminar: m.membership.includes("Seminare/ Praktika"),
  source: "handbook",
}));
