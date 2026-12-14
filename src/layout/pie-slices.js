import { sharesOf } from "./amount-shares.js";
import { roundCoordinate } from "./coordinates.js";
import { spreadLabels } from "./label-stacks.js";
import { pointOnCircle } from "./radial.js";

// The slices of one whole: each value's share and its angles, clockwise from start (degrees from 12 o'clock), in the
// values' order. The last slice ends exactly one turn after the first begins.
export function pieSlices(values, { start = 0 } = {}) {
  const shares = sharesOf(values);
  let turned = 0;
  return shares.map((share, index) => {
    const from = start + turned * 360;
    turned = index === shares.length - 1 ? 1 : turned + share;
    const to = start + turned * 360;
    return { share, start: from, end: to, middle: (from + to) / 2 };
  });
}

// Places one label block ({ width, height }) per slice in a column on the side of the circle its slice faces, as near
// its slice's height as the gap between labels allows, between top and bottom. Each callout has its side (-1 left,
// 1 right), the anchor on the circle at radius, the bend where its leader turns level, and the label's x (the edge
// nearest the circle) and top y.
export function pieCallouts(slices, blocks, { cx, cy, radius, reach, gap, top = -Infinity, bottom = Infinity }) {
  const facing = slices.map(({ middle }) => ((((middle % 360) + 360) % 360) < 180 ? 1 : -1));
  const placed = [];
  for (const side of [-1, 1]) {
    const members = slices.map((_, index) => index).filter((index) => facing[index] === side);
    const stacked = spreadLabels(members.map((index) => ({
      center: pointOnCircle({ cx, cy, radius: radius + reach / 2, angle: slices[index].middle })[1], height: blocks[index].height,
    })), { top: Number.isFinite(top) ? top : -1e6, bottom, gap });
    members.forEach((index, position) => {
      const y = stacked[position], center = roundCoordinate(y + blocks[index].height / 2);
      placed[index] = {
        side, y, center,
        anchor: pointOnCircle({ cx, cy, radius, angle: slices[index].middle }),
        bend: [roundCoordinate(cx + side * (radius + reach)), center],
        x: roundCoordinate(cx + side * (radius + reach + gap)),
      };
    });
  }
  return placed;
}
