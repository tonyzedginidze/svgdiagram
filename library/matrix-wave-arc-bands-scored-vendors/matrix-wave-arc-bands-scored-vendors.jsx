import React from "react";
import {
  englishLabels,
  Connector,
  LegendItem,
  Marker,
  Pill,
  Surface,
  TITLE_BLOCK_STYLE,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  contrastRatio,
  boxesOverlap,
  evenCeil,
  itemColors,
  markerExtent,
  measureLegendItem,
  measureLines,
  measurePill,
  placePointLabels,
  rampColors,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  useTheme,
  valuePosition,
  valueScale,
  wrapLines,
} from "svgdiagram-ai/kit";

// The square score field; it grows when tick labels need more room, and by the growth steps in turn when a band name or
// an entry label has no clear place. Both axes share it, so equal scores sit at equal distances.
const PLOT = Object.freeze({ side: 380, growth: [1, 1.2, 1.4, 1.6] });
// Tick marks on the two axis lines and the gap from them, or from a marker reaching past the axis, to their labels; a round tick closer to scoreMax than minShare of the
// scale gives way to the scoreMax tick.
const TICK = Object.freeze({ length: 4, gap: 6, minShare: 0.08 });
// Marker radius for the largest presence amount; others scale by the square root of their share of it, so area tracks amount.
const PRESENCE = Object.freeze({ maxRadius: 16, stroke: 1.5 });
// The marker an entry takes without a presence amount, and the one a zero amount takes.
const MARKER_SIZE = "md";
const ZERO_MARKER = "sm";
// Band fills: one accent ramp from the innermost band, mixed faintest of the way to the surface, to the outermost,
// mixed deepest of the way, so the strongest standing reads deepest while markers in the accent still stand out on it.
const BAND_RAMP = Object.freeze({ faintest: 0.86, deepest: 0.62 });
// Entry labels sit beside their marker, gap away, or leader further out on a line when nothing beside it is clear.
const POINT_LABEL = Object.freeze({ maxWidth: 120, wordCap: 200, gap: 4, leader: 16 });
// Band names sit on pills, placed before the entry labels, which then keep clear of the pills' edges (an entry label
// is taller than a pill, so it cannot sit inside one). Candidate centers lie on a grid over the field (pitch apart);
// among those whose pill stays inside its band and the frame, clearance away, the one nearest the vertical axis wins
// (angles compared in sector steps), then the one nearest the band's middle arc. A pill keeps labelRoom from every
// marker when it can, leaving that marker room for its label, and clearance otherwise.
const BAND_PILL = Object.freeze({ size: "sm", pitch: 4, sector: 4, clearance: 4, labelRoom: 24 });
// The ledger beside the plot: band keys in the legend's md size, entry names indented under them, and score columns.
const LEDGER = Object.freeze({ keySize: "md", nameMax: 220, nameCap: 280, columnMax: 96, columnGap: 14, rowGap: 6 });

export function bandIndex(node, scoreMax, bandCount) {
  const squared = node.x ** 2 + node.y ** 2;
  let band = 0;
  for (let k = 1; k < bandCount; k += 1) if (bandCount ** 2 * squared >= 2 * k ** 2 * scoreMax ** 2) band = k;
  return band;
}

function scoreTicks(scoreMax, measure, localize) {
  const nice = valueScale([0, scoreMax], { ticks: 6 }).ticks.filter((t) => t >= 0 && t <= scoreMax);
  const format = amountFormatter([...nice, scoreMax], undefined, localize.language);
  const ticks = nice.map((value) => ({ value, text: measure(format(value)) }));
  if (ticks.at(-1)?.value !== scoreMax) {
    const end = { value: scoreMax, text: measure(format(scoreMax)) };
    while (ticks.length > 1 && valuePosition(scoreMax, 0, scoreMax) - valuePosition(ticks.at(-1).value, 0, scoreMax) < TICK.minShare) ticks.pop();
    ticks.push(end);
  }
  return ticks;
}

function presenceRadius(value, maxValue) {
  return maxValue > 0 ? roundCoordinate(PRESENCE.maxRadius * Math.sqrt(value / maxValue)) : 0;
}

