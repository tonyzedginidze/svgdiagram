import React from "react";
import {
  englishLabels,
  Connector, Surface, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, roundCoordinate, seededRandom, styleText,
  sumAmounts, useTheme, valueScale, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// One target per quadrant: its outer ring's radius, the inset of the target in its card, the gap from the target to the
// method's name, and the gap between cards.
const TARGET = Object.freeze({ radius: 100, inset: 14, textGap: 12, gap: 12, ringTicks: 9 });
// A shot: the torn paper burr's mean radius, how far each burr point wanders, its point count, the hole and its lit wall.
const SHOT = Object.freeze({ burr: 5.4, jag: 1.3, points: 12, hole: 3, wall: 1.2, wallOffset: 1 });
// The average-miss mark and the shortest bias arrow worth drawing.
const MEAN = Object.freeze({ ring: 6, cross: 3.2, arrow: 16 });
// The quadrant headers: their text width, the gauge's gap to its text, the gap from headers to the grid.
const HEADER = Object.freeze({ text: 170, gaugeGap: 8, dot: 7, gridGap: 12, lineGap: 2 });
// The panel padding, the gap above the key, and the key's columns and rows.
const PANEL = Object.freeze({ padding: 18, keyGap: 18, keyColumn: 26, keyRow: 22, keyGutter: 28, keyText: 300 });
// The axis compass in the key: arm lengths and the gap from an arm's end to its label.
const COMPASS = Object.freeze({ arm: 24, label: 5, gap: 14 });

const COLUMNS = Object.freeze([
  { accurate: true, eyebrow: "Accurate", relation: "{0} within {1}" },
  { accurate: false, eyebrow: "Inaccurate", relation: "{0} over {1}" },
]);
const ROWS = Object.freeze([
  { precise: true, eyebrow: "Precise", relation: "{0} within {1}" },
  { precise: false, eyebrow: "Imprecise", relation: "{0} over {1}" },
]);

const roundedTenth = (value) => Number(value.toFixed(1));

// The average miss of a group's observations, its distance from the centre (the bias) and the root-mean-square
// distance of the observations from that average (the spread), each from exact sums.
export function clusterSummary(observations) {
  const count = observations.length;
  const meanX = sumAmounts(observations.map(({ x }) => x)) / count;
  const meanY = sumAmounts(observations.map(({ y }) => y)) / count;
  const spread = Math.sqrt(sumAmounts(observations.map(({ x, y }) => (x - meanX) ** 2 + (y - meanY) ** 2)) / count);
  return { meanX, meanY, bias: Math.hypot(meanX, meanY), spread };
}

export function quadrantOf({ bias, spread }, { accurateWithin, preciseWithin }) {
  return { column: bias <= accurateWithin ? 0 : 1, row: spread <= preciseWithin ? 0 : 1 };
}

function burrPoints(seed) {
  const random = seededRandom(seed);
  return Array.from({ length: SHOT.points }, (_, index) => {
    const angle = ((index + random() * 0.5) / SHOT.points) * Math.PI * 2;
    const reach = SHOT.burr + (random() - 0.5) * 2 * SHOT.jag;
    return [roundCoordinate(Math.cos(angle) * reach), roundCoordinate(Math.sin(angle) * reach)];
  });
}

export function layoutAccuracyTargets({ unit, xAxis, yAxis, accurateWithin, preciseWithin, groups, observations }, measureText, options = {}, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.small) => measureLines([String(text)], { measureText, style });
  const wrap = (text, maxWidth, style = TYPE_SCALE.small) => wrapLines(text, { style, maxWidth, wordCap: maxWidth, measureText });
  const titleStyle = styleText(options).title ?? TYPE_SCALE.bodyStrong;

  const clusters = groups.map(({ name }, index) => {
    const shots = observations.filter(({ group }) => group === name);
    return { name, index, shots, ...clusterSummary(shots) };
  });
  const reach = Math.max(accurateWithin, preciseWithin,
    ...clusters.flatMap(({ shots, meanX, meanY, spread }) => [...shots.map(({ x, y }) => Math.hypot(x, y)), Math.hypot(meanX, meanY) + spread]));
  const scale = valueScale([0, reach], { ticks: TARGET.ringTicks });
  const rings = scale.ticks.filter((tick) => tick > 0);
  const outer = scale.max;
  const onTarget = (distance) => (distance / outer) * TARGET.radius;
  const format = amountFormatter([...rings, accurateWithin, preciseWithin], { suffix: unit }, localize.language);

  const cardWidth = evenCeil(Math.max(TARGET.radius * 2, ...groups.map(({ name }) => wrapLines(name, { style: titleStyle, maxWidth: TARGET.radius * 2, wordCap: Infinity, measureText }).width)) + TARGET.inset * 2);
  const textWidth = cardWidth - TARGET.inset * 2;
  const cells = [0, 1].flatMap((row) => [0, 1].map((column) => ({ row, column })));
  const placed = cells.map(({ row, column }) => {
    const cluster = clusters.find((candidate) => {
      const quadrant = quadrantOf(candidate, { accurateWithin, preciseWithin });
      return quadrant.row === row && quadrant.column === column;
    });
    if (!cluster) return { row, column, empty: wrap(localize("No group falls in this quadrant"), textWidth) };
    const metrics = amountFormatter([roundedTenth(cluster.bias), roundedTenth(cluster.spread)], { suffix: unit }, localize.language);
    return {
      row, column, cluster,
      name: wrap(cluster.name, textWidth, titleStyle),
      metrics: wrap(localize("Average miss {0} · spread {1}", [metrics(roundedTenth(cluster.bias)), metrics(roundedTenth(cluster.spread))]), textWidth),
    };
  });
  const textHeight = Math.max(...placed.map(({ name, metrics, empty }) => (empty ? empty.height : name.height + HEADER.lineGap + metrics.height)));
  const cardHeight = evenCeil(TARGET.inset + TARGET.radius * 2 + TARGET.textGap + textHeight + TARGET.inset);

  // A gauge draws a supplied limit at the targets' own scale, so the headers show how wide each limit is on the board.
  const header = (part, limit, noun) => {
    const eyebrow = wrapEyebrow(localize(part.eyebrow), { maxWidth: HEADER.text, wordCap: HEADER.text, measureText });
    const description = wrap(localize(part.relation, [noun, format(limit)]), HEADER.text);
    const gauge = roundCoordinate(onTarget(limit));
    const textWidthUsed = Math.max(eyebrow.width, description.width);
    return {
      eyebrow, description, gauge,
      width: Math.ceil(gauge * 2 + HEADER.dot + HEADER.gaugeGap + textWidthUsed),
      height: Math.ceil(Math.max(gauge * 2, eyebrow.height + HEADER.lineGap + description.height)),
    };
  };
  const columnHeaders = COLUMNS.map((part) => ({ ...part, ...header(part, accurateWithin, localize("Average miss")) }));
  const rowHeaders = ROWS.map((part) => ({ ...part, ...header(part, preciseWithin, localize("Spread")) }));
  const rowHeaderWidth = Math.max(...rowHeaders.map(({ width }) => width));
  const columnHeaderHeight = Math.max(...columnHeaders.map(({ height }) => height));

  const gridX = PANEL.padding + rowHeaderWidth + HEADER.gridGap;
  const gridY = PANEL.padding + columnHeaderHeight + HEADER.gridGap;
  const cardAt = (column, row) => [gridX + column * (cardWidth + TARGET.gap), gridY + row * (cardHeight + TARGET.gap)];
  const gridRight = gridX + cardWidth * 2 + TARGET.gap;
  const gridBottom = gridY + cardHeight * 2 + TARGET.gap;

  const targets = placed.map((cell) => {
    const [x, y] = cardAt(cell.column, cell.row);
    const center = [roundCoordinate(x + cardWidth / 2), roundCoordinate(y + TARGET.inset + TARGET.radius)];
    const at = (valueX, valueY) => [roundCoordinate(center[0] + onTarget(valueX)), roundCoordinate(center[1] - onTarget(valueY))];
    const textY = y + TARGET.inset + TARGET.radius * 2 + TARGET.textGap;
    if (!cell.cluster) return { ...cell, x, y, center, textY };
    const { cluster } = cell;
    return {
      ...cell, x, y, center, textY,
      shots: cluster.shots.map(({ x: valueX, y: valueY }, index) => ({ at: at(valueX, valueY), burr: burrPoints(cluster.index * 131 + index + 1) })),
      mean: at(cluster.meanX, cluster.meanY),
      spread: roundCoordinate(onTarget(cluster.spread)),
      bias: onTarget(cluster.bias),
    };
  });

  // The key: an axis compass that says which way each measure runs, and what each mark is.
  const compassLabels = {
    low: line(xAxis.low), high: line(xAxis.high), up: line(yAxis.high), down: line(yAxis.low),
  };
  const compassWidth = Math.ceil(compassLabels.low.width + compassLabels.high.width + (COMPASS.arm + COMPASS.label) * 2);
  const compassHeight = Math.ceil(compassLabels.up.height + compassLabels.down.height + (COMPASS.arm + COMPASS.label) * 2);
  const axisNames = [wrap(localize("Horizontal: {0}", [xAxis.label]), PANEL.keyText), wrap(localize("Vertical: {0}", [yAxis.label]), PANEL.keyText)];
  const step = rings.length > 1 ? rings[1] - rings[0] : rings[0];
  const keyItems = [
    wrap(localize("One observation"), PANEL.keyText),
    wrap(localize("Average miss, with its offset from the centre"), PANEL.keyText),
    wrap(localize("Spread: root-mean-square distance from the average"), PANEL.keyText),
    wrap(localize("Rings every {0}; figures rounded to 0.1", [format(step)]), PANEL.keyText),
  ];
  const keyTextWidth = Math.max(...keyItems.map(({ width }) => width));
  const keyRowHeights = keyItems.map(({ height }) => Math.max(PANEL.keyRow, height + 6));
  const keyHeight = sumAmounts(keyRowHeights);
  const axisNamesWidth = Math.max(...axisNames.map(({ width }) => width));
  const compassBlockWidth = compassWidth + COMPASS.gap + axisNamesWidth;
  const keyY = gridBottom + PANEL.keyGap;
  const keyX = PANEL.padding;
  const legendX = keyX + compassBlockWidth + PANEL.keyGutter;
  const footerHeight = Math.max(compassHeight, keyHeight);
  const width = evenCeil(Math.max(gridRight + PANEL.padding, legendX + PANEL.keyColumn + keyTextWidth + PANEL.padding));
  const height = evenCeil(keyY + footerHeight + PANEL.padding);
  const compassCenter = [
    roundCoordinate(keyX + compassLabels.low.width + COMPASS.label + COMPASS.arm),
    roundCoordinate(keyY + (footerHeight - compassHeight) / 2 + compassLabels.up.height + COMPASS.label + COMPASS.arm),
  ];
  let keyCursor = keyY;
  const legend = keyItems.map((text, index) => {
    const y = keyCursor;
    keyCursor += keyRowHeights[index];
    return { text, y, mid: roundCoordinate(y + keyRowHeights[index] / 2) };
  });

  return {
    width, height, targets, rings: rings.map((ring) => roundCoordinate(onTarget(ring))), accurateRadius: roundCoordinate(onTarget(accurateWithin)),
    columnHeaders: columnHeaders.map((item, column) => ({ ...item, x: cardAt(column, 0)[0] + (cardWidth - item.width) / 2, y: PANEL.padding + (columnHeaderHeight - item.height) / 2 })),
    rowHeaders: rowHeaders.map((item, row) => ({ ...item, x: PANEL.padding, y: cardAt(0, row)[1] + (cardHeight - item.height) / 2 })),
    cardWidth, cardHeight, compassCenter, compassLabels, axisNames, axisNamesX: keyX + compassWidth + COMPASS.gap,
    axisNamesY: compassCenter[1] - (axisNames[0].height + axisNames[1].height + HEADER.lineGap) / 2,
    legend, legendX, keyBurr: burrPoints(7), accent: options.accent,
  };
}

