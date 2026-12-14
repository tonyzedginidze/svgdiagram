import { roundCoordinate } from "./coordinates.js";

const RIBBON = Object.freeze({ curve: 0.45 });

function curveSegment(x1, y1, x2, y2) {
  const controlOffset = roundCoordinate(x2 - x1) * RIBBON.curve;
  return `C ${x1 + controlOffset} ${y1}, ${x2 - controlOffset} ${y2}, ${x2} ${y2}`;
}

// One conserved band through ordered anchor spans. Only the schematic curve gap rounds; endpoints and thickness do not.
export function ribbonPath(anchors) {
  if (!Array.isArray(anchors) || anchors.length < 2) throw new TypeError("A ribbon needs at least two ordered anchors");
  for (const [index, anchor] of anchors.entries()) {
    if (!anchor || ![anchor.x, anchor.y, anchor.width, anchor.height, anchor.x + anchor.width, anchor.y + anchor.height].every(Number.isFinite) || anchor.width < 0 || anchor.height < 0) throw new TypeError("Ribbon anchors need finite positions and nonnegative widths and heights");
    if ((anchor.width > 0 && anchor.x + anchor.width === anchor.x) || (anchor.height > 0 && anchor.y + anchor.height === anchor.y)) throw new RangeError("A positive ribbon span cannot retain distinct endpoints at these coordinates");
    if (anchor.height !== anchors[0].height) throw new TypeError("A conserved ribbon must keep the same height at every anchor");
    if (index && anchor.x < anchors[index - 1].x + anchors[index - 1].width) throw new TypeError("Ribbon anchor spans must run left to right without overlap");
  }
  const first = anchors[0], last = anchors.at(-1);
  const commands = [`M ${first.x} ${first.y}`];
  if (first.width) commands.push(`L ${first.x + first.width} ${first.y}`);
  for (let index = 1; index < anchors.length; index++) {
    const before = anchors[index - 1], anchor = anchors[index];
    commands.push(curveSegment(before.x + before.width, before.y, anchor.x, anchor.y));
    if (anchor.width) commands.push(`L ${anchor.x + anchor.width} ${anchor.y}`);
  }
  commands.push(`L ${last.x + last.width} ${last.y + last.height}`);
  if (last.width) commands.push(`L ${last.x} ${last.y + last.height}`);
  for (let index = anchors.length - 2; index >= 0; index--) {
    const after = anchors[index + 1], anchor = anchors[index];
    commands.push(curveSegment(after.x, after.y + after.height, anchor.x + anchor.width, anchor.y + anchor.height));
    if (anchor.width) commands.push(`L ${anchor.x} ${anchor.y + anchor.height}`);
  }
  return [...commands, "Z"].join(" ");
}
