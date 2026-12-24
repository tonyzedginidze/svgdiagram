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
  itemColors,
  evenCeil,
  roundCoordinate,
  segmentBoxRange,
  mixHex,
  readableInk,
  useTheme,
} from "svgdiagram-ai/kit";

// The data area inside the frame at the balanced type size; it grows with larger type and widens for tick labels that need more room.
const PLOT = Object.freeze({ width: 440, height: 320 });
// How far the diagonal quadrant pair moves from the card surface toward the edge role, so the four quadrants read as a checkerboard.
const QUADRANT_SHADE = 0.45;
// Bubble radius for the largest amount; others scale by the square root of their share of it, so area tracks amount.
const BUBBLE = Object.freeze({
  maxRadius: 48,
  stroke: 1.5,
  fillOpacity: 0.28,
  // Bubble paint moves toward the theme's contrast until it holds this ratio on the plot, so bubbles and their overlaps read on Dark.
  minContrast: 3,
  inset: 4,
  frameClearance: 10,
});
// Tick marks on the two axis lines.
const TICK = Object.freeze({ length: 4, gap: 6 });
// The ledger beside the plot: a bubble mark, the name over its quadrant, and the amount right-aligned.
const KEY = Object.freeze({ width: 170, wordCap: 300, rowGap: 2, markRadius: 6, column: 16 });
// Bubble labels wrap at this width and widen for one long word.
const LABEL = Object.freeze({ maxWidth: 120, wordCap: 240 });
// How much further out a label may sit, on a leader, when nothing beside its bubble is clear.
const LEADER = 18;
// Quadrant names sit this far inside their quadrant's outer corner, in a band along the frame's top and bottom edges
// that bubbles and their labels never enter.
const QUADRANT = Object.freeze({ inset: 8, maxWidth: 150 });
// Reference circles in the size key, and the leader from each to its value.
const SIZE_KEY = Object.freeze({ leader: 14, smallShare: 0.25 });
const ZERO_MARKER = "sm";

export function quadrantIndex(node, xSplit, ySplit) {
  return (node.y >= ySplit ? 0 : 2) + (node.x >= xSplit ? 1 : 0);
}

// Whether a quadrant (in the contract's high-y/low-x order) sits on the right of the frame.
function quadrantOnRight(q, xReversed) {
  return (q % 2 === 1) !== xReversed;
}

function bubbleRadius(value, maxValue) {
  return maxValue > 0 ? BUBBLE.maxRadius * Math.sqrt(value / maxValue) : 0;
}

function circleTouchesBox(circle, box) {
  const nearestX = Math.max(box.x, Math.min(circle.x, box.x + box.width)),
    nearestY = Math.max(box.y, Math.min(circle.y, box.y + box.height));
  return (nearestX - circle.x) ** 2 + (nearestY - circle.y) ** 2 < circle.r ** 2;
}

function sizeKeyValue(maxValue) {
  const target = maxValue * SIZE_KEY.smallShare;
  return valueScale([0, target], { ticks: 3 }).ticks.filter((t) => t > 0 && t <= target).at(-1) ?? target;
}

