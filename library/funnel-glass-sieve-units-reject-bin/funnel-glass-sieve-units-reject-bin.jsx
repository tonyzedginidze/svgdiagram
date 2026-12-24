import React from "react";
import {
  englishLabels,
  Connector, Surface, TYPE_SCALE, TextLines, amountFormatter, countShareText, evenCeil, itemColors, measureLines, mixHex, rampColors, roundCoordinate, scopedId,
  spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// One dot per mark: its diameter and the least gap between a dot and the glass.
const DOT = Object.freeze({ diameter: 13, inset: 2 });
// Staggered rows sit this far apart, so neighbouring rows nest half a dot across.
const PITCH = (DOT.diameter * Math.sqrt(3)) / 2;
// The funnel: how far its inner wall moves in per pixel of depth, the depth of every ellipse as a share of its
// half-width, room between the rim's front arc and the first row, the fewest dots a row may hold, the top row's dot counts tried, glass wall and
// rolled lip thickness, and the spout tube's half-width and length.
const CONE = Object.freeze({ slope: 0.55, tilt: 0.14, headroom: 6, minRow: 2, columns: [4, 32], wall: 3, lip: 4, lipHeight: 4, throat: 7, spout: 22 });
// A sieve plate between stages: the gap from the dots on either side to the plate and the plate's edge thickness.
const PLATE = Object.freeze({ gap: 4, thickness: 3 });
// The bin: dots per row, the gap between dots and glass, wall, floor and lip thickness, room above the top row, its
// distance from the funnel's lip, and the least drop of the outlet rail from the lowest plate to the bin's lip.
const BIN = Object.freeze({ columns: 6, inset: 3, wall: 3, floor: 6, lip: 3, lipHeight: 4, headroom: 12, gap: 48, drop: 26 });
// Stage labels left of the funnel: their widest column, the gaps between lines and blocks, the swatch dot's diameter and
// its gap from the text, and the leader's least length to the funnel's lip.
const LABEL = Object.freeze({ width: 168, lineGap: 2, gap: 10, swatch: 10, swatchGap: 8, leader: 26 });
// Layer labels right of the bin: their widest column, the gap between blocks and the leader's length.
const LAYER = Object.freeze({ width: 140, gap: 6, leader: 18 });
// The bin heading's gap under the bin's shadow, and the note's gap under everything.
const HEADING = Object.freeze({ gap: 12, lineGap: 2 });
const NOTE = Object.freeze({ gap: 16 });
// The bin's floor shadow: its spread past the glass, depth, drop and opacity.
const SHADOW = Object.freeze({ spread: 7, depth: 3, drop: 2, opacity: 0.1 });
// Glass highlights: a broad strip inside the funnel's left wall and a thin one inside its right, each inset from the
// wall, with its width and opacity; the bin takes the same strips on its straight walls.
const HIGHLIGHT = Object.freeze({ inset: 5, width: 7, opacity: 0.42, thin: 2, thinInset: 6, thinOpacity: 0.3 });
// Ramp of stage colors when one accent is used: the first stage's mix toward the card surface.
const RAMP = Object.freeze({ faintest: 0.45 });

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Rows of dots down an inverted cone whose inner half-width at depth t is top - slope * t. Each row holds as many dots as
// clear the slanted wall, alternating parity within a band so rows nest; a band's last row takes its remaining dots on
// the middle lattice slots. A sieve plate follows each band but the last. Null when a row would hold fewer than minRow.
function fillCone(counts, top) {
  const r = DOT.diameter / 2, reach = (r + DOT.inset) * Math.hypot(1, CONE.slope);
  const fits = (t) => Math.floor((2 * (top - CONE.slope * t - reach)) / DOT.diameter + 1);
  const bands = [], plates = [];
  let t = top * CONE.tilt + CONE.headroom;
  for (const [index, count] of counts.entries()) {
    const dots = [];
    let row = t + r, previous = null, remaining = count;
    while (remaining > 0) {
      let slots = fits(row);
      if (previous !== null && slots % 2 === previous % 2) slots -= 1;
      if (slots < CONE.minRow) return null;
      const placed = Math.min(slots, remaining), first = Math.floor((slots - placed) / 2);
      for (let slot = first; slot < first + placed; slot += 1) dots.push({ x: (slot - (slots - 1) / 2) * DOT.diameter, t: row });
      remaining -= placed;
      previous = slots;
      if (remaining > 0) row += PITCH;
    }
    bands.push({ dots, top: t, bottom: row + r });
    if (index < counts.length - 1) {
      plates.push(row + r + PLATE.gap);
      t = row + r + PLATE.gap * 2 + PLATE.thickness;
    }
  }
  return { top, bands, plates };
}

// The narrowest funnel that holds every band: its top row widened one dot at a time.
function funnelFill(counts) {
  const r = DOT.diameter / 2, reach = (r + DOT.inset) * Math.hypot(1, CONE.slope);
  for (let columns = CONE.columns[0]; columns <= CONE.columns[1]; columns += 1) {
    // The first row sits headroom under the rim's front arc, whose depth grows with the top half-width.
    const top = (((columns - 1) * DOT.diameter) / 2 + reach + CONE.slope * (CONE.headroom + r)) / (1 - CONE.slope * CONE.tilt);
    const fill = fillCone(counts, top);
    if (fill) return fill;
  }
  throw new Error(`No funnel up to ${CONE.columns[1]} dots across holds ${counts.join(", ")} dots`);
}

// The glass silhouette: walls from the rim down to the throat, the spout tube, its rounded end, and the rim's back arc.
function funnelOutline(cx, y0, { outer, outerRy, throatT, spoutT }) {
  const throat = CONE.throat + CONE.wall, throatRy = roundCoordinate(throat * CONE.tilt);
  return `M${point(cx - outer, y0)}L${point(cx - throat, y0 + throatT)}L${point(cx - throat, y0 + spoutT)}`
    + `A${throat} ${throatRy} 0 0 0 ${point(cx + throat, y0 + spoutT)}L${point(cx + throat, y0 + throatT)}L${point(cx + outer, y0)}`
    + `A${outer} ${outerRy} 0 0 0 ${point(cx - outer, y0)}Z`;
}

function ellipseArc(cx, cy, rx, ry, sweepFront) {
  return `M${point(cx - rx, cy)}A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 ${sweepFront ? 0 : 1} ${point(cx + rx, cy)}`;
}

export function layoutGlassSieveFunnel({ lostLabel, markValue, stages, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const r = DOT.diameter / 2;
  const values = stages.map((stage) => stage.value);
  const losses = values.slice(1).map((value, index) => values[index] - value);
  const lostTotal = values[0] - values.at(-1);
  const format = amountFormatter([markValue, ...values, ...losses, lostTotal], undefined, localize.language);
  const fill = funnelFill(values.map((value) => value / markValue));
  const half = (t) => fill.top - CONE.slope * t;
  const outer = fill.top + CONE.wall, lip = outer + CONE.lip;
  const throatT = (fill.top - CONE.throat) / CONE.slope, spoutT = throatT + CONE.spout;
  const line = (text, textStyle) => measureLines([text], { style: textStyle, measureText });

  const labels = stages.map((stage, index) => {
    const name = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const count = line(format(stage.value), TYPE_SCALE.bodyStrong);
    const rate = index ? line(localize("{0} of previous", [countShareText(stage.value, values[index - 1], localize.language)]), TYPE_SCALE.small) : null;
    const height = name.height + LABEL.lineGap + count.height + (rate ? rate.height : 0);
    return { name, count, rate, height, width: Math.max(name.width, count.width, rate ? rate.width : 0) };
  });
  const labelWidth = Math.max(...labels.map((label) => label.width));
  const labelRight = roundCoordinate(padding + labelWidth);
  const swatchX = roundCoordinate(labelRight + LABEL.swatchGap + LABEL.swatch / 2);
  const cx = roundCoordinate(swatchX + LABEL.swatch / 2 + LABEL.leader + lip);
  const y0 = roundCoordinate(padding + lip * CONE.tilt + CONE.lipHeight);

  const bands = fill.bands.map((band, index) => ({
    index,
    dots: band.dots.map((dot) => ({ x: roundCoordinate(cx + dot.x), y: roundCoordinate(y0 + dot.t) })),
    middle: (band.top + band.bottom) / 2,
  }));
  const labelTops = spreadLabels(labels.map((label, index) => ({ center: y0 + bands[index].middle, height: label.height })), { top: padding, gap: LABEL.gap });
  const stageLabels = labels.map((label, index) => {
    const top = labelTops[index], swatchY = roundCoordinate(top + style.title.lineSpacing / 2);
    const middle = bands[index].middle;
    return {
      ...label, top, countTop: top + label.name.height + LABEL.lineGap, rateTop: top + label.name.height + LABEL.lineGap + label.count.height, swatchY,
      leader: { x1: roundCoordinate(swatchX + LABEL.swatch / 2 + 4), y1: swatchY, x2: roundCoordinate(cx - half(middle) - CONE.wall - 4), y2: roundCoordinate(y0 + middle) },
    };
  });
  const plates = fill.plates.map((t) => ({ y: roundCoordinate(y0 + t), rx: roundCoordinate(half(t)), outerX: roundCoordinate(cx + half(t) + CONE.wall) }));

  // The bin: lost dots packed from its floor in staggered rows, the earliest stage's losses lowest.
  const lostDots = losses.map((loss) => loss / markValue);
  const binDots = lostDots.reduce((sum, count) => sum + count, 0);
  const rows = Math.max(1, Math.ceil(binDots / BIN.columns));
  const binHalf = ((BIN.columns + 0.5) * DOT.diameter) / 2 + BIN.inset, binGlass = binHalf + BIN.wall, binLip = binGlass + BIN.lip;
  const bodyHeight = roundCoordinate((rows - 1) * PITCH + DOT.diameter + BIN.headroom);
  const binCx = roundCoordinate(cx + lip + BIN.gap + binLip);
  const lipTop = roundCoordinate(Math.max(y0 + fill.plates.at(-1) + BIN.drop + binLip * CONE.tilt, y0 + spoutT - bodyHeight - BIN.lipHeight));
  const bodyTop = lipTop + BIN.lipHeight, baseY = bodyTop + bodyHeight, glassBottom = baseY + BIN.floor;
  const floorLeft = binCx - ((BIN.columns + 0.5) * DOT.diameter) / 2;
  let slot = 0;
  const layers = lostDots.map((count, index) => {
    const dots = Array.from({ length: count }, () => {
      const row = Math.floor(slot / BIN.columns), column = slot % BIN.columns;
      slot += 1;
      return { x: roundCoordinate(floorLeft + r + column * DOT.diameter + (row % 2 ? r : 0)), y: roundCoordinate(baseY - r - row * PITCH) };
    });
    const ys = dots.map((dot) => dot.y);
    const center = dots.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : baseY - r - Math.floor(slot / BIN.columns) * PITCH;
    const amount = line(format(losses[index]), TYPE_SCALE.bodyStrong);
    const name = wrapLines(stages[index].title, { style: TYPE_SCALE.small, maxWidth: LAYER.width, wordCap: Infinity, measureText });
    return { index, dots, center, amount, name, height: amount.height + name.height, width: Math.max(amount.width, name.width) };
  });
  const layerX = roundCoordinate(binCx + binGlass + LAYER.leader);
  const layerTops = spreadLabels(layers.map((layer) => ({ center: layer.center, height: layer.height })), { top: padding, gap: LAYER.gap });
  const layerLabels = layers.map((layer, index) => {
    const top = layerTops[index];
    return { ...layer, top, leader: { x1: roundCoordinate(binCx + binGlass + 3), y1: roundCoordinate(layer.center), x2: layerX - 4, y2: roundCoordinate(top + layer.height / 2) } };
  });

  const binRy = roundCoordinate(binGlass * CONE.tilt);
  const headingTop = roundCoordinate(glassBottom + binRy + SHADOW.depth + SHADOW.drop + HEADING.gap);
  const heading = wrapLines(lostLabel, { style: style.title, maxWidth: LAYER.width + binGlass, wordCap: Infinity, measureText });
  const total = line(format(lostTotal), TYPE_SCALE.bodyStrong);
  const outlets = plates.map((plate, index) => ({
    index, points: [[plate.outerX + 3, plate.y], [binCx, plate.y], [binCx, roundCoordinate(lipTop - binLip * CONE.tilt - 4)]],
    dotX: roundCoordinate(plate.outerX + 3 + r + 8),
  }));

  const right = Math.max(layerX + Math.max(...layers.map((layer) => layer.width)), binCx + binLip + SHADOW.spread, binCx + Math.max(heading.width, total.width) / 2);
  const contentBottom = Math.max(
    y0 + spoutT + CONE.throat * CONE.tilt + CONE.wall,
    headingTop + heading.height + HEADING.lineGap + total.height,
    ...stageLabels.map((label) => label.top + label.height),
    ...layerLabels.map((label) => label.top + label.height),
  );
  const noteTop = roundCoordinate(contentBottom + NOTE.gap);
  const width = evenCeil(right + padding);
  const note = wrapLines(localize("Each dot = {0} of the {1} · Schematic shape", [format(markValue), unit]), { style: TYPE_SCALE.small, maxWidth: width - 2 * padding, measureText });

  return {
    width, height: evenCeil(noteTop + note.height + padding), count: stages.length,
    funnel: { cx, y0, inner: fill.top, outer, lip, throatT, spoutT, outline: funnelOutline(cx, y0, { outer, outerRy: roundCoordinate(outer * CONE.tilt), throatT, spoutT }) },
    bands, plates, stageLabels, labelRight, swatchX,
    bin: { cx: binCx, half: binHalf, glass: binGlass, lip: binLip, ry: binRy, lipTop, bodyTop, baseY, glassBottom },
    layerLabels, layerX, outlets, heading, headingTop, total, totalTop: headingTop + heading.height + HEADING.lineGap,
    note, noteTop, noteX: roundCoordinate(width / 2),
    highlight: highlightStrips(cx, y0, fill.top, throatT, half),
  };
}

// Strips just inside both walls, parallel to them, from under the rim to above the throat.
function highlightStrips(cx, y0, top, throatT, half) {
  const from = top * CONE.tilt + HIGHLIGHT.inset * 2, to = throatT - HIGHLIGHT.inset * 2;
  const strip = (side, inset, width, taper) => {
    const at = (t, offset) => roundCoordinate(cx + side * (half(t) - offset));
    return [[at(from, inset), from], [at(from, inset + width), from], [at(to, inset + width * taper), to], [at(to, inset), to]]
      .map(([x, t]) => point(x, y0 + t)).join(" ");
  };
  return { broad: strip(-1, HIGHLIGHT.inset, HIGHLIGHT.width, 0.3), thin: strip(1, HIGHLIGHT.thinInset, HIGHLIGHT.thin, 0.5) };
}

// Light from the upper left: a lit crown falling off to a shaded rim, so each dot reads as a small glossy sphere.
function DotGradient({ id, stops }) {
  return <radialGradient id={id} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

function Dot({ x, y, r, gradient, outline, shine }) {
  return <g>
    <circle cx={x} cy={y} r={roundCoordinate(r - 0.4)} fill={`url(#${gradient})`} stroke={outline} strokeWidth={0.8} />
    <ellipse cx={roundCoordinate(x - r * 0.32)} cy={roundCoordinate(y - r * 0.4)} rx={roundCoordinate(r * 0.3)} ry={roundCoordinate(r * 0.17)}
      transform={`rotate(-30 ${roundCoordinate(x - r * 0.32)} ${roundCoordinate(y - r * 0.4)})`} fill={shine} fillOpacity={0.7} />
  </g>;
}

function Plate({ plate, cx, glassEdge, colors, dark }) {
  const ry = roundCoordinate(plate.rx * CONE.tilt);
  return <g>
    <path d={`${ellipseArc(cx, plate.y, plate.rx, ry, true)}L${point(cx + plate.rx, plate.y + PLATE.thickness)}A${plate.rx} ${ry} 0 0 1 ${point(cx - plate.rx, plate.y + PLATE.thickness)}Z`}
      fill={mixHex(colors.surface, colors.edge, 0.55)} fillOpacity={0.8} />
    <ellipse cx={cx} cy={plate.y} rx={plate.rx} ry={ry} fill={colors.surface} fillOpacity={dark ? 0.25 : 0.55} stroke={glassEdge} strokeWidth={1} />
    <path d={ellipseArc(cx, plate.y, plate.rx - 1.5, ry - 0.5, true)} fill="none" stroke={colors.surface} strokeWidth={1.2} strokeOpacity={dark ? 0.3 : 0.9} />
  </g>;
}

export function GlassSieveFunnelBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const accent = options.accent ?? colors.accent;
  const tones = options.colors === "palette"
    ? itemColors(layout.count, { colors: "palette", accent, palette: options.palette || colors.palette })
    : rampColors(accent, layout.count, { faintest: RAMP.faintest, theme });
  const stops = tones.map((tone) => [[0, mixHex(tone, colors.surface, 0.6)], [0.45, tone], [0.85, mixHex(tone, ink, 0.22)], [1, mixHex(tone, ink, 0.38)]]);
  const gradients = stops.map((entry) => scopedId("sieve-dot", entry.flat()));
  const outlines = tones.map((tone) => mixHex(tone, ink, 0.45));
  const glassEdge = mixHex(colors.edge, colors.muted, 0.4);
  const r = DOT.diameter / 2;
  const { funnel, bin } = layout;
  const rimRy = roundCoordinate(funnel.outer * CONE.tilt), innerRy = roundCoordinate(funnel.inner * CONE.tilt), lipRy = roundCoordinate(funnel.lip * CONE.tilt);
  const binLipRy = roundCoordinate(bin.lip * CONE.tilt), binInnerRy = roundCoordinate(bin.half * CONE.tilt);
  const dot = (entry, index, key) => <Dot key={key} x={entry.x} y={entry.y} r={r} gradient={gradients[index]} outline={outlines[index]} shine={colors.surface} />;
  const glassFill = dark ? 0.35 : 0.6;
  // Bands paint from the bottom up, each over the plate beneath it, so a plate covers the band below and carries the one above.
  const stack = [...layout.bands].reverse();

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>{stops.map((entry, index) => <DotGradient key={index} id={gradients[index]} stops={entry} />)}</defs>

    {layout.stageLabels.map((label, index) => <g key={`label-${index}`}>
      <TextLines textLines={label.name} x={layout.labelRight} y={label.top} anchor="end" textColor={colors.strong} />
      <TextLines textLines={label.count} x={layout.labelRight} y={label.countTop} anchor="end" textColor={colors.strong} />
      {label.rate && <TextLines textLines={label.rate} x={layout.labelRight} y={label.rateTop} anchor="end" textColor={colors.muted} />}
      <Dot x={layout.swatchX} y={label.swatchY} r={LABEL.swatch / 2} gradient={gradients[index]} outline={outlines[index]} shine={colors.surface} />
      <Connector x1={label.leader.x1} y1={label.leader.y1} x2={label.leader.x2} y2={label.leader.y2} lineWidth={1} />
    </g>)}

    {layout.outlets.map((outlet) => <g key={`outlet-${outlet.index}`}>
      <Connector points={outlet.points} route="orthogonal" lineWidth={1.5} head />
      {dot({ x: outlet.dotX, y: outlet.points[0][1] }, outlet.index, "outlet-dot")}
    </g>)}

    <g>
      <path d={funnel.outline} fill={colors.surface} fillOpacity={glassFill} />
      <ellipse cx={funnel.cx} cy={funnel.y0} rx={funnel.inner} ry={innerRy} fill={mixHex(colors.soft, colors.edge, 0.45)} fillOpacity={0.7} />
      {stack.map((band) => <g key={`band-${band.index}`}>
        {band.index < layout.plates.length && <Plate plate={layout.plates[band.index]} cx={funnel.cx} glassEdge={glassEdge} colors={colors} dark={dark} />}
        {band.dots.map((entry, at) => dot(entry, band.index, at))}
      </g>)}
      <polygon points={layout.highlight.broad} fill={colors.surface} fillOpacity={dark ? HIGHLIGHT.opacity / 2 : HIGHLIGHT.opacity} />
      <polygon points={layout.highlight.thin} fill={colors.surface} fillOpacity={dark ? HIGHLIGHT.thinOpacity / 2 : HIGHLIGHT.thinOpacity} />
      <path d={funnel.outline} fill="none" stroke={glassEdge} strokeWidth={1.6} strokeLinejoin="round" />
      <path d={`M${point(funnel.cx - funnel.lip, funnel.y0)}L${point(funnel.cx - funnel.lip, funnel.y0 + CONE.lipHeight)}A${funnel.lip} ${lipRy} 0 0 0 ${point(funnel.cx + funnel.lip, funnel.y0 + CONE.lipHeight)}L${point(funnel.cx + funnel.lip, funnel.y0)}Z`}
        fill={mixHex(colors.surface, colors.edge, 0.35)} stroke={glassEdge} strokeWidth={1.2} />
      <ellipse cx={funnel.cx} cy={funnel.y0} rx={funnel.lip} ry={lipRy} fill="none" stroke={glassEdge} strokeWidth={1.2} />
      <path d={ellipseArc(funnel.cx, funnel.y0, funnel.lip - 1.5, lipRy - 0.5, true)} fill="none" stroke={colors.surface} strokeWidth={1.4} strokeOpacity={dark ? 0.35 : 0.95} />
      <ellipse cx={funnel.cx} cy={funnel.y0} rx={funnel.outer - 1} ry={rimRy} fill="none" stroke={glassEdge} strokeWidth={1} />
    </g>

    <g>
      {!dark && <ellipse cx={bin.cx} cy={bin.glassBottom + SHADOW.drop} rx={bin.glass + SHADOW.spread} ry={bin.ry + SHADOW.depth} fill={colors.strong} fillOpacity={SHADOW.opacity} />}
      <path d={`M${point(bin.cx - bin.glass, bin.bodyTop)}L${point(bin.cx - bin.glass, bin.glassBottom)}A${bin.glass} ${bin.ry} 0 0 0 ${point(bin.cx + bin.glass, bin.glassBottom)}L${point(bin.cx + bin.glass, bin.bodyTop)}Z`}
        fill={colors.surface} fillOpacity={glassFill} />
      <ellipse cx={bin.cx} cy={bin.baseY} rx={bin.half} ry={binInnerRy} fill={mixHex(colors.surface, colors.edge, 0.5)} />
      {layout.layerLabels.map((layer) => layer.dots.map((entry, at) => dot(entry, layer.index, `bin-${layer.index}-${at}`)))}
      <rect x={roundCoordinate(bin.cx - bin.half + HIGHLIGHT.inset)} y={bin.bodyTop + HIGHLIGHT.inset} width={HIGHLIGHT.width} height={roundCoordinate(bin.baseY - bin.bodyTop - HIGHLIGHT.inset * 2)}
        rx={HIGHLIGHT.width / 2} fill={colors.surface} fillOpacity={dark ? HIGHLIGHT.opacity / 2 : HIGHLIGHT.opacity} />
      <path d={`M${point(bin.cx - bin.glass, bin.bodyTop)}L${point(bin.cx - bin.glass, bin.glassBottom)}A${bin.glass} ${bin.ry} 0 0 0 ${point(bin.cx + bin.glass, bin.glassBottom)}L${point(bin.cx + bin.glass, bin.bodyTop)}`}
        fill="none" stroke={glassEdge} strokeWidth={1.6} strokeLinejoin="round" />
      <path d={`M${point(bin.cx - bin.lip, bin.lipTop)}L${point(bin.cx - bin.lip, bin.bodyTop)}A${bin.lip} ${binLipRy} 0 0 0 ${point(bin.cx + bin.lip, bin.bodyTop)}L${point(bin.cx + bin.lip, bin.lipTop)}Z`}
        fill={mixHex(colors.surface, colors.edge, 0.35)} stroke={glassEdge} strokeWidth={1.2} />
      <ellipse cx={bin.cx} cy={bin.lipTop} rx={bin.lip} ry={binLipRy} fill={mixHex(colors.soft, colors.edge, 0.45)} stroke={glassEdge} strokeWidth={1.2} />
      <path d={ellipseArc(bin.cx, bin.lipTop, bin.lip - 1.5, binLipRy - 0.5, true)} fill="none" stroke={colors.surface} strokeWidth={1.4} strokeOpacity={dark ? 0.35 : 0.95} />
    </g>

    {layout.layerLabels.map((layer) => <g key={`layer-${layer.index}`}>
      <Connector x1={layer.leader.x1} y1={layer.leader.y1} x2={layer.leader.x2} y2={layer.leader.y2} lineWidth={1} />
      <TextLines textLines={layer.amount} x={layout.layerX} y={layer.top} textColor={colors.strong} />
      <TextLines textLines={layer.name} x={layout.layerX} y={layer.top + layer.amount.height} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.heading} x={bin.cx} y={layout.headingTop} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={layout.total} x={bin.cx} y={layout.totalTop} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteTop} anchor="middle" textColor={colors.muted} />
  </g>;
}
