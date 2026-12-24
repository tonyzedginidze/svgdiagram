import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  TextLines,
  wrapLines,
  measureLines,
  styleText,
  styleGeometry,
  valueScale,
  amountFormatter,
  placePointLabels,
  markerExtent,
  segmentBoxRange,
  evenCeil,
  roundCoordinate,
  boxesOverlap,
  TextFitError,
  mixHex,
  useTheme,
} from "svgdiagram-ai/kit";

// The data area inside the frame; it widens for tick labels that need more room.
const PLOT = Object.freeze({ width: 460, height: 320, maxScale: 2 });
// Current positions are hollow, destinations solid, both this size.
const MARKER = "md";
// Space between the data area and the frame, so markers and their labels on the extreme values stay inside it.
const FRAME_CLEARANCE = 14;
// How far the diagonal quadrant pair moves from the panel toward the edge role, so the four quadrants read as a checkerboard.
const QUADRANT_SHADE = 0.3;
// A movement arrow stops this far from both markers; shorter than `minLength` between them, it cannot be drawn distinctly.
const ARROW = Object.freeze({ gap: 3, lineWidth: 1.5, head: { length: 8, halfWidth: 4.5 }, minLength: 18 });
// Marks keep this clearance from an arrow passing them.
const ARROW_CLEARANCE = 2;
// Tick marks on the two axis lines.
const TICK = Object.freeze({ length: 4, gap: 6 });
// How much further out a label may sit, on a leader, when nothing beside its marker is clear.
const LEADER = 18;
// Quadrant names sit this far inside their quadrant's corner.
const QUADRANT = Object.freeze({ inset: 8, maxWidth: 150 });
// The column beside the plot: the key, then one ledger row per entry with its quadrant move.
const LEDGER = Object.freeze({ maxWidth: 190, wordCap: 300, rowGap: 2, arrow: 18, arrowGap: 6, keyGap: 8 });

export function quadrantIndex({ x, y }, xSplit, ySplit) {
  return (y >= ySplit ? 0 : 2) + (x >= xSplit ? 1 : 0);
}