export function layoutGrowthShareBubbles(params, measureText, options, localize = englishLabels) {
  const { xAxis, yAxis, xSplit, ySplit, xReversed = false, quadrants, valueLabel, prefix, suffix, nodes } = params;
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const xs = valueScale([...nodes.map((n) => n.x), xSplit], { ticks: 5 }),
    ys = valueScale([...nodes.map((n) => n.y), ySplit], { ticks: 5 });
  const xf = amountFormatter(xs.ticks, undefined, localize.language),
    yf = amountFormatter(ys.ticks, undefined, localize.language),
    maxValue = Math.max(...nodes.map((n) => n.value)),
    vf = amountFormatter(nodes.map((n) => n.value), { prefix, suffix }, localize.language);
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
  const dataWidth = Math.max(PLOT.width * Math.max(1, textScale), xs.minimumLength(xt.map((t) => t.width), gap)),
    dataHeight = Math.max(PLOT.height * Math.max(1, textScale), ys.minimumLength(yt.map((t) => t.height), gap)),
    margin = BUBBLE.maxRadius + BUBBLE.frameClearance;
  const quadrantText = quadrants.map((name) =>
    wrapLines(name, { style: style.title, maxWidth: QUADRANT.maxWidth * textScale, wordCap: QUADRANT.maxWidth * 2 * textScale, measureText }),
  );
  const sideWidth = (right) =>
      Math.max(...quadrantText.filter((_, q) => quadrantOnRight(q, xReversed) === right).map((t) => t.width)) + QUADRANT.inset * 2,
    bandHeight = (upper) => Math.max(...quadrantText.filter((_, q) => q < 2 === upper).map((t) => t.height)) + QUADRANT.inset;
  const xPosition = (v) => (xReversed ? 1 - xs.position(v) : xs.position(v)),
    splitPosition = xPosition(xSplit);
  // Each side of the X divider widens, when needed, to hold its quadrant names.
  const marginLeft = Math.max(margin, sideWidth(false) - splitPosition * dataWidth),
    marginRight = Math.max(margin, sideWidth(true) - (1 - splitPosition) * dataWidth),
    topBand = bandHeight(true),
    bottomBand = bandHeight(false);
  const frameLeft = padding + Math.max(...yt.map((t) => t.width)) + TICK.gap + TICK.length,
    frameTop = padding + yName.height + gap,
    frameRight = frameLeft + marginLeft + dataWidth + marginRight,
    frameBottom = frameTop + topBand + margin + dataHeight + margin + bottomBand;
  const xAt = (v) => roundCoordinate(frameLeft + marginLeft + xPosition(v) * dataWidth),
    yAt = (v) => roundCoordinate(frameBottom - bottomBand - margin - ys.position(v) * dataHeight);
  const splitX = xAt(xSplit),
    splitY = yAt(ySplit);
  const frame = { x: frameLeft, y: frameTop, width: frameRight - frameLeft, height: frameBottom - frameTop },
    labelArea = { x: frameLeft, y: frameTop + topBand, width: frame.width, height: frame.height - topBand - bottomBand };
  const zeroReach = markerExtent(ZERO_MARKER);

  const bubbles = nodes.map((n, i) => {
    const r = roundCoordinate(bubbleRadius(n.value, maxValue));
    return { index: i, key: String(i), x: xAt(n.x), y: yAt(n.y), r, reach: Math.max(r, zeroReach) };
  });
  // Entries at the same supplied position share one label block, listing every name, beside their concentric bubbles.
  const marks = [];
  for (const [i, n] of nodes.entries()) {
    const mark = marks.find((m) => nodes[m.members[0]].x === n.x && nodes[m.members[0]].y === n.y);
    if (mark) mark.members.push(i);
    else marks.push({ index: marks.length, key: `m${i}`, x: bubbles[i].x, y: bubbles[i].y, members: [i] });
  }
  for (const m of marks) {
    m.r = Math.max(...m.members.map((i) => bubbles[i].r));
    m.reach = Math.max(...m.members.map((i) => bubbles[i].reach));
    const lines = m.members.flatMap(
      (i) => wrapLines(nodes[i].label, { style: style.description, maxWidth: LABEL.maxWidth * textScale, wordCap: LABEL.wordCap * textScale, measureText }).lines,
    );
    m.text = measureLines(lines, { style: style.description, measureText });
  }
  const splitLines = [
    { first: [splitX, frameTop], last: [splitX, frameBottom] },
    { first: [frameLeft, splitY], last: [frameRight, splitY] },
  ];
  for (const m of marks) {
    const box = { x: m.x - m.text.width / 2, y: m.y - m.text.height / 2, width: m.text.width, height: m.text.height };
    const fitsInside =
      m.members.length === 1 &&
      (m.text.width / 2) ** 2 + (m.text.height / 2) ** 2 <= (m.r - BUBBLE.inset) ** 2 &&
      !bubbles.some((o) => o.index !== m.members[0] && circleTouchesBox(o, box)) &&
      splitLines.every(({ first, last }) => segmentBoxRange(first, last, box) === null);
    if (fitsInside) m.inside = box;
  }
  // Labels keep clear of the dividers when they can; a label too wide for its quadrant may cross one, over the dashes.
  const placed = placePointLabels(
    marks.map((m) => ({ ...m, text: m.inside ? undefined : m.text })),
    { bounds: labelArea, reach: zeroReach, gap: 4, avoid: splitLines, round: true, leader: LEADER },
  );
  for (const p of placed) Object.assign(marks[p.index], { outside: p.label, leader: p.leader });

  const regions = quadrants.map((_, q) => {
    const [x1, x2] = quadrantOnRight(q, xReversed) ? [splitX, frameRight] : [frameLeft, splitX],
      [y1, y2] = q < 2 ? [frameTop, splitY] : [splitY, frameBottom];
    return { x1, y1, x2, y2, right: quadrantOnRight(q, xReversed), shaded: quadrantOnRight(q, xReversed) === q < 2 };
  });
  const quadrantLabels = quadrantText.map((text, q) => {
    const { x1, y1, x2, y2, right } = regions[q];
    return {
      text,
      x: right ? x2 - QUADRANT.inset - text.width : x1 + QUADRANT.inset,
      y: q < 2 ? y1 + QUADRANT.inset : y2 - QUADRANT.inset - text.height,
    };
  });

  const keyLeft = frameRight + gap * 2,
    keyMax = KEY.width * textScale,
    keyCap = KEY.wordCap * textScale,
    nameLeft = keyLeft + KEY.markRadius * 2 + KEY.column / 2;
  const keyHeading = wrapLines(valueLabel, {
    style: style.title,
    maxWidth: keyMax,
    wordCap: keyCap,
    measureText,
  });
  const ledger = nodes.map((n) => ({
    name: wrapLines(n.label, { style: style.title, maxWidth: keyMax, wordCap: keyCap, measureText }),
    quadrant: wrapLines(quadrants[quadrantIndex(n, xSplit, ySplit)], {
      style: style.description,
      maxWidth: keyMax,
      wordCap: keyCap,
      measureText,
    }),
    amount: measureLines([vf(n.value)], { style: style.title, measureText }),
  }));
  const nameColumn = Math.max(...ledger.map((r) => Math.max(r.name.width, r.quadrant.width))),
    amountRight = nameLeft + nameColumn + KEY.column + Math.max(...ledger.map((r) => r.amount.width));
  let keyY = frameTop + keyHeading.height + gap;
  const rows = ledger.map((row) => {
    const placedRow = { ...row, y: keyY };
    keyY += row.name.height + KEY.rowGap + row.quadrant.height + gap;
    return placedRow;
  });

  const smallValue = sizeKeyValue(maxValue);
  const sizeKey = [maxValue, smallValue]
    .filter((v, i, all) => v > 0 && all.indexOf(v) === i)
    .map((value) => ({
      value,
      r: roundCoordinate(bubbleRadius(value, maxValue)),
      text: measureLines([vf(value)], { style: style.description, measureText }),
    }));
  const sizeKeyTop = keyY + gap,
    sizeKeyBase = sizeKeyTop + BUBBLE.maxRadius * 2,
    sizeKeyCenterX = keyLeft + BUBBLE.maxRadius;
  for (const k of sizeKey) {
    k.cy = sizeKeyBase - k.r;
    k.lineY = sizeKeyBase - k.r * 2;
    k.textX = sizeKeyCenterX + BUBBLE.maxRadius + SIZE_KEY.leader;
  }
  if (sizeKey.length === 2 && sizeKey[1].lineY - sizeKey[0].lineY < sizeKey[0].text.height)
    sizeKey[1].labelY = sizeKey[0].lineY + sizeKey[0].text.height;
  const sizeKeyRight = Math.max(...sizeKey.map((k) => k.textX + k.text.width), keyLeft);

  const tickTop = frameBottom + TICK.length + TICK.gap,
    xNameTop = tickTop + Math.max(...xt.map((t) => t.height)) + gap;
  const width = evenCeil(Math.max(keyLeft + keyHeading.width, amountRight, sizeKeyRight) + padding);
  const height = evenCeil(Math.max(xNameTop + xName.height, sizeKeyBase) + padding);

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
    bubbles,
    marks,
    regions,
    quadrantLabels,
    keyLeft,
    nameLeft,
    amountRight,
    keyHeading,
    rows,
    sizeKey,
    sizeKeyCenterX,
    sizeKeyBase,
  };
}

