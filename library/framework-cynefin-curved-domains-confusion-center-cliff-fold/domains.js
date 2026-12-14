// Cynefin's fixed domains (Snowden & Boone, HBR 2007, with the Cynefin Company's later names: Clear for Simple/Obvious,
// Confusion for Disorder) and the practice each prescribes. column/row place a domain in the field; ordered domains sit
// on the right. depth orders the tint from most to least constrained.
export const CYNEFIN_DOMAINS = Object.freeze([
  { kind: "complex", label: "Complex", practice: "Probe · sense · respond", column: 0, row: 0, depth: 2 },
  { kind: "complicated", label: "Complicated", practice: "Sense · analyze · respond", column: 1, row: 0, depth: 1 },
  { kind: "chaotic", label: "Chaotic", practice: "Act · sense · respond", column: 0, row: 1, depth: 3 },
  { kind: "clear", label: "Clear", practice: "Sense · categorize · respond", column: 1, row: 1, depth: 0 },
].map(Object.freeze));

export const CONFUSION = Object.freeze({ kind: "confusion", label: "Confusion" });

export const CYNEFIN_KINDS = Object.freeze([...CYNEFIN_DOMAINS.map(({ kind }) => kind), CONFUSION.kind]);
