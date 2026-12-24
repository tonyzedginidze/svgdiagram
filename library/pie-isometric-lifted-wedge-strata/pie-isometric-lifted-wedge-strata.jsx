import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, floorCirclePoint, isometricProjection, measureLines,
  pieSlices, rampColors, readableInk, ringSectorFaces, ringSectorPaintOrder, roundCoordinate, seriesColors, shareTexts, spreadLabels,
  styleGeometry, styleText, sumAmounts, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The share of the whole the drawn-out wedge may take: narrower and its wall cannot show the layers, wider and it hides
// the disc behind it.
export const FOCUS_SHARE = Object.freeze({ min: 0.1, max: 0.45 });
// The disc: page pixels per grid unit, its thickness, how far the wedge is drawn out along its middle (grid units), and
// how tall the wedge's column stands.
const DISC = Object.freeze({ unit: 116, thickness: 22, draw: 0.52, column: 104, label: 0.9, samples: 48 });
const CALLOUT = Object.freeze({ gap: 26, bend: 12, between: 9, maxWidth: 156, cap: 350, dot: 2.6, inkGutter: 8 });

export function layoutLiftedWedge({ segments, breakdownOf, breakdown, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const values = segments.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total, ...breakdown.map(({ value }) => value)], { prefix, suffix }, localize.language);
  const shares = shareTexts(values, localize.language), focusIndex = segments.findIndex(({ label }) => label === breakdownOf);
  // The disc turns so the wedge faces the viewer: floor angle 180 is the front of the floor.
  const unturned = pieSlices(values);
  const slices = pieSlices(values, { start: 180 - unturned[focusIndex].middle });
  const focus = slices[focusIndex], focusValue = values[focusIndex];
  const title = (label, description, eyebrow) => wrapTitleBlock({ title: label, description, eyebrow }, { measureText, style: styleText(options), maxWidth: CALLOUT.maxWidth, wordCap: CALLOUT.cap });

  const build = (project) => {
    const others = slices.map((slice, index) => ({ index, startAngle: slice.start, endAngle: slice.end })).filter(({ index }) => index !== focusIndex);
    const disc = ringSectorPaintOrder(others).map((sector) => ({
      index: sector.index, faces: ringSectorFaces(project, [0, 0, 0], 0, 1, sector.startAngle, sector.endAngle, DISC.thickness),
      anchor: project([...floorCirclePoint([0, 0], DISC.label, slices[sector.index].middle), DISC.thickness]),
    }));
    const center = floorCirclePoint([0, 0], DISC.draw, 180);
    // Layers stack from the floor up, so the first supplied sub-part is the top layer.
    let floor = 0;
    const layers = [...breakdown].reverse().map((part, position) => {
      const rise = (part.value / focusValue) * DISC.column, base = floor;
      floor += rise;
      return {
        position: breakdown.length - 1 - position, faces: ringSectorFaces(project, [...center, base], 0, 1, focus.start, focus.end, rise),
        anchor: project([...floorCirclePoint(center, 1, focus.start), base + rise / 2]),
      };
    });
    const crown = project([...floorCirclePoint(center, 1, focus.end), DISC.column]);
    const footprint = Array.from({ length: DISC.samples }, (_, index) => project([...floorCirclePoint([0, 0], 1.035, (index * 360) / DISC.samples), 0]));
    return { disc, layers, crown, footprint };
  };
  const flat = build(isometricProjection({ x: 0, y: 0, unitX: DISC.unit, unitZ: 1 }));
  const points = [...flat.disc, ...flat.layers].filter(({ faces }) => faces).flatMap(({ faces }) => [faces.top, ...faces.sides.map((side) => side.points)].flat()).concat(flat.footprint);
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const solidLeft = Math.min(...xs), solidRight = Math.max(...xs), solidTop = Math.min(...ys), solidBottom = Math.max(...ys);

  // Every callout: the disc's slices beside the disc on the side they lie, the wedge's own caption on its left, and its
  // layers in a column on its right.
  const entries = [
    ...flat.disc.map(({ index, anchor }) => ({ kind: "slice", index, anchor, side: anchor[0] < 0 ? -1 : 1, block: title(segments[index].label, `${format(values[index])} · ${shares[index]}`) })),
    { kind: "focus", index: focusIndex, anchor: flat.crown, side: -1, block: title(breakdownOf, `${format(focusValue)} · ${shares[focusIndex]}`, localize("Broken out")) },
    ...flat.layers.map(({ position, anchor }) => ({ kind: "layer", index: position, anchor, side: 1, block: title(breakdown[position].label, format(breakdown[position].value)) })),
  ];
  const widths = { [-1]: Math.max(0, ...entries.filter(({ side }) => side < 0).map(({ block }) => block.width)), 1: Math.max(0, ...entries.filter(({ side }) => side > 0).map(({ block }) => block.width)) };
  const shiftX = roundCoordinate(-solidLeft + widths[-1] + CALLOUT.gap + CALLOUT.inkGutter + 2);
  const columnX = { [-1]: roundCoordinate(widths[-1] + CALLOUT.inkGutter), 1: roundCoordinate(solidRight + shiftX + CALLOUT.gap) };
  const stackHeight = Math.max(...[-1, 1].map((side) => entries.filter((entry) => entry.side === side).reduce((sum, { block }) => sum + block.height + CALLOUT.between, -CALLOUT.between)));
  const note = measureLines([localize("Layer thickness shows each sub-part's share of the wedge")], { measureText, style: TYPE_SCALE.small });
  const bodyHeight = Math.max(solidBottom - solidTop + 4, stackHeight);
  const shiftY = roundCoordinate(-solidTop + 2 + (bodyHeight - (solidBottom - solidTop + 4)) / 2);
  const placed = [];
  for (const side of [-1, 1]) {
    const members = entries.filter((entry) => entry.side === side);
    const tops = spreadLabels(members.map(({ anchor, block }) => ({ center: anchor[1] + shiftY, height: block.height })), { top: 0, bottom: bodyHeight, gap: CALLOUT.between });
    members.forEach((entry, position) => placed.push({
      ...entry, anchor: [roundCoordinate(entry.anchor[0] + shiftX), roundCoordinate(entry.anchor[1] + shiftY)], y: tops[position],
      center: roundCoordinate(tops[position] + entry.block.height / 2), x: columnX[side],
    }));
  }
  const solid = build(isometricProjection({ x: shiftX, y: shiftY, unitX: DISC.unit, unitZ: 1 }));
  return {
    disc: solid.disc, layers: solid.layers, footprint: solid.footprint, callouts: placed, focusIndex, note, noteY: roundCoordinate(bodyHeight + 10),
    width: evenCeil(Math.max(columnX[1] + widths[1], note.width) + CALLOUT.inkGutter), height: evenCeil(bodyHeight + 10 + note.height + 2),
  };
}