function edges(box) {
  return { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
}

export function layoutWaveBands(params, measureText, options, localize = englishLabels) {
  const { xAxis, yAxis, scoreMax, rings, valueLabel, unit, nodes } = params;
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const hasPresence = nodes.every((n) => n.value !== undefined);
  const measureTick = (text) => measureLines([text], { style: style.description, measureText });
  const ticks = scoreTicks(scoreMax, measureTick, localize);
  const tickWidest = Math.max(...ticks.map((t) => t.text.width)),
    tickTallest = Math.max(...ticks.map((t) => t.text.height));
  const minimumSide = Math.max(
    ...ticks.slice(1).map((t, i) => {
      const span = valuePosition(t.value, 0, scoreMax) - valuePosition(ticks[i].value, 0, scoreMax);
      return (Math.max(t.text.width, ticks[i].text.width, tickTallest) + gap) / span;
    }),
  );
  const maxValue = hasPresence ? Math.max(...nodes.map((n) => n.value)) : 0;
  const overhang = hasPresence ? PRESENCE.maxRadius : markerExtent(MARKER_SIZE);
  const zeroReach = markerExtent(ZERO_MARKER);
  const entries = nodes.map((n) => {
    const r = hasPresence ? presenceRadius(n.value, maxValue) : 0;
    return {
      r,
      reach: hasPresence ? Math.max(r, zeroReach) : markerExtent(MARKER_SIZE),
      text: wrapLines(n.label, {
        style: style.description,
        maxWidth: POINT_LABEL.maxWidth * textScale,
        wordCap: POINT_LABEL.wordCap * textScale,
        measureText,
      }),
    };
  });
  // Everything placed inside the field at one side length: a pill or label without a clear place throws TextFitError.
  const fieldAt = (side) => {
    const axisName = (axis) =>
      wrapLines(axis.label + (axis.unit ? ` (${axis.unit})` : ""), {
        style: style.title,
        maxWidth: side,
        wordCap: side,
        measureText,
      });
    const xName = axisName(xAxis),
      yName = axisName(yAxis);

    // Tick labels clear their tick and every marker that reaches past the axis line.
    const tickOffset = (score) =>
      Math.max(TICK.length, ...entries.map((e, i) => e.reach - valuePosition(nodes[i][score], 0, scoreMax) * side)) + TICK.gap;
    const leftTickOffset = tickOffset("x"),
      bottomTickOffset = tickOffset("y");
    const frameLeft = Math.ceil(padding + tickWidest + leftTickOffset),
      frameTop = Math.ceil(padding + yName.height + gap + overhang),
      frame = { x: frameLeft, y: frameTop, width: side, height: side };
    const xAt = (v) => roundCoordinate(frameLeft + valuePosition(v, 0, scoreMax) * side),
      yAt = (v) => roundCoordinate(frameTop + side - valuePosition(v, 0, scoreMax) * side);
    const origin = { x: frameLeft, y: frameTop + side };
    const corner = side * Math.SQRT2,
      radii = rings.map((_, k) => roundCoordinate(((k + 1) / rings.length) * corner));

    const points = nodes.map((n, i) => ({
      index: i,
      key: String(i + 1),
      x: xAt(n.x),
      y: yAt(n.y),
      ...entries[i],
      band: bandIndex(n, scoreMax, rings.length),
    }));
    const marks = points.map((p) => ({ x: p.x - p.reach, y: p.y - p.reach, width: p.reach * 2, height: p.reach * 2 }));
    const bandPills = rings.map((name, k) => {
      const pill = measurePill(name, { size: BAND_PILL.size, measureText });
      const inner = k ? radii[k - 1] : 0,
        outer = radii[k],
        middle = (inner + outer) / 2;
      const candidates = [];
      for (let dx = 0; dx <= side; dx += BAND_PILL.pitch)
        for (let dy = 0; dy <= side; dy += BAND_PILL.pitch) {
          const box = { x: roundCoordinate(origin.x + dx - pill.width / 2), y: roundCoordinate(origin.y - dy - pill.height / 2), width: pill.width, height: pill.height };
          const near = Math.hypot(box.x - origin.x, origin.y - box.y - box.height),
            far = Math.hypot(box.x + box.width - origin.x, origin.y - box.y);
          const fits =
            near >= inner + BAND_PILL.clearance &&
            far <= outer - BAND_PILL.clearance &&
            box.x >= frame.x + BAND_PILL.clearance &&
            box.y >= frame.y + BAND_PILL.clearance &&
            box.x + box.width <= frame.x + side - BAND_PILL.clearance &&
            box.y + box.height <= frame.y + side - BAND_PILL.clearance;
          if (fits)
            candidates.push({
              box,
              sector: Math.floor((Math.atan2(dy, dx) * 180) / Math.PI / BAND_PILL.sector),
              offset: Math.abs(Math.hypot(dx, dy) - middle),
            });
        }
      candidates.sort((a, b) => b.sector - a.sector || a.offset - b.offset);
      const clearOfMarks = (room) => (c) => !marks.some((m) => boxesOverlap(edges(c.box), edges(m), room));
      const chosen = candidates.find(clearOfMarks(BAND_PILL.labelRoom)) ?? candidates.find(clearOfMarks(BAND_PILL.clearance));
      if (!chosen) throw new TextFitError(`Band "${name}" has no clear place in its band; shorten the band name or use fewer entries in that band`);
      return { pill, ...chosen.box };
    });
    const pillEdges = bandPills.flatMap(({ x, y, width, height }) => [
      { first: [x, y], last: [x + width, y] },
      { first: [x + width, y], last: [x + width, y + height] },
      { first: [x + width, y + height], last: [x, y + height] },
      { first: [x, y + height], last: [x, y] },
    ]);
    const placed = placePointLabels(points, {
      bounds: frame,
      gap: POINT_LABEL.gap,
      obstacles: pillEdges,
      round: true,
      leader: POINT_LABEL.leader,
    });
    for (const p of placed) Object.assign(points[p.index], { label: p.label, leader: p.leader });
    return { side, xName, yName, frame, origin, radii, points, bandPills, xAt, yAt, leftTickOffset, bottomTickOffset };
  };
  const baseSide = Math.max(PLOT.side * textScale, minimumSide);
  const field = PLOT.growth.reduce((found, growth, step) => {
    if (found) return found;
    try {
      return fieldAt(evenCeil(baseSide * growth));
    } catch (error) {
      if (error instanceof TextFitError && step < PLOT.growth.length - 1) return undefined;
      throw error;
    }
  }, undefined);
  const { side, xName, yName, frame, origin, radii, points, bandPills, xAt, yAt, leftTickOffset, bottomTickOffset } = field;

  const tickTop = frame.y + side + bottomTickOffset,
    xNameTop = tickTop + tickTallest + gap,
    plotBottom = xNameTop + xName.height;
  const plotRight = frame.x + side + overhang;

  const valueFormat = amountFormatter(nodes.map((n) => n.value).filter((v) => v !== undefined).concat(hasPresence ? [] : [0]), undefined, localize.language),
    scoreFormat = amountFormatter([...nodes.flatMap((n) => [n.x, n.y]), scoreMax], undefined, localize.language);
  const header = (text) => wrapLines(text, { style: TYPE_SCALE.small, maxWidth: LEDGER.columnMax * textScale, wordCap: 200 * textScale, measureText });
  const columnHeads = [
    header(xAxis.label),
    header(yAxis.label),
    ...(hasPresence ? [header(valueLabel + (unit ? ` (${unit})` : ""))] : []),
  ];
  const cells = nodes.map((n) => [scoreFormat(n.x), scoreFormat(n.y), ...(hasPresence ? [valueFormat(n.value)] : [])].map(measureTick));
  const columnWidths = columnHeads.map((head, c) => Math.max(head.width, ...cells.map((row) => row[c].width)));
  const bandKeys = rings.map((name) =>
    measureLegendItem(
      { label: name },
      {
        size: LEDGER.keySize,
        maxWidth: LEDGER.nameMax * textScale,
        wordCap: LEDGER.nameCap * textScale,
        measureText,
        style: { ...TITLE_BLOCK_STYLE, title: style.title },
      },
    ),
  );
  const nameIndent = bandKeys[0].swatch.width + bandKeys[0].swatch.gap;
  const names = nodes.map((n) =>
    wrapLines(n.label, { style: style.description, maxWidth: LEDGER.nameMax * textScale, wordCap: LEDGER.nameCap * textScale, measureText }),
  );
  const nameWidth = Math.max(...names.map((n) => nameIndent + n.width), ...bandKeys.map((b) => b.width));
  const ledgerLeft = plotRight + gap * 2;
  const columnRight = [];
  let cursor = ledgerLeft + nameWidth;
  for (const width of columnWidths) {
    cursor += LEDGER.columnGap + width;
    columnRight.push(cursor);
  }
  const ledgerRight = cursor;
  const headHeight = Math.max(...columnHeads.map((h) => h.height));
  let y = frame.y - overhang;
  const headY = y;
  y += headHeight + gap / 2;
  const ruleY = y;
  y += gap / 2;
  const groups = [];
  for (let k = rings.length - 1; k >= 0; k -= 1) {
    const members = points.filter((p) => p.band === k).map((p) => p.index);
    const group = { band: k, key: bandKeys[k], y, rows: [] };
    y += bandKeys[k].height + LEDGER.rowGap;
    if (!members.length) {
      group.empty = measureLines([localize("No entries")], { style: style.description, measureText });
      group.emptyY = y;
      y += group.empty.height + LEDGER.rowGap;
    }
    for (const index of members) {
      const rowHeight = Math.max(names[index].height, ...cells[index].map((c) => c.height));
      group.rows.push({ index, y, height: rowHeight });
      y += rowHeight + LEDGER.rowGap;
    }
    y += gap / 2;
    groups.push(group);
  }
  const ledgerBottom = y;

  const note = wrapLines(
    localize("Arcs are schematic, evenly spaced by distance from the origin; a score on an arc belongs to the outer band.{0}", [hasPresence ? localize(" Marker area: {0}{1}; a zero amount has no disk.", [valueLabel, unit ? ` (${unit})` : ""]) : ""]),
    { style: style.description, maxWidth: ledgerRight - padding, wordCap: ledgerRight - padding, measureText },
  );
  const noteY = Math.max(plotBottom, ledgerBottom) + gap;
  const width = evenCeil(Math.max(ledgerRight, padding + note.width) + padding);
  const height = evenCeil(noteY + note.height + padding);

  return {
    width,
    height,
    treatment,
    frame,
    origin,
    radii,
    yName,
    xName,
    xNameTop,
    tickTop,
    leftTickOffset,
    ticks: ticks.map((t) => ({ x: xAt(t.value), y: yAt(t.value), text: t.text })),
    points,
    hasPresence,
    bandPills,
    ledger: { left: ledgerLeft, right: ledgerRight, nameLeft: ledgerLeft + nameIndent, headY, ruleY, columnHeads, columnRight, cells, names, groups },
    note,
    noteY,
  };
}

// Presence discs share one ring that separates them from the bands beneath: the theme's surface or strong ink,
// whichever stands further from the accent (a white ring on light, a light ring on dark), so palette discs match.
function presenceRing(accent, theme) {
  const { surface, strong } = theme.colors;
  return contrastRatio(accent, surface) >= contrastRatio(accent, strong) ? surface : strong;
}

function quarterDisc(origin, r) {
  return `M ${origin.x} ${origin.y} L ${roundCoordinate(origin.x + r)} ${origin.y} A ${r} ${r} 0 0 0 ${origin.x} ${roundCoordinate(origin.y - r)} Z`;
}

export function WaveBandsBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    colors = itemColors(l.points.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const fills = rampColors(accent, l.radii.length, { ...BAND_RAMP, theme }),
    ring = presenceRing(accent, theme);
  const { frame: f, origin } = l;
  const clip = scopedId("wave-field", [f.x, f.y, f.width]);
  const drawOrder = [...l.points].sort((a, b) => b.r - a.r);
  const ledger = l.ledger;
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <rect x={f.x} y={f.y} width={f.width} height={f.height} />
        </clipPath>
      </defs>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <TextLines textLines={l.yName} x={f.x} y={l.treatment.padding} textColor={theme.colors.strong} />
      <g clipPath={`url(#${clip})`}>
        {l.radii
          .map((r, k) => ({ r, k }))
          .reverse()
          .map(({ r, k }) => (
            <path key={k} d={quarterDisc(origin, r)} fill={fills[k]} stroke={theme.colors.surface} strokeWidth={1.5} />
          ))}
      </g>
      <Connector x1={f.x} y1={f.y + f.height} x2={f.x + f.width} y2={f.y + f.height} head={false} />
      <Connector x1={f.x} y1={f.y} x2={f.x} y2={f.y + f.height} head={false} />
      {l.ticks.map((t, i) => (
        <g key={i}>
          <Connector x1={t.x} y1={f.y + f.height} x2={t.x} y2={f.y + f.height + TICK.length} head={false} lineWidth={1} />
          <TextLines textLines={t.text} x={t.x} y={l.tickTop} anchor="middle" textColor={theme.colors.muted} />
          <Connector x1={f.x - TICK.length} y1={t.y} x2={f.x} y2={t.y} head={false} lineWidth={1} />
          <TextLines textLines={t.text} x={f.x - l.leftTickOffset} y={t.y - t.text.height / 2} anchor="end" textColor={theme.colors.muted} />
        </g>
      ))}
      <TextLines textLines={l.xName} x={f.x + f.width / 2} y={l.xNameTop} anchor="middle" textColor={theme.colors.strong} />
      {l.bandPills.map((b, k) => (
        <Pill key={k} pill={b.pill} x={b.x} y={b.y} variant="outline" color={theme.colors.muted} backdrop={fills[k]} />
      ))}
      {drawOrder.map((p) =>
        !l.hasPresence ? (
          <Marker key={p.key} x={p.x} y={p.y} size={MARKER_SIZE} color={colors[p.index]} backdrop={fills[p.band]} />
        ) : p.r > 0 ? (
          <circle key={p.key} cx={p.x} cy={p.y} r={p.r} fill={colors[p.index]} stroke={ring} strokeWidth={PRESENCE.stroke} />
        ) : (
          <Marker key={p.key} x={p.x} y={p.y} size={ZERO_MARKER} kind="hollow" color={colors[p.index]} backdrop={fills[p.band]} />
        ),
      )}
      {l.points.map((p) => (
        <g key={p.key}>
          {p.leader && (
            <Connector
              x1={p.leader.first[0]}
              y1={p.leader.first[1]}
              x2={p.leader.last[0]}
              y2={p.leader.last[1]}
              head={false}
              lineWidth={1}
              color={colors[p.index]}
            />
          )}
          <TextLines textLines={p.text} x={p.label.x} y={p.label.y} textColor={theme.colors.strong} />
        </g>
      ))}
      {ledger.columnHeads.map((h, c) => (
        <TextLines key={c} textLines={h} x={ledger.columnRight[c]} y={ledger.headY} anchor="end" textColor={theme.colors.muted} />
      ))}
      <Connector x1={ledger.left} y1={ledger.ruleY} x2={ledger.right} y2={ledger.ruleY} head={false} lineWidth={1} />
      {ledger.groups.map((g) => (
        <g key={g.band}>
          <LegendItem legendItem={g.key} x={ledger.left} y={g.y} color={fills[g.band]} swatchBorder />
          {g.empty && <TextLines textLines={g.empty} x={ledger.nameLeft} y={g.emptyY} textColor={theme.colors.muted} />}
          {g.rows.map((row) => (
            <g key={row.index}>
              <TextLines textLines={ledger.names[row.index]} x={ledger.nameLeft} y={row.y} textColor={theme.colors.body} />
              {ledger.cells[row.index].map((cell, c) => (
                <TextLines key={c} textLines={cell} x={ledger.columnRight[c]} y={row.y} anchor="end" textColor={theme.colors.body} />
              ))}
            </g>
          ))}
        </g>
      ))}
      <TextLines textLines={l.note} x={l.treatment.padding} y={l.noteY} textColor={theme.colors.muted} />
    </g>
  );
}