function ShotHole({ at: [x, y], burr, paper, rim, ink, wall }) {
  return <g>
    <polygon points={burr.map(([dx, dy]) => `${roundCoordinate(x + dx)},${roundCoordinate(y + dy)}`).join(" ")} fill={paper} stroke={rim} strokeWidth={0.8} strokeLinejoin="round" />
    <circle cx={x} cy={y} r={SHOT.hole} fill={ink} />
    <circle cx={roundCoordinate(x + SHOT.wallOffset)} cy={roundCoordinate(y + SHOT.wallOffset)} r={SHOT.wall} fill={wall} />
  </g>;
}

function MeanMark({ x, y, color, ground }) {
  return <g>
    <circle cx={x} cy={y} r={MEAN.ring} fill={ground} stroke={color} strokeWidth={1.8} />
    <path d={`M${x - MEAN.cross} ${y}H${x + MEAN.cross}M${x} ${y - MEAN.cross}V${y + MEAN.cross}`} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </g>;
}

function TargetFace({ center: [cx, cy], rings, accurateRadius, paint, faded }) {
  const outer = rings.at(-1);
  return <g opacity={faded ? 0.55 : 1}>
    {[...rings].reverse().map((radius, index) => {
      const band = rings.length - 1 - index;
      return <circle key={radius} cx={cx} cy={cy} r={radius} fill={band % 2 ? paint.bandLight : paint.bandDeep} stroke={paint.seam} strokeWidth={1} />;
    })}
    <circle cx={cx} cy={cy} r={outer} fill="none" stroke={paint.rim} strokeWidth={1.6} />
    <path d={`M${cx - outer} ${cy}H${cx + outer}M${cx} ${cy - outer}V${cy + outer}`} stroke={paint.seam} strokeWidth={0.8} />
    <circle cx={cx} cy={cy} r={accurateRadius} fill={paint.zone} stroke={paint.accent} strokeWidth={1.2} />
    <circle cx={cx} cy={cy} r={1.6} fill={paint.accent} />
  </g>;
}

