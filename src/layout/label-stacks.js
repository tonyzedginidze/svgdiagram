import { roundCoordinate } from "./coordinates.js";

// Spreads blocks along one axis as close to their centers as the gap allows (least squares), starting no earlier than
// top and, when bottom is given, ending no later than it; top wins when the blocks cannot fit between the two.
export function spreadLabels(blocks, { top, bottom = Infinity, gap }) {
  const order = blocks
    .map((block, index) => index)
    .sort((a, b) => blocks[a].center - blocks[b].center);
  const groups = [],
    offsets = [];
  let offset = 0;
  for (const index of order) {
    offsets.push(offset);
    groups.push({
      sum: blocks[index].center - blocks[index].height / 2 - offset,
      count: 1,
    });
    offset += blocks[index].height + gap;
    while (
      groups.length > 1 &&
      groups.at(-2).sum / groups.at(-2).count >
        groups.at(-1).sum / groups.at(-1).count
    ) {
      const last = groups.pop();
      groups.at(-1).sum += last.sum;
      groups.at(-1).count += last.count;
    }
  }
  const latestStart = bottom - (offset - gap);
  const positions = groups.flatMap((group) =>
    Array(group.count).fill(Math.max(top, Math.min(latestStart, group.sum / group.count))),
  );
  const placed = [];
  order.forEach((index, position) => {
    placed[index] = roundCoordinate(positions[position] + offsets[position]);
  });
  return placed;
}
