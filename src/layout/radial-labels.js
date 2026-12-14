import { roundCoordinate } from "./coordinates.js";

// Labels around a circle or ring (cycles, hubs, orbits), placed clear of discs.

// Labels within this many degrees of the top or bottom of a circle sit centered above or below their point; the rest
// sit beside it, left-aligned on the right half of the circle and right-aligned on the left half, centered on its height.
const CENTERED_SPAN = 15;
const PUSH_STEP = 2;

export function radialBoxReach({ width, height, angle }) {
  if (![width, height, angle].every(Number.isFinite) || width < 0 || height < 0) throw new RangeError("radialBoxReach needs finite nonnegative dimensions and a finite angle");
  const radians = (angle % 360) * Math.PI / 180;
  return Math.abs(Math.sin(radians)) * (width / 2) + Math.abs(Math.cos(radians)) * (height / 2);
}

function radialSide(angle) {
  const turn = ((angle % 360) + 360) % 360;
  if (turn <= CENTERED_SPAN || turn >= 360 - CENTERED_SPAN) return "top";
  if (Math.abs(turn - 180) <= CENTERED_SPAN) return "bottom";
  return turn < 180 ? "right" : "left";
}

const SIDES = Object.freeze({
  top: Object.freeze({ anchor: "middle", dx: 0, dy: -1 }),
  bottom: Object.freeze({ anchor: "middle", dx: 0, dy: 1 }),
  right: Object.freeze({ anchor: "start", dx: 1, dy: 0 }),
  left: Object.freeze({ anchor: "end", dx: -1, dy: 0 }),
});

// The box of a width × height label reach away from the point x, y on its side; textX is where its lines anchor.
function labelBox({ x, y, side, reach, width, height }) {
  const { anchor, dx, dy } = SIDES[side];
  const textX = roundCoordinate(x + dx * reach);
  const left = roundCoordinate(anchor === "start" ? textX : anchor === "end" ? textX - width : textX - width / 2);
  const top = roundCoordinate(dy < 0 ? y - reach - height : dy > 0 ? y + reach : y - height / 2);
  return { side, anchor, textX, left, top, right: roundCoordinate(left + width), bottom: roundCoordinate(top + height) };
}

function distanceToBox(box, x, y) {
  return Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
}

// Places the label of the point x, y at angle on a circle at the first reach, from offset outward, where its box clears
// every disc ({ x, y, radius }): the ring's disc keeps it outside the ring, the nodes' discs keep it off the badges.
export function placeRadialLabel({ x, y, angle, offset, width, height, discs }) {
  const side = radialSide(angle);
  for (let reach = offset; ; reach += PUSH_STEP) {
    const box = labelBox({ x, y, side, reach, width, height });
    if (discs.every((disc) => distanceToBox(box, disc.x, disc.y) >= disc.radius)) return box;
  }
}

// Whether two boxes ({ left, top, right, bottom }) come closer than gap.
export function boxesOverlap(first, second, gap = 0) {
  return first.left < second.right + gap && second.left < first.right + gap && first.top < second.bottom + gap && second.top < first.bottom + gap;
}

// Whether any two of the boxes come closer than gap, the test a radial layout grows its ring against.
export function anyBoxesOverlap(boxes, gap = 0) {
  return boxes.some((box, index) => boxes.slice(index + 1).some((other) => boxesOverlap(box, other, gap)));
}

// The smallest box around every label and disc, for sizing a body.
export function radialBounds(boxes, discs) {
  return {
    left: Math.min(...boxes.map((box) => box.left), ...discs.map((disc) => disc.x - disc.radius)),
    top: Math.min(...boxes.map((box) => box.top), ...discs.map((disc) => disc.y - disc.radius)),
    right: Math.max(...boxes.map((box) => box.right), ...discs.map((disc) => disc.x + disc.radius)),
    bottom: Math.max(...boxes.map((box) => box.bottom), ...discs.map((disc) => disc.y + disc.radius)),
  };
}