export function AccuracyTargetsBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const accent = layout.accent ?? colors.accent;
  const paint = {
    accent,
    bandDeep: mixHex(accent, colors.surface, 0.86),
    bandLight: mixHex(accent, colors.surface, 0.95),
    seam: mixHex(accent, colors.surface, 0.62),
    rim: mixHex(accent, colors.surface, 0.35),
    zone: mixHex(accent, colors.surface, 0.6),
    spread: mixHex(accent, colors.surface, 0.78),
  };
  const shotPaint = {
    paper: colors.surface, rim: mixHex(colors.strong, colors.surface, 0.6), ink: colors.strong, wall: mixHex(colors.strong, colors.surface, 0.5),
  };
  const [kx, ky] = layout.compassCenter, arm = COMPASS.arm, { compassLabels } = layout;
  const keyMarkX = layout.legendX + PANEL.keyColumn / 2 - 4;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.columnHeaders.map((item) => {
      const gx = item.x + item.gauge, gy = item.y + item.height / 2;
      return <g key={item.eyebrow}>
        <circle cx={gx} cy={gy} r={item.gauge} fill={paint.zone} stroke={accent} strokeWidth={1.2} />
        <circle cx={item.accurate ? gx : roundCoordinate(gx + (item.gauge + HEADER.dot) * Math.SQRT1_2)} cy={item.accurate ? gy : roundCoordinate(gy - (item.gauge + HEADER.dot) * Math.SQRT1_2)}
          r={MEAN.cross} fill={colors.surface} stroke={colors.strong} strokeWidth={1.4} />
        <TextLines textLines={item.eyebrow} x={item.x + item.gauge * 2 + HEADER.dot + HEADER.gaugeGap} y={gy - (item.eyebrow.height + HEADER.lineGap + item.description.height) / 2} textColor={colors.strong} />
        <TextLines textLines={item.description} x={item.x + item.gauge * 2 + HEADER.dot + HEADER.gaugeGap} y={gy - (item.eyebrow.height + HEADER.lineGap + item.description.height) / 2 + item.eyebrow.height + HEADER.lineGap} textColor={colors.muted} />
      </g>;
    })}
    {layout.rowHeaders.map((item) => {
      const gx = item.x + item.gauge, gy = item.y + item.height / 2;
      return <g key={item.eyebrow}>
        <circle cx={gx} cy={gy} r={item.gauge} fill={paint.spread} fillOpacity={0.6} stroke={colors.strong} strokeWidth={1.2} strokeDasharray="3 2.5" />
        <TextLines textLines={item.eyebrow} x={item.x + item.gauge * 2 + HEADER.dot + HEADER.gaugeGap} y={gy - (item.eyebrow.height + HEADER.lineGap + item.description.height) / 2} textColor={colors.strong} />
        <TextLines textLines={item.description} x={item.x + item.gauge * 2 + HEADER.dot + HEADER.gaugeGap} y={gy - (item.eyebrow.height + HEADER.lineGap + item.description.height) / 2 + item.eyebrow.height + HEADER.lineGap} textColor={colors.muted} />
      </g>;
    })}
    {layout.targets.map((target) => {
      const { center: [cx, cy] } = target;
      return <g key={`${target.row}-${target.column}`}>
        <Surface x={target.x} y={target.y} width={layout.cardWidth} height={layout.cardHeight} />
        <TargetFace center={target.center} rings={layout.rings} accurateRadius={layout.accurateRadius} paint={paint} faded={!target.cluster} />
        {target.cluster ? <g>
          <circle cx={target.mean[0]} cy={target.mean[1]} r={target.spread} fill={paint.spread} fillOpacity={0.55} />
          {target.shots.map((shot, index) => <ShotHole key={index} {...shot} {...shotPaint} />)}
          <circle cx={target.mean[0]} cy={target.mean[1]} r={target.spread} fill="none" stroke={colors.strong} strokeWidth={1.3} strokeDasharray="5 4" />
          {target.bias >= MEAN.arrow && <Connector x1={cx} y1={cy}
            x2={roundCoordinate(target.mean[0] - ((target.mean[0] - cx) / target.bias) * (MEAN.ring + 2))}
            y2={roundCoordinate(target.mean[1] - ((target.mean[1] - cy) / target.bias) * (MEAN.ring + 2))} head color={colors.strong} lineWidth={1.5} />}
          <MeanMark x={target.mean[0]} y={target.mean[1]} color={colors.strong} ground={colors.surface} />
          <TextLines textLines={target.name} x={cx} y={target.textY} anchor="middle" textColor={colors.strong} />
          <TextLines textLines={target.metrics} x={cx} y={target.textY + target.name.height + HEADER.lineGap} anchor="middle" textColor={colors.muted} />
        </g> : <TextLines textLines={target.empty} x={cx} y={target.textY} anchor="middle" textColor={colors.muted} />}
      </g>;
    })}
    <Connector x1={kx - arm} y1={ky} x2={kx + arm} y2={ky} head lineWidth={1.5} />
    <Connector x1={kx} y1={ky + arm} x2={kx} y2={ky - arm} head lineWidth={1.5} />
    <TextLines textLines={compassLabels.low} x={kx - arm - COMPASS.label} y={ky - compassLabels.low.height / 2} anchor="end" textColor={colors.body} />
    <TextLines textLines={compassLabels.high} x={kx + arm + COMPASS.label} y={ky - compassLabels.high.height / 2} textColor={colors.body} />
    <TextLines textLines={compassLabels.up} x={kx} y={ky - arm - COMPASS.label - compassLabels.up.height} anchor="middle" textColor={colors.body} />
    <TextLines textLines={compassLabels.down} x={kx} y={ky + arm + COMPASS.label} anchor="middle" textColor={colors.body} />
    {layout.axisNames.map((name, index) => <TextLines key={index} textLines={name} x={layout.axisNamesX}
      y={layout.axisNamesY + (index ? layout.axisNames[0].height + HEADER.lineGap : 0)} textColor={colors.strong} />)}
    {layout.legend.map(({ text, y, mid }, index) => <g key={index}>
      {index === 0 && <ShotHole at={[keyMarkX, mid]} burr={layout.keyBurr} {...shotPaint} />}
      {index === 1 && <MeanMark x={keyMarkX} y={mid} color={colors.strong} ground={colors.surface} />}
      {index === 2 && <circle cx={keyMarkX} cy={mid} r={7} fill={paint.spread} fillOpacity={0.55} stroke={colors.strong} strokeWidth={1.3} strokeDasharray="3 2.5" />}
      {index === 3 && <g>
        <circle cx={keyMarkX} cy={mid} r={8} fill={paint.bandDeep} stroke={paint.rim} strokeWidth={1.2} />
        <circle cx={keyMarkX} cy={mid} r={4.5} fill={paint.bandLight} stroke={paint.seam} strokeWidth={1} />
      </g>}
      <TextLines textLines={text} x={layout.legendX + PANEL.keyColumn} y={y + 3} textColor={colors.body} />
    </g>)}
  </g>;
}
