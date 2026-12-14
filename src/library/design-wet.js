// How strongly a published design impresses business viewers, from the weakest to the strongest. The owner marks it in
// the Lab; docs/designs.md says what each level means. A design without a mark is unrated.
export const DESIGN_WET_LEVELS = Object.freeze(["low", "medium", "high"]);

export function assertDesignWet(wet, owner) {
  if (!DESIGN_WET_LEVELS.includes(wet)) throw new TypeError(`${owner} has an invalid wet level, expected one of ${DESIGN_WET_LEVELS.join(", ")}; got ${JSON.stringify(wet)}`);
  return wet;
}