export function LiftedWedgeBody({ layout }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const count = layout.disc.length + 1;
  const fills = seriesColors(count, { palette: theme.options?.palette || colors.palette, theme });
  const strata = layout.layers.length > 1 ? rampColors(fills[layout.focusIndex], layout.layers.length, { faintest: 0.72, deepest: 0, theme }) : [fills[layout.focusIndex]];
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const leader = readableInk(colors.muted, colors.contrast, ground, 3);
  return <g>
    <SolidShadow kind="contact" points={layout.footprint} />
    {layout.disc.map(({ index, faces }) => faces && <StyleSolid key={index} faces={faces} color={fills[index]} treatment={paint} />)}
    {layout.layers.map(({ position, faces }) => faces && <StyleSolid key={position} faces={faces} color={strata[layout.layers.length - 1 - position]} treatment={paint} />)}
    {layout.callouts.map((callout, index) => {
      const { anchor, side, x, center } = callout, end = x - side * 6;
      return <g key={index}>
        <path d={`M${anchor[0]} ${anchor[1]}L${x - side * (CALLOUT.bend + 6)} ${center}H${end}`} fill="none" stroke={leader} strokeWidth={1} strokeLinejoin="round" />
        <circle cx={anchor[0]} cy={anchor[1]} r={CALLOUT.dot} fill={callout.kind === "slice" ? colors.surface : leader} stroke={leader} strokeWidth={1.2} />
        <TitleBlock titleBlock={callout.block} x={x} y={callout.y} anchor={side < 0 ? "end" : "start"} />
      </g>;
    })}
    <TextLines textLines={layout.note} x={0} y={layout.noteY} textColor={colors.muted} />
  </g>;
}