function boxEdges(box) {
  return { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
}

function markBox(mark, clearance) {
  const r = mark.reach + clearance;
  return { x: mark.x - r, y: mark.y - r, width: r * 2, height: r * 2 };
}

function shortenedArrow(from, to, label) {
  const dx = to.x - from.x,
    dy = to.y - from.y,
    length = Math.hypot(dx, dy),
    startCut = from.reach + ARROW.gap,
    endCut = to.reach + ARROW.gap;
  if (length - startCut - endCut < ARROW.minLength)
    throw new TextFitError(
      `"${label}" moves too little to draw a distinct arrow within this plot's supported size`,
    );
  const ux = dx / length,
    uy = dy / length;
  return {
    first: [roundCoordinate(from.x + ux * startCut), roundCoordinate(from.y + uy * startCut)],
    last: [roundCoordinate(to.x - ux * endCut), roundCoordinate(to.y - uy * endCut)],
  };
}

export function layoutMovementMatrix(params, measureText, options, localize = englishLabels) {
  const { xAxis, yAxis, xSplit, ySplit, quadrants, currentLabel, targetLabel, nodes } = params;
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const allX = nodes.flatMap((n) => (n.destination ? [n.x, n.destination.x] : [n.x])),
    allY = nodes.flatMap((n) => (n.destination ? [n.y, n.destination.y] : [n.y]));
  const xs = valueScale([...allX, xSplit], { ticks: 5 }),
    ys = valueScale([...allY, ySplit], { ticks: 5 });
  const xf = amountFormatter(xs.ticks, undefined, localize.language),
    yf = amountFormatter(ys.ticks, undefined, localize.language);
  const tickText = (text) => measureLines([text], { style: style.description, measureText });
  const xt = xs.ticks.map((v) => tickText(xf(v))),
    yt = ys.ticks.map((v) => tickText(yf(v)));
  const axisName = (a) =>
    wrapLines(a.label + (a.unit ? ` (${a.unit})` : ""), {
      style: style.title,
      maxWidth: 320 * textScale,
      wordCap: 480 * textScale,
      measureText,
    });
  const xName = axisName(xAxis),
    yName = axisName(yAxis);
  const reach = Math.max(markerExtent(MARKER, "hollow"), markerExtent(MARKER, "solid"));
  const minimumWidth = Math.max(PLOT.width, xs.minimumLength(xt.map((t) => t.width), gap));
  const minimumHeight = Math.max(PLOT.height, ys.minimumLength(yt.map((t) => t.height), gap));
  const moveLengths = nodes.filter((node) => node.destination).map((node) => Math.hypot(
    (xs.position(node.destination.x) - xs.position(node.x)) * minimumWidth,
    (ys.position(node.destination.y) - ys.position(node.y)) * minimumHeight,
  ));
  const requiredLength = reach * 2 + ARROW.gap * 2 + ARROW.minLength;
  const plotScale = Math.max(1, ...moveLengths.map((length) => requiredLength / length));
  if (!Number.isFinite(plotScale) || plotScale > PLOT.maxScale) throw new TextFitError("A supplied movement is too short to draw distinctly within this plot's supported size");
  const dataWidth = evenCeil(minimumWidth * plotScale), dataHeight = evenCeil(minimumHeight * plotScale), margin = reach + FRAME_CLEARANCE;
  const frameLeft = padding + Math.max(...yt.map((t) => t.width)) + TICK.gap + TICK.length,
    frameTop = padding + yName.height + gap,
    frameRight = frameLeft + dataWidth + margin * 2,
    frameBottom = frameTop + dataHeight + margin * 2;
  const xAt = (v) => roundCoordinate(frameLeft + margin + xs.position(v) * dataWidth),
    yAt = (v) => roundCoordinate(frameBottom - margin - ys.position(v) * dataHeight);
  const splitX = xAt(xSplit),
    splitY = yAt(ySplit);
  const frame = { x: frameLeft, y: frameTop, width: frameRight - frameLeft, height: frameBottom - frameTop };

  const entries = nodes.map((n, i) => {
    const text = measureLines([String(i + 1)], {
      style: style.description,
      measureText,
    });
    const current = { x: xAt(n.x), y: yAt(n.y), reach },
      target = n.destination && { x: xAt(n.destination.x), y: yAt(n.destination.y), reach };
    return {
      index: i,
      label: n.label,
      text,
      current,
      target,
      arrow: target && shortenedArrow(current, target, n.label),
      from: quadrantIndex(n, xSplit, ySplit),
      to: n.destination && quadrantIndex(n.destination, xSplit, ySplit),
    };
  });
  const marks = entries.flatMap((e) => (e.target ? [e.current, e.target] : [e.current]));
  for (const e of entries) {
    if (!e.arrow) continue;
    const crossed = marks.find(
      (m) => m !== e.current && m !== e.target && segmentBoxRange(e.arrow.first, e.arrow.last, markBox(m, ARROW_CLEARANCE)) !== null,
    );
    if (crossed)
      throw new TextFitError(`The arrow of "${e.label}" passes over another marker; use fewer entries, without moving their positions`);
  }
  const arrows = entries.filter((e) => e.arrow).map((e) => e.arrow);
  const splitLines = [
    { first: [splitX, frameTop], last: [splitX, frameBottom] },
    { first: [frameLeft, splitY], last: [frameRight, splitY] },
  ];
  const labelled = entries.flatMap((e) =>
    e.target
      ? [
          { key: `t${e.index}`, entry: e.index, ...e.target, text: e.text },
          { key: `c${e.index}`, entry: e.index, ...e.current },
        ]
      : [{ key: `c${e.index}`, entry: e.index, ...e.current, text: e.text }],
  );
  const placed = placePointLabels(labelled, {
    bounds: frame,
    reach,
    gap: 4,
    obstacles: [...splitLines, ...arrows],
    round: true,
    leader: LEADER,
  });
  for (const p of placed) Object.assign(entries[p.entry], { labelBox: p.label, leader: p.leader });
  const labelBoxes = entries.map((e) => e.labelBox);

  const corners = [
    [frameLeft, frameTop, splitX, splitY],
    [splitX, frameTop, frameRight, splitY],
    [frameLeft, splitY, splitX, frameBottom],
    [splitX, splitY, frameRight, frameBottom],
  ];
  const quadrantLabels = quadrants.map((name, q) => {
    const [x1, y1, x2, y2] = corners[q];
    const text = wrapLines(name, {
      style: style.title,
      maxWidth: Math.min(QUADRANT.maxWidth * textScale, x2 - x1 - QUADRANT.inset * 2),
      wordCap: x2 - x1 - QUADRANT.inset * 2,
      measureText,
    });
    const left = x1 + QUADRANT.inset,
      right = x2 - QUADRANT.inset - text.width,
      top = y1 + QUADRANT.inset,
      bottom = y2 - QUADRANT.inset - text.height;
    const outerX = q % 2 ? right : left,
      innerX = q % 2 ? left : right,
      outerY = q < 2 ? top : bottom,
      innerY = q < 2 ? bottom : top;
    const box = [
      [outerX, outerY],
      [innerX, outerY],
      [outerX, innerY],
      [innerX, innerY],
    ]
      .map(([x, y]) => ({ x, y, width: text.width, height: text.height }))
      .find(
        (candidate) =>
          candidate.y >= y1 &&
          candidate.y + candidate.height <= y2 &&
          !marks.some((m) => boxesOverlap(boxEdges(candidate), boxEdges(markBox(m, 2)))) &&
          !labelBoxes.some((l) => boxesOverlap(boxEdges(candidate), boxEdges(l), 2)) &&
          !arrows.some((a) => segmentBoxRange(a.first, a.last, candidate) !== null),
      );
    if (!box)
      throw new TextFitError(`Quadrant name "${name}" has no clear corner; shorten it or use fewer entries in that quadrant`);
    return { text, ...box };
  });

  const columnLeft = frameRight + gap * 2,
    maxWidth = LEDGER.maxWidth * textScale,
    wordCap = LEDGER.wordCap * textScale,
    markColumn = reach * 2 + LEDGER.keyGap;
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth, wordCap, measureText });
  const keyRows = [
    { kind: "hollow", text: wrap(currentLabel, style.title) },
    ...(targetLabel ? [{ kind: "solid", text: wrap(targetLabel, style.title) }] : []),
  ];
  let y = frameTop;
  for (const row of keyRows) {
    row.y = y;
    y += Math.max(row.text.height, reach * 2) + LEDGER.rowGap;
  }
  const keyBottom = y;
  y += gap * 1.5;
  const ledgerTop = y;
  const quadrantText = quadrants.map((name) => measureLines([name], { style: style.description, measureText }));
  const rows = entries.map((e) => {
    const name = wrap(`${e.index + 1}. ${e.label}`, style.title),
      from = quadrantText[e.from],
      to = e.to === undefined ? undefined : quadrantText[e.to];
    const moveWidth = from.width + (to ? LEDGER.arrowGap * 2 + LEDGER.arrow + to.width : 0);
    const row = { name, from, to, y, moveY: y + name.height + LEDGER.rowGap, width: Math.max(name.width, moveWidth) };
    y += name.height + LEDGER.rowGap + from.height + gap;
    return row;
  });
  const columnRight = Math.max(
    columnLeft + markColumn + Math.max(...keyRows.map((r) => r.text.width)),
    ...rows.map((r) => columnLeft + r.width),
  );

  const tickTop = frameBottom + TICK.length + TICK.gap,
    xNameTop = tickTop + Math.max(...xt.map((t) => t.height)) + gap;
  const plotBottom = xNameTop + xName.height;
  const width = evenCeil(columnRight + padding);
  const height = evenCeil(Math.max(plotBottom, y - gap) + padding);

  return {
    width,
    height,
    treatment,
    frame,
    splitX,
    splitY,
    yName,
    xName,
    xNameTop,
    tickTop,
    xt: xs.ticks.map((v, i) => ({ x: xAt(v), text: xt[i] })),
    yt: ys.ticks.map((v, i) => ({ y: yAt(v), text: yt[i] })),
    entries,
    quadrantLabels,
    columnLeft,
    markColumn,
    reach,
    keyRows,
    keyBottom,
    ledgerTop,
    rows,
  };
}

