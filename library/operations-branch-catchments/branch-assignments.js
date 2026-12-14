import { decimalIntegerGrid } from "svgdiagram-ai/kit";

export function assignBranchIndexes(branches, locations) {
  const { values } = decimalIntegerGrid([...branches, ...locations].flatMap(({ x, y }) => [x, y]));
  const branchPositions = branches.map((_, i) => [values[i * 2], values[i * 2 + 1]]);
  return locations.map(({ label }, i) => {
    const position = (branches.length + i) * 2;
    const [x, y] = [values[position], values[position + 1]];
    const squared = branchPositions.map(([branchX, branchY]) => (x - branchX) ** 2n + (y - branchY) ** 2n);
    let closest = 0, tied = false;
    for (let candidate = 1; candidate < squared.length; candidate++) {
      if (squared[candidate] < squared[closest]) {
        closest = candidate;
        tied = false;
      } else if (squared[candidate] === squared[closest]) {
        tied = true;
      }
    }
    if (tied) throw new TypeError(`${label} has no unique nearest branch`);
    return closest;
  });
}