export function GrowthShareBubblesBody({ layout: l, options }) {
  const theme = useTheme(),
    onPlot = (color) => readableInk(color, theme.colors.contrast, theme.colors.surface, BUBBLE.minContrast),
    accent = onPlot(options.accent ?? theme.colors.accent),
    outlines = itemColors(l.bubbles.length, {
      ...options,
      accent,
      palette: options.palette || theme.colors.palette,
    }).map(onPlot);
  const { frame: f } = l;
  const shaded = mixHex(theme.colors.surface, theme.colors.edge, QUADRANT_SHADE);
  const drawOrder = [...l.bubbles].sort((a, b) => b.r - a.r);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <TextLines textLines={l.yName} x={f.x} y={l.treatment.padding} textColor={theme.colors.strong} />
      {l.regions.map(({ x1, y1, x2, y2, shaded: isShaded }, q) => (
        <rect key={q} x={x1} y={y1} width={x2 - x1} height={y2 - y1} fill={isShaded ? shaded : theme.colors.surface} />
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
          <TextLines
            textLines={t.text}
            x={f.x - TICK.length - TICK.gap}
            y={t.y - t.text.height / 2}
            anchor="end"
            textColor={theme.colors.muted}
          />
        </g>
      ))}
      <TextLines textLines={l.xName} x={f.x + f.width / 2} y={l.xNameTop} anchor="middle" textColor={theme.colors.strong} />
      {drawOrder.map((b) =>
        b.r > 0 ? (
          <circle
            key={b.key}
            cx={b.x}
            cy={b.y}
            r={b.r - BUBBLE.stroke / 2}
            fill={accent}
            fillOpacity={BUBBLE.fillOpacity}
            stroke={outlines[b.index]}
            strokeWidth={BUBBLE.stroke}
          />
        ) : (
          <Marker key={b.key} x={b.x} y={b.y} size={ZERO_MARKER} kind="hollow" color={outlines[b.index]} />
        ),
      )}
      {l.marks.map((m) => {
        const box = m.inside ?? m.outside;
        return (
          <g key={m.key}>
            {m.leader && (
              <Connector
                x1={m.leader.first[0]}
                y1={m.leader.first[1]}
                x2={m.leader.last[0]}
                y2={m.leader.last[1]}
                head={false}
                lineWidth={1}
                color={outlines[m.members[0]]}
              />
            )}
            <TextLines textLines={m.text} x={box.x} y={box.y} textColor={theme.colors.strong} />
          </g>
        );
      })}
      <TextLines textLines={l.keyHeading} x={l.keyLeft} y={f.y} textColor={theme.colors.strong} />
      {l.rows.map((r, i) => (
        <g key={i}>
          <circle
            cx={l.keyLeft + KEY.markRadius}
            cy={r.y + r.name.style.lineSpacing / 2}
            r={KEY.markRadius - BUBBLE.stroke / 2}
            fill={accent}
            fillOpacity={BUBBLE.fillOpacity}
            stroke={outlines[i]}
            strokeWidth={BUBBLE.stroke}
          />
          <TextLines textLines={r.name} x={l.nameLeft} y={r.y} textColor={theme.colors.strong} />
          <TextLines textLines={r.quadrant} x={l.nameLeft} y={r.y + r.name.height + KEY.rowGap} textColor={theme.colors.muted} />
          <TextLines textLines={r.amount} x={l.amountRight} y={r.y} anchor="end" textColor={theme.colors.strong} />
        </g>
      ))}
      {l.sizeKey.map((k, i) => (
        <g key={i}>
          <circle
            cx={l.sizeKeyCenterX}
            cy={k.cy}
            r={k.r - BUBBLE.stroke / 2}
            fill="none"
            stroke={theme.colors.line}
            strokeWidth={BUBBLE.stroke}
          />
          <Connector
            x1={l.sizeKeyCenterX}
            y1={k.lineY}
            x2={k.textX - TICK.gap}
            y2={k.lineY}
            head={false}
            lineWidth={1}
          />
          <TextLines
            textLines={k.text}
            x={k.textX}
            y={(k.labelY ?? k.lineY) - k.text.height / 2}
            textColor={theme.colors.muted}
          />
        </g>
      ))}
    </g>
  );
}