export function MovementMatrixBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent;
  const { frame: f } = l;
  const shaded = mixHex(theme.colors.soft, theme.colors.edge, QUADRANT_SHADE),
    quadrantFills = [theme.colors.surface, shaded, shaded, theme.colors.surface];
  const quadrantRects = [
    [f.x, f.y, l.splitX, l.splitY],
    [l.splitX, f.y, f.x + f.width, l.splitY],
    [f.x, l.splitY, l.splitX, f.y + f.height],
    [l.splitX, l.splitY, f.x + f.width, f.y + f.height],
  ];
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <TextLines textLines={l.yName} x={f.x} y={l.treatment.padding} textColor={theme.colors.strong} />
      {quadrantRects.map(([x1, y1, x2, y2], q) => (
        <rect key={q} x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill={quadrantFills[q]} />
      ))}
      <rect x={f.x} y={f.y} width={f.width} height={f.height} fill="none" stroke={theme.colors.edge} strokeWidth={1} />
      <Connector x1={l.splitX} y1={f.y} x2={l.splitX} y2={f.y + f.height} head={false} dash="dashed" color={theme.colors.rule} lineWidth={1.5} />
      <Connector x1={f.x} y1={l.splitY} x2={f.x + f.width} y2={l.splitY} head={false} dash="dashed" color={theme.colors.rule} lineWidth={1.5} />
      {l.quadrantLabels.map((q, i) => (
        <TextLines key={i} textLines={q.text} x={q.x} y={q.y} textColor={theme.colors.muted} />
      ))}
      <Connector x1={f.x} y1={f.y + f.height} x2={f.x + f.width} y2={f.y + f.height} head={false} />
      <Connector x1={f.x} y1={f.y} x2={f.x} y2={f.y + f.height} head={false} />
      {l.xt.map((t, i) => (
        <g key={`x${i}`}>
          <Connector x1={t.x} y1={f.y + f.height} x2={t.x} y2={f.y + f.height + TICK.length} head={false} lineWidth={1} />
          <TextLines textLines={t.text} x={t.x} y={l.tickTop} anchor="middle" textColor={theme.colors.muted} />
        </g>
      ))}
      {l.yt.map((t, i) => (
        <g key={`y${i}`}>
          <Connector x1={f.x - TICK.length} y1={t.y} x2={f.x} y2={t.y} head={false} lineWidth={1} />
          <TextLines textLines={t.text} x={f.x - TICK.length - TICK.gap} y={t.y - t.text.height / 2} anchor="end" textColor={theme.colors.muted} />
        </g>
      ))}
      <TextLines textLines={l.xName} x={f.x + f.width / 2} y={l.xNameTop} anchor="middle" textColor={theme.colors.strong} />
      {l.entries.map((e) =>
        e.arrow ? (
          <Connector
            key={`a${e.index}`}
            x1={e.arrow.first[0]}
            y1={e.arrow.first[1]}
            x2={e.arrow.last[0]}
            y2={e.arrow.last[1]}
            head={ARROW.head}
            lineWidth={ARROW.lineWidth}
            color={accent}
          />
        ) : null,
      )}
      {l.entries.map((e) => (
        <g key={`m${e.index}`}>
          <Marker x={e.current.x} y={e.current.y} size={MARKER} kind="hollow" color={accent} />
          {e.target && <Marker x={e.target.x} y={e.target.y} size={MARKER} kind="solid" color={accent} />}
        </g>
      ))}
      {l.entries.map((e) => (
        <g key={`l${e.index}`}>
          {e.leader && (
            <Connector x1={e.leader.first[0]} y1={e.leader.first[1]} x2={e.leader.last[0]} y2={e.leader.last[1]} head={false} lineWidth={1} />
          )}
          <TextLines textLines={e.text} x={e.labelBox.x} y={e.labelBox.y} textColor={theme.colors.strong} />
        </g>
      ))}
      {l.keyRows.map((row, i) => {
        const rowHeight = Math.max(row.text.height, l.reach * 2);
        return (
          <g key={`k${i}`}>
            <Marker x={l.columnLeft + l.reach} y={row.y + rowHeight / 2} size={MARKER} kind={row.kind} color={accent} />
            <TextLines textLines={row.text} x={l.columnLeft + l.markColumn} y={row.y + (rowHeight - row.text.height) / 2} textColor={theme.colors.strong} />
          </g>
        );
      })}
      <Connector x1={l.columnLeft} y1={(l.keyBottom + l.ledgerTop) / 2} x2={l.width - l.treatment.padding} y2={(l.keyBottom + l.ledgerTop) / 2} head={false} lineWidth={1} color={theme.colors.rule} />
      {l.rows.map((r, i) => {
        const arrowY = r.moveY + r.from.height / 2,
          arrowX = l.columnLeft + r.from.width + LEDGER.arrowGap;
        return (
          <g key={`r${i}`}>
            <TextLines textLines={r.name} x={l.columnLeft} y={r.y} textColor={theme.colors.strong} />
            <TextLines textLines={r.from} x={l.columnLeft} y={r.moveY} textColor={theme.colors.muted} />
            {r.to && (
              <>
                <Connector x1={arrowX} y1={arrowY} x2={arrowX + LEDGER.arrow} y2={arrowY} head={{ length: 6, halfWidth: 3.5 }} lineWidth={1} color={accent} />
                <TextLines textLines={r.to} x={arrowX + LEDGER.arrow + LEDGER.arrowGap} y={r.moveY} textColor={theme.colors.muted} />
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}
