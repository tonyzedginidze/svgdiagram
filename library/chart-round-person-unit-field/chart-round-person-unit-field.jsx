import React from "react";
import {
  englishLabels,
  LegendItem,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  accentTint,
  amountFormatter,
  evenCeil,
  legendColumns,
  measureLegendItem,
  measureLines,
  rampColors,
  roundCoordinate,
  scopedId,
  styleText,
  sumAmounts,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// A standing person drawn at its final size: a round head over soft shoulders, two arms hanging apart from the torso,
// and two legs split at the crotch, every limb ending in a round cap so the silhouette stays even at slide size.
const FIGURE = Object.freeze({
  width: 12,
  height: 28,
  headRadius: 3.1,
  headY: 3.3,
  shoulderY: 7.2,
  shoulderRound: 2.6,
  armWidth: 2.2,
  armGap: 0.8,
  armpitDrop: 3,
  handY: 16.2,
  legGap: 0.9,
  crotchY: 17.6,
  crotchPeak: 16.8,
});
// The field: exactly one hundred figures in centered rows inside a disc. Gaps separate neighbours, rows fit inside the
// smallest circle that holds exactly the unit count, every row holds at least minRow figures, margin rings the figures.
const FIELD = Object.freeze({ units: 100, gapX: 5, gapY: 4, rowRange: [5, 16], minRow: 3, margin: 12 });
// The headline column left of the disc: the derived share, its label, then the count sentence.
const HEAD = Object.freeze({ maxWidth: 170, wordCap: Infinity, valueGap: 4, labelGap: 6 });
// The key right of the disc: part rows with notes, then the one-figure unit glyph and the reading-order note.
const KEY = Object.freeze({ maxWidth: 210, wordCap: Infinity, rowGap: 14, unitGap: 20, glyphGap: 10, noteGap: 8 });
// Panel padding and the gaps between headline, disc and key.
const PANEL = Object.freeze({ padding: 24, columnGap: 36 });
// Highlighted parts share one hue, deepest at the bottom of the level and lighter above it.
const RAMP = Object.freeze({ faintest: 0.45, deepest: 0 });

function personPath() {
  const f = FIGURE, right = f.width, center = f.width / 2;
  const torsoLeft = f.armWidth + f.armGap, torsoRight = right - torsoLeft;
  const armpitY = f.shoulderY + f.armpitDrop, handRadius = f.armWidth / 2;
  const legRight = center - f.legGap / 2, legLeft = center + f.legGap / 2;
  const footRadius = (legRight - torsoLeft) / 2, footY = f.height - footRadius;
  const head = `M${center - f.headRadius} ${f.headY}A${f.headRadius} ${f.headRadius} 0 1 1 ${center + f.headRadius} ${f.headY}A${f.headRadius} ${f.headRadius} 0 1 1 ${center - f.headRadius} ${f.headY}Z`;
  const body = [
    `M0 ${f.shoulderY + f.shoulderRound}`,
    `Q0 ${f.shoulderY} ${f.shoulderRound} ${f.shoulderY}`,
    `L${right - f.shoulderRound} ${f.shoulderY}`,
    `Q${right} ${f.shoulderY} ${right} ${f.shoulderY + f.shoulderRound}`,
    `L${right} ${f.handY}`,
    `A${handRadius} ${handRadius} 0 0 1 ${right - f.armWidth} ${f.handY}`,
    `L${right - f.armWidth} ${armpitY}`,
    `L${torsoRight} ${armpitY}`,
    `L${torsoRight} ${footY}`,
    `A${footRadius} ${footRadius} 0 0 1 ${legLeft} ${footY}`,
    `L${legLeft} ${f.crotchY}`,
    `Q${center} ${f.crotchPeak} ${legRight} ${f.crotchY}`,
    `L${legRight} ${footY}`,
    `A${footRadius} ${footRadius} 0 0 1 ${torsoLeft} ${footY}`,
    `L${torsoLeft} ${armpitY}`,
    `L${f.armWidth} ${armpitY}`,
    `L${f.armWidth} ${f.handY}`,
    `A${handRadius} ${handRadius} 0 0 1 0 ${f.handY}`,
    "Z",
  ].join("");
  return head + body;
}

// The smallest circle whose centered rows hold exactly `units` figures: for each row count, grow the radius through
// every width at which a row gains a figure until the rows hold the unit count, and keep the tightest exact fit.
function packDisc(units) {
  const pitchX = FIGURE.width + FIELD.gapX, pitchY = FIGURE.height + FIELD.gapY;
  let best = null;
  for (let rowCount = FIELD.rowRange[0]; rowCount <= FIELD.rowRange[1]; rowCount++) {
    const centers = Array.from({ length: rowCount }, (_, row) => (row - (rowCount - 1) / 2) * pitchY);
    const steps = centers.flatMap((center, row) => Array.from({ length: units }, (_, index) => ({
      row, count: index + 1,
      radius: Math.hypot(Math.abs(center) + FIGURE.height / 2, ((index + 1) * pitchX - FIELD.gapX) / 2),
    }))).sort((a, b) => a.radius - b.radius);
    const counts = new Array(rowCount).fill(0);
    for (let index = 0; index < steps.length;) {
      const radius = steps[index].radius;
      while (index < steps.length && steps[index].radius - radius < 1e-9) {
        counts[steps[index].row] = steps[index].count;
        index++;
      }
      const total = counts.reduce((sum, count) => sum + count, 0);
      if (total > units) break;
      if (total === units) {
        if (Math.min(...counts) >= FIELD.minRow && (!best || radius < best.radius)) best = { radius, counts: [...counts], centers };
        break;
      }
    }
  }
  if (!best) throw new Error(`No centered row packing holds exactly ${units} figures`);
  return {
    pitchX, pitchY,
    radius: best.radius + FIELD.margin,
    rows: best.counts.map((count, row) => ({ count, y: best.centers[row], left: -(count * pitchX - FIELD.gapX) / 2 })),
  };
}

// The tinted level behind the highlighted figures: every full row from the bottom, plus the part of the partly filled
// row up to the gap after its last highlighted figure, bounded by the disc through a clip.
function levelOutline(disc, highlighted) {
  if (!highlighted) return null;
  const reach = disc.radius + 1, half = disc.pitchY / 2;
  let remaining = highlighted, top = reach;
  for (let row = disc.rows.length - 1; row >= 0; row--) {
    const current = disc.rows[row];
    if (remaining >= current.count) {
      remaining -= current.count;
      top = row === 0 ? -reach : current.y - half;
      if (!remaining) return [[-reach, reach], [reach, reach], [reach, top], [-reach, top]];
      continue;
    }
    const step = current.left + remaining * disc.pitchX - FIELD.gapX / 2;
    return [[-reach, reach], [reach, reach], [reach, top], [step, top], [step, current.y - half], [-reach, current.y - half]];
  }
  return [[-reach, reach], [reach, reach], [reach, top], [-reach, top]];
}

export function layoutPersonField({ totalLabel, unit, segments }, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const disc = packDisc(FIELD.units);
  const highlightedParts = segments.slice(0, -1);
  const highlighted = sumAmounts(highlightedParts.map(segment => segment.count));
  const format = amountFormatter(segments.map(segment => segment.count), { suffix: "%" }, localize.language);

  const headValue = measureLines([format(highlighted)], { style: TYPE_SCALE.display, measureText });
  const headLabel = wrapLines(totalLabel, { style: textStyle.title, maxWidth: HEAD.maxWidth, wordCap: HEAD.wordCap, measureText });
  const headCount = wrapLines(localize("{0} of every {1}{2}", [highlighted, FIELD.units, unit ? ` ${unit}` : ""]),
    { style: TYPE_SCALE.body, maxWidth: HEAD.maxWidth, wordCap: HEAD.wordCap, measureText });
  const headWidth = Math.ceil(Math.max(headValue.width, headLabel.width, headCount.width));
  const headHeight = headValue.height + HEAD.valueGap + headLabel.height + HEAD.labelGap + headCount.height;

  const entries = segments.map(segment => measureLegendItem(
    { label: segment.label, description: segment.description, value: format(segment.count) },
    { size: "md", shape: "square", maxWidth: KEY.maxWidth, wordCap: KEY.wordCap, measureText,
      style: { title: textStyle.title, description: TYPE_SCALE.small, gap: 2 } },
  ));
  const columns = legendColumns(entries);
  const unitText = wrapLines(localize("= 1 of {0}{1}", [FIELD.units, unit ? ` ${unit}` : ""]),
    { style: TYPE_SCALE.bodyStrong, maxWidth: KEY.maxWidth, wordCap: KEY.wordCap, measureText });
  const note = wrapLines(localize("Filled from the bottom row up, left to right."),
    { style: TYPE_SCALE.small, maxWidth: Math.max(KEY.maxWidth, columns.width), wordCap: KEY.wordCap, measureText });
  const legendHeight = sumAmounts(entries.map(entry => entry.height)) + (entries.length - 1) * KEY.rowGap;
  const unitRowHeight = Math.max(FIGURE.height, unitText.height);
  const keyHeight = legendHeight + KEY.unitGap + unitRowHeight + KEY.noteGap + note.height;
  const keyWidth = Math.ceil(Math.max(columns.width, FIGURE.width + KEY.glyphGap + unitText.width, note.width));

  const diameter = disc.radius * 2;
  const innerHeight = Math.max(diameter, headHeight, keyHeight);
  const middle = PANEL.padding + innerHeight / 2;
  const headX = PANEL.padding, headY = roundCoordinate(middle - headHeight / 2);
  const center = [roundCoordinate(headX + headWidth + PANEL.columnGap + disc.radius), roundCoordinate(middle)];
  const keyX = roundCoordinate(center[0] + disc.radius + PANEL.columnGap);
  const keyY = middle - keyHeight / 2;

  const colorIndex = segments.flatMap((segment, index) => new Array(segment.count).fill(index));
  let ordinal = 0;
  const figures = [];
  for (let row = disc.rows.length - 1; row >= 0; row--) {
    const current = disc.rows[row];
    for (let index = 0; index < current.count; index++) {
      figures.push({
        ordinal, part: colorIndex[ordinal],
        x: roundCoordinate(center[0] + current.left + index * disc.pitchX),
        y: roundCoordinate(center[1] + current.y - FIGURE.height / 2),
      });
      ordinal++;
    }
  }

  let rowY = keyY;
  const rows = entries.map((entry, index) => {
    const placed = { entry, index, x: keyX, y: roundCoordinate(rowY) };
    rowY += entry.height + KEY.rowGap;
    return placed;
  });
  const unitY = keyY + legendHeight + KEY.unitGap;
  const level = levelOutline(disc, highlighted);

  return {
    head: {
      value: { text: headValue, x: headX, y: headY },
      label: { text: headLabel, x: headX, y: roundCoordinate(headY + headValue.height + HEAD.valueGap) },
      count: { text: headCount, x: headX, y: roundCoordinate(headY + headValue.height + HEAD.valueGap + headLabel.height + HEAD.labelGap) },
    },
    disc: { cx: center[0], cy: center[1], radius: roundCoordinate(disc.radius) },
    level: level && level.map(([x, y]) => [roundCoordinate(center[0] + x), roundCoordinate(center[1] + y)]),
    figures,
    highlightedParts: highlightedParts.length,
    rows, columns,
    unitGlyph: { x: keyX, y: roundCoordinate(unitY + (unitRowHeight - FIGURE.height) / 2) },
    unitLabel: { text: unitText, x: keyX + FIGURE.width + KEY.glyphGap, y: roundCoordinate(unitY + (unitRowHeight - unitText.height) / 2) },
    note: { text: note, x: keyX, y: roundCoordinate(unitY + unitRowHeight + KEY.noteGap) },
    width: evenCeil(keyX + keyWidth + PANEL.padding),
    height: evenCeil(innerHeight + PANEL.padding * 2),
  };
}

export function PersonFieldBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const highlightColors = layout.highlightedParts === 1
    ? [accent]
    : rampColors(accent, layout.highlightedParts, { ...RAMP, theme }).reverse();
  const colors = [...highlightColors, theme.colors.line];
  const path = personPath();
  const figureIds = colors.map(color => scopedId("person-unit", [color, FIGURE.width, FIGURE.height]));
  const { disc } = layout;
  const clipId = scopedId("person-field-disc", [disc.cx, disc.cy, disc.radius]);
  return <g>
    <defs>
      <clipPath id={clipId}><circle cx={disc.cx} cy={disc.cy} r={disc.radius} /></clipPath>
      {colors.map((color, index) => <path key={figureIds[index]} id={figureIds[index]} d={path} fill={color} />)}
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Surface x={disc.cx - disc.radius} y={disc.cy - disc.radius} width={disc.radius * 2} height={disc.radius * 2}
      radius="full" fill={theme.colors.surface} finish="flat" lift={false} />
    {layout.level && <polygon points={layout.level.map(point => point.join(",")).join(" ")}
      fill={accentTint(accent, theme)} clipPath={`url(#${clipId})`} />}
    {layout.figures.map(figure => <use key={figure.ordinal} href={`#${figureIds[figure.part]}`}
      transform={`translate(${figure.x} ${figure.y})`} />)}
    <TextLines textLines={layout.head.value.text} x={layout.head.value.x} y={layout.head.value.y}
      textColor={accentShade(accent, theme)} />
    <TextLines textLines={layout.head.label.text} x={layout.head.label.x} y={layout.head.label.y} />
    <TextLines textLines={layout.head.count.text} x={layout.head.count.x} y={layout.head.count.y}
      textColor={theme.colors.muted} />
    {layout.rows.map(row => <LegendItem key={row.index} legendItem={row.entry} x={row.x} y={row.y}
      columns={layout.columns} color={colors[row.index]} swatchBorder />)}
    <path d={path} fill={theme.colors.muted} transform={`translate(${layout.unitGlyph.x} ${layout.unitGlyph.y})`} />
    <TextLines textLines={layout.unitLabel.text} x={layout.unitLabel.x} y={layout.unitLabel.y} />
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
