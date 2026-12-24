import React from "react";
import {
  englishLabels,
  Connector,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  accentTint,
  amountFormatter,
  evenCeil,
  measureLines,
  mixHex,
  roundCoordinate,
  seriesColors,
  sumAmounts,
  useTheme,
  valueScale,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The panel that carries every label, so no text sits on the bare canvas.
const PANEL = Object.freeze({ pad: 20 });
// The central spine: inner padding, smallest text column, corner radius, and the notches marking band boundaries.
const SPINE = Object.freeze({ padX: 14, padY: 12, minInner: 72, radius: 12, notch: 5, calloutGap: 2 });
// One band's bar: thickness, the gap the silhouette steps through, and the rounding of the outer end.
const BAR = Object.freeze({ height: 20, gap: 8, radius: 5 });
// The value axis of each wing: its shortest length and the clearance between tick labels.
const PLOT = Object.freeze({ minLength: 260, tickGap: 16, ticks: 5 });
// The value-and-change label beyond each bar or silhouette end, and the clearance gridlines keep around it.
const LABEL = Object.freeze({ gap: 7, clearance: 4, valueToChange: 5 });
// The change triangle drawn beside a delta, since the fonts carry no arrow glyphs.
const GLYPH = Object.freeze({ width: 7, height: 6, gap: 2, flat: 1.5 });
// Side headers: gap above the plot, the side swatch, and the inset from the spine.
const HEADER = Object.freeze({ gap: 16, swatch: 10, swatchGap: 7, lineGap: 3, spineGap: 18, beforeGap: 8 });
// Tick labels under the plot.
const AXIS = Object.freeze({ gap: 8 });
// The key under the spine: swatch pairs (one per side) and their spacing.
const KEY = Object.freeze({ gap: 16, swatchWidth: 12, swatchHeight: 10, pairGap: 3, textGap: 7, itemGap: 22, rowGap: 6 });
// The earlier-period silhouette: its corner rounding and the key's staircase step.
const OUTLINE = Object.freeze({ radius: 2, keyStep: 4 });

const SIDES = Object.freeze(["left", "right"]);
const KEY_KINDS = Object.freeze(["current", "earlier", "above", "below"]);

const textBlock = (text, style, measureText) => measureLines([text], { style, measureText });

function changeDirection(change) {
  return change > 0 ? "up" : change < 0 ? "down" : "flat";
}

// A run of inline pieces on one line: text blocks, the change triangle, and fixed spaces.
function measureRun(pieces) {
  return { pieces, width: evenCeil(pieces.reduce((sum, piece) => sum + piece.width, 0)) };
}

function changePieces(change, format, measureText) {
  const block = textBlock(format(Math.abs(change)), TYPE_SCALE.small, measureText);
  return [{ glyph: changeDirection(change), width: GLYPH.width }, { width: GLYPH.gap }, { block, muted: true, width: block.width }];
}

function summaryRun({ after, before }, { beforeLabel, format, measureText, valueStyle }) {
  const value = valueStyle ? textBlock(format(after), valueStyle, measureText) : null;
  const earlier = textBlock(`${beforeLabel}: ${format(before)}`, TYPE_SCALE.small, measureText);
  return measureRun([
    ...(value ? [{ block: value, width: value.width }, { width: LABEL.valueToChange }] : []),
    ...changePieces(sumAmounts([after, -before]), format, measureText),
    { width: HEADER.beforeGap },
    { block: earlier, muted: true, width: earlier.width },
  ]);
}

// Points of an orthogonal polyline with repeated and collinear points removed, so every segment is non-empty.
function stepPoints(points) {
  const unique = points.filter((point, index) => index === 0 || point[0] !== points[index - 1][0] || point[1] !== points[index - 1][1]);
  return unique.filter((point, index) => {
    if (index === 0 || index === unique.length - 1) return true;
    const [previous, next] = [unique[index - 1], unique[index + 1]];
    return !((previous[0] === point[0] && point[0] === next[0]) || (previous[1] === point[1] && point[1] === next[1]));
  });
}

// Vertical runs of one gridline through the plot, broken wherever a band's label box covers it.
function gridRuns(x, bands, boxes) {
  const runs = [];
  bands.forEach((band, index) => {
    const box = boxes[index];
    if (x >= box.left - LABEL.clearance && x <= box.right + LABEL.clearance) return;
    const last = runs.at(-1);
    if (last && last.y2 === band.top) last.y2 = band.bottom;
    else runs.push({ y1: band.top, y2: band.bottom });
  });
  return runs;
}

function layoutKey(items, maxWidth) {
  const rows = [];
  for (const item of items) {
    const row = rows.at(-1);
    if (row && row.width + KEY.itemGap + item.width <= maxWidth) {
      item.offset = row.width + KEY.itemGap;
      row.width += KEY.itemGap + item.width;
      row.items.push(item);
    } else {
      item.offset = 0;
      rows.push({ width: item.width, items: [item] });
    }
  }
  return rows;
}

export function layoutMirroredAgePyramid(parameters, measureText, localize = englishLabels) {
  const { leftLabel, rightLabel, beforeLabel, afterLabel, unit, levels } = parameters;
  const sideLabels = { left: leftLabel, right: rightLabel };
  const totals = Object.fromEntries(SIDES.map((side) => [side, {
    before: sumAmounts(levels.map((level) => level[side].before)),
    after: sumAmounts(levels.map((level) => level[side].after)),
  }]));
  const overall = {
    before: sumAmounts([totals.left.before, totals.right.before]),
    after: sumAmounts([totals.left.after, totals.right.after]),
  };
  const values = levels.flatMap((level) => SIDES.flatMap((side) => [level[side].before, level[side].after]));
  const changes = [
    ...levels.flatMap((level) => SIDES.map((side) => sumAmounts([level[side].after, -level[side].before]))),
    ...SIDES.map((side) => sumAmounts([totals[side].after, -totals[side].before])),
    sumAmounts([overall.after, -overall.before]),
  ];
  const format = amountFormatter([...values, ...changes, ...SIDES.flatMap((side) => [totals[side].before, totals[side].after]), overall.before, overall.after], undefined, localize.language);

  const scale = valueScale([0, ...values], { ticks: PLOT.ticks });
  const tickBlocks = scale.ticks.map((tick) => textBlock(format(tick), TYPE_SCALE.small, measureText));
  const plotLength = evenCeil(Math.max(PLOT.minLength, scale.minimumLength(tickBlocks.map((block) => block.width), PLOT.tickGap)));
  const length = (value) => roundCoordinate(scale.position(value) * plotLength);

  const rows = levels.map((level) => {
    const label = wrapLines(level.label, { style: TYPE_SCALE.smallStrong, maxWidth: 160, measureText });
    const sides = Object.fromEntries(SIDES.map((side) => {
      const { before, after } = level[side];
      const change = sumAmounts([after, -before]);
      const value = textBlock(format(after), TYPE_SCALE.smallStrong, measureText);
      const run = measureRun([{ block: value, width: value.width }, { width: LABEL.valueToChange }, ...changePieces(change, format, measureText)]);
      const beforeLength = length(before), afterLength = length(after);
      return [side, { before, after, change, beforeLength, afterLength, reach: Math.max(beforeLength, afterLength), run }];
    }));
    return { label, sides };
  });

  const labelReach = Math.max(...rows.flatMap((row) => SIDES.map((side) => row.sides[side].reach + LABEL.gap + row.sides[side].run.width)));
  const reserve = Math.max(0, labelReach - plotLength, tickBlocks.at(-1).width / 2);
  const wing = evenCeil(plotLength + reserve);

  const total = textBlock(format(overall.after), TYPE_SCALE.display, measureText);
  const totalRun = summaryRun(overall, { beforeLabel, format, measureText });
  const unitBlock = wrapLines(unit, { style: TYPE_SCALE.small, maxWidth: 140, wordCap: 200, measureText });
  let inner = evenCeil(Math.max(SPINE.minInner, total.width, totalRun.width, unitBlock.width, ...rows.map((row) => row.label.width)));
  const eyebrow = wrapEyebrow(localize("Total {0}", [afterLabel]), { maxWidth: inner, wordCap: inner + 64, measureText });
  inner = evenCeil(Math.max(inner, eyebrow.width));
  const spineWidth = inner + SPINE.padX * 2;
  const calloutHeight = eyebrow.height + SPINE.calloutGap + total.height + SPINE.calloutGap + TYPE_SCALE.small.lineSpacing;

  const headerRoom = wing - HEADER.spineGap - HEADER.swatch - HEADER.swatchGap;
  const headers = Object.fromEntries(SIDES.map((side) => {
    const name = wrapLines(sideLabels[side], { style: TYPE_SCALE.title, maxWidth: headerRoom, wordCap: headerRoom, measureText });
    const run = summaryRun(totals[side], { beforeLabel, format, measureText, valueStyle: TYPE_SCALE.smallStrong });
    if (run.width > wing - HEADER.spineGap) throw new TextFitError(`The ${side} side's total line is ${run.width}px wide; the wing holds ${wing - HEADER.spineGap}px. Shorten beforeLabel.`);
    return [side, { name, run, height: name.height + HEADER.lineGap + TYPE_SCALE.small.lineSpacing }];
  }));

  const contentWidth = wing * 2 + spineWidth;
  const keyItems = KEY_KINDS.map((kind) => {
    const text = { current: afterLabel, earlier: beforeLabel, above: localize("Above {0}", [beforeLabel]), below: localize("Below {0}", [beforeLabel]) }[kind];
    const block = textBlock(text, TYPE_SCALE.small, measureText);
    return { kind, block, width: evenCeil(KEY.swatchWidth * 2 + KEY.pairGap + KEY.textGap + block.width) };
  });
  const keyRows = layoutKey(keyItems, contentWidth);

  const top = PANEL.pad;
  const headerRow = Math.max(SPINE.padY * 2 + calloutHeight, ...SIDES.map((side) => headers[side].height));
  const plotTop = top + headerRow + HEADER.gap;
  const pitch = BAR.height + BAR.gap;
  const plotBottom = plotTop + levels.length * pitch;
  const axisTop = plotBottom + AXIS.gap;
  const spineBottom = axisTop + TYPE_SCALE.small.lineSpacing + SPINE.padY;
  const keyTop = spineBottom + KEY.gap;
  const keyLine = Math.max(KEY.swatchHeight, TYPE_SCALE.small.lineSpacing);
  const keyBottom = keyTop + keyRows.length * keyLine + (keyRows.length - 1) * KEY.rowGap;

  const width = evenCeil(contentWidth + PANEL.pad * 2);
  const height = evenCeil(keyBottom + PANEL.pad);
  const leftZero = PANEL.pad + wing;
  const rightZero = leftZero + spineWidth;
  const center = roundCoordinate(leftZero + spineWidth / 2);
  const zero = { left: leftZero, right: rightZero };
  const outward = { left: -1, right: 1 };
  const at = (side, distance) => roundCoordinate(zero[side] + outward[side] * distance);

  const bands = rows.map((row, index) => {
    const bandTop = plotTop + index * pitch;
    return { top: bandTop, bottom: bandTop + pitch, barTop: bandTop + BAR.gap / 2, middle: bandTop + pitch / 2 };
  });

  const placed = Object.fromEntries(SIDES.map((side) => {
    const sign = outward[side];
    const bars = rows.map((row, index) => {
      const data = row.sides[side];
      const band = bands[index];
      const radius = Math.min(BAR.radius, data.afterLength / 2, BAR.height / 2);
      const corners = sign < 0 ? [radius, 0, 0, radius] : [0, radius, radius, 0];
      const box = (from, to) => ({ x: Math.min(at(side, from), at(side, to)), y: band.barTop, width: roundCoordinate(Math.abs(to - from)), height: BAR.height });
      const bar = data.afterLength > 0 ? { ...box(0, data.afterLength), corners } : null;
      const gainWidth = data.afterLength - data.beforeLength;
      const gainRadius = Math.min(radius, gainWidth / 2);
      const gain = gainWidth > 0 ? { ...box(data.beforeLength, data.afterLength), corners: sign < 0 ? [gainRadius, 0, 0, gainRadius] : [0, gainRadius, gainRadius, 0] } : null;
      const shortfall = data.beforeLength > data.afterLength ? box(Math.max(0, data.afterLength - radius), data.beforeLength) : null;
      const labelEdge = at(side, data.reach + LABEL.gap);
      const labelLeft = sign < 0 ? roundCoordinate(labelEdge - data.run.width) : labelEdge;
      return {
        bar, gain, shortfall,
        run: data.run,
        runX: labelLeft,
        runTop: roundCoordinate(band.middle - TYPE_SCALE.small.lineSpacing / 2),
        box: { left: labelLeft, right: labelLeft + data.run.width },
      };
    });
    const silhouette = stepPoints([
      [zero[side], plotTop],
      ...rows.flatMap((row, index) => [[at(side, row.sides[side].beforeLength), bands[index].top], [at(side, row.sides[side].beforeLength), bands[index].bottom]]),
      [zero[side], plotBottom],
    ]);
    const grid = scale.ticks.flatMap((tick, index) => {
      if (scale.position(tick) === 0) return [];
      const x = at(side, length(tick));
      return [{ x, label: tickBlocks[index], runs: gridRuns(x, bands, bars.map((bar) => bar.box)) }];
    });
    const header = headers[side];
    const anchor = at(side, HEADER.spineGap);
    const headerTop = top + headerRow - header.height;
    const nameEdge = sign < 0 ? anchor - HEADER.swatch - HEADER.swatchGap : anchor + HEADER.swatch + HEADER.swatchGap;
    return [side, {
      bars,
      silhouette,
      grid,
      header: {
        name: header.name,
        nameX: roundCoordinate(nameEdge),
        nameTop: headerTop,
        anchor: sign < 0 ? "end" : "start",
        swatchX: sign < 0 ? anchor - HEADER.swatch : anchor,
        swatchY: roundCoordinate(headerTop + (TYPE_SCALE.title.lineSpacing - HEADER.swatch) / 2),
        run: header.run,
        runX: roundCoordinate(sign < 0 ? nameEdge - header.run.width : nameEdge),
        runTop: headerTop + header.name.height + HEADER.lineGap,
      },
    }];
  }));

  const calloutTop = top + SPINE.padY + (headerRow - SPINE.padY * 2 - calloutHeight) / 2;
  const totalTop = calloutTop + eyebrow.height + SPINE.calloutGap;
  const totalRunTop = totalTop + total.height + SPINE.calloutGap;

  return {
    width,
    height,
    panel: { x: 0, y: 0, width, height },
    spine: { x: leftZero, y: top, width: spineWidth, height: spineBottom - top, center },
    divider: roundCoordinate(plotTop - HEADER.gap / 2),
    notches: bands.slice(1).map((band) => band.top),
    labels: rows.map((row, index) => ({ block: row.label, top: roundCoordinate(bands[index].middle - row.label.height / 2) })),
    callout: { eyebrow, eyebrowTop: roundCoordinate(calloutTop), total, totalTop: roundCoordinate(totalTop), run: totalRun, runX: roundCoordinate(center - totalRun.width / 2), runTop: roundCoordinate(totalRunTop) },
    unit: { block: unitBlock, top: roundCoordinate(axisTop + (TYPE_SCALE.small.lineSpacing - unitBlock.height) / 2) },
    axisTop,
    plotTop,
    plotBottom,
    sides: placed,
    key: keyRows.map((row, index) => ({
      top: keyTop + index * (keyLine + KEY.rowGap),
      items: row.items.map((item) => ({ ...item, x: roundCoordinate(PANEL.pad + (contentWidth - row.width) / 2 + item.offset) })),
    })),
    keyLine,
  };
}

function glyphPath(direction, x, middle) {
  const half = GLYPH.height / 2;
  if (direction === "flat") return `M${x} ${roundCoordinate(middle - GLYPH.flat / 2)}h${GLYPH.width}v${GLYPH.flat}h${-GLYPH.width}Z`;
  const [base, tip] = direction === "up" ? [middle + half, middle - half] : [middle - half, middle + half];
  return `M${x} ${roundCoordinate(base)}L${x + GLYPH.width} ${roundCoordinate(base)}L${roundCoordinate(x + GLYPH.width / 2)} ${roundCoordinate(tip)}Z`;
}

function InlineRun({ run, x, top }) {
  const { colors } = useTheme();
  const lineHeight = TYPE_SCALE.small.lineSpacing;
  let cursor = x;
  return (
    <g>
      {run.pieces.map((piece, index) => {
        const left = roundCoordinate(cursor);
        cursor += piece.width;
        if (piece.block) {
          return <TextLines key={index} textLines={piece.block} x={left} y={roundCoordinate(top + (lineHeight - piece.block.style.lineSpacing) / 2)} textColor={piece.muted ? colors.muted : colors.strong} />;
        }
        if (piece.glyph) return <path key={index} d={glyphPath(piece.glyph, left, roundCoordinate(top + lineHeight / 2))} fill={colors.muted} />;
        return null;
      })}
    </g>
  );
}

function sidePaint(color, theme) {
  const tint = accentTint(color, theme);
  return {
    color,
    tint,
    shade: accentShade(color, theme),
    slot: mixHex(tint, theme.colors.surface, 0.55),
    slotEdge: mixHex(color, theme.colors.surface, 0.35),
  };
}

const EXACT = { finish: "flat", lift: false };

function KeySwatch({ kind, paint, x, y }) {
  const { swatchWidth: w, swatchHeight: h } = KEY;
  if (kind === "current") return <Surface x={x} y={y} width={w} height={h} radius={3} fill={paint.tint} border={paint.color} {...EXACT} />;
  if (kind === "above") return <Surface x={x} y={y} width={w} height={h} radius={3} fill={paint.color} border={false} {...EXACT} />;
  if (kind === "below") return <Surface x={x} y={y} width={w} height={h} radius={0} fill={paint.slot} border={paint.slotEdge} dash="dotted" {...EXACT} />;
  const step = OUTLINE.keyStep;
  return (
    <Connector
      route="orthogonal"
      radius={0}
      points={[[x, y + h], [x + step, y + h], [x + step, y + h / 2], [x + step * 2, y + h / 2], [x + step * 2, y], [x + w, y]]}
      color={paint.shade}
      lineWidth={LINE_WIDTHS.light}
    />
  );
}

export function MirroredAgePyramidBody({ layout, accents }) {
  const theme = useTheme();
  const { colors } = theme;
  const sideColors = seriesColors(2, { palette: accents ?? colors.palette, theme });
  const paints = { left: sidePaint(sideColors[0], theme), right: sidePaint(sideColors[1], theme) };
  const { spine, callout } = layout;

  return (
    <g className="chart-mirrored-age-pyramid">
      <Surface {...layout.panel} />

      {SIDES.map((side) => layout.sides[side].grid.map((line, index) => (
        <g key={`grid-${side}-${index}`}>
          {line.runs.map((run, runIndex) => (
            <Connector key={runIndex} x1={line.x} y1={run.y1} x2={line.x} y2={run.y2} color={colors.edge} lineWidth={LINE_WIDTHS.hairline} />
          ))}
          <TextLines textLines={line.label} x={line.x} y={layout.axisTop} anchor="middle" textColor={colors.muted} />
        </g>
      )))}

      <Surface x={spine.x} y={spine.y} width={spine.width} height={spine.height} radius={SPINE.radius} fill={colors.soft} />
      <Connector x1={spine.x + SPINE.padX} y1={layout.divider} x2={spine.x + spine.width - SPINE.padX} y2={layout.divider} color={colors.edge} lineWidth={LINE_WIDTHS.hairline} />
      {layout.notches.map((y) => (
        <g key={`notch-${y}`}>
          <Connector x1={spine.x} y1={y} x2={spine.x + SPINE.notch} y2={y} color={colors.line} lineWidth={LINE_WIDTHS.hairline} />
          <Connector x1={spine.x + spine.width - SPINE.notch} y1={y} x2={spine.x + spine.width} y2={y} color={colors.line} lineWidth={LINE_WIDTHS.hairline} />
        </g>
      ))}
      <TextLines textLines={callout.eyebrow} x={spine.center} y={callout.eyebrowTop} anchor="middle" textColor={colors.muted} />
      <TextLines textLines={callout.total} x={spine.center} y={callout.totalTop} anchor="middle" textColor={colors.strong} />
      <InlineRun run={callout.run} x={callout.runX} top={callout.runTop} />
      {layout.labels.map((label, index) => (
        <TextLines key={`band-${index}`} textLines={label.block} x={spine.center} y={label.top} anchor="middle" textColor={colors.strong} />
      ))}
      <TextLines textLines={layout.unit.block} x={spine.center} y={layout.unit.top} anchor="middle" textColor={colors.muted} />

      {SIDES.map((side) => {
        const paint = paints[side];
        const placed = layout.sides[side];
        return (
          <g key={side} className={`pyramid-side-${side}`}>
            {placed.bars.map((bar, index) => (bar.shortfall ? (
              <Surface key={`slot-${index}`} {...bar.shortfall} radius={0} fill={paint.slot} border={paint.slotEdge} dash="dotted" {...EXACT} />
            ) : null))}
            {placed.bars.map((bar, index) => (bar.bar ? (
              <g key={`bar-${index}`}>
                <Surface x={bar.bar.x} y={bar.bar.y} width={bar.bar.width} height={bar.bar.height} radius={bar.bar.corners} fill={paint.tint} border={paint.color} {...EXACT} />
                {bar.gain ? <Surface x={bar.gain.x} y={bar.gain.y} width={bar.gain.width} height={bar.gain.height} radius={bar.gain.corners} fill={paint.color} border={false} {...EXACT} /> : null}
              </g>
            ) : null))}
            <Connector route="orthogonal" radius={OUTLINE.radius} points={placed.silhouette} color={paint.shade} lineWidth={LINE_WIDTHS.light} />
            {placed.bars.map((bar, index) => <InlineRun key={`value-${index}`} run={bar.run} x={bar.runX} top={bar.runTop} />)}
            <Surface x={placed.header.swatchX} y={placed.header.swatchY} width={HEADER.swatch} height={HEADER.swatch} radius={3} fill={paint.color} border={false} {...EXACT} />
            <TextLines textLines={placed.header.name} x={placed.header.nameX} y={placed.header.nameTop} anchor={placed.header.anchor} textColor={colors.strong} />
            <InlineRun run={placed.header.run} x={placed.header.runX} top={placed.header.runTop} />
          </g>
        );
      })}

      {layout.key.map((row, rowIndex) => row.items.map((item) => {
        const swatchY = roundCoordinate(row.top + (layout.keyLine - KEY.swatchHeight) / 2);
        return (
          <g key={`key-${rowIndex}-${item.kind}`}>
            <KeySwatch kind={item.kind} paint={paints.left} x={item.x} y={swatchY} />
            <KeySwatch kind={item.kind} paint={paints.right} x={item.x + KEY.swatchWidth + KEY.pairGap} y={swatchY} />
            <TextLines
              textLines={item.block}
              x={item.x + KEY.swatchWidth * 2 + KEY.pairGap + KEY.textGap}
              y={roundCoordinate(row.top + (layout.keyLine - item.block.height) / 2)}
              textColor={colors.body}
            />
          </g>
        );
      }))}
    </g>
  );
}
