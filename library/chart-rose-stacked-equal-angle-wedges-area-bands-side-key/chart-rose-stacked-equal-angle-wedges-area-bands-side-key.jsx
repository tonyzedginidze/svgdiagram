import React from "react";
import {
  englishLabels,
  Connector,
  LINE_WIDTHS,
  LegendItem,
  PlotAnnotation,
  Surface,
  TextLines,
  TitleBlock,
  amountFormatter,
  anyBoxesOverlap,
  evenCeil,
  legendColumns,
  measureLegendItem,
  measureLines,
  placeRadialLabel,
  pointOnCircle,
  radialBounds,
  rampColors,
  roundCoordinate,
  sectorPath,
  seriesColors,
  shareTexts,
  sharesOf,
  styleGeometry,
  styleText,
  sumAmounts,
  textOn,
  useTheme,
  valueScale,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Plot geometry before text scaling.
const ROSE = Object.freeze({
  radius: 150, // smallest outer reference ring
  growth: 6, // radius step while labels or ring values collide
  ticks: [4, 5, 6, 7], // reference ring counts tried; the scale reaching least past the largest total wins
  labelledRings: 3, // most ring values shown on the chosen seam
  labelWidth: 110, // widest rim label before wrapping
  labelWordCap: 260,
  ringLabelGap: 3, // clearance between neighbouring ring values
  seamWidth: 2, // panel-coloured seam between wedges
  bandSeamWidth: 1.5, // panel-coloured seam between stacked bands
  bandInset: 3, // clearance between a band value and its band's edges
  faintest: 0.7, // outermost band's mix toward the surface
  deepest: 0.08, // innermost band's mix toward the surface
});

// The side key beside the rose.
const KEY = Object.freeze({
  labelWidth: 150,
  labelWordCap: 240,
  captionWidth: 260,
  rowGap: 10,
});

const AREA_NOTE = "Band areas are proportional to values, stacked from the centre";

function placeLabels(blocks, angles, radius, gap) {
  return blocks.map((block, index) => {
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle: angles[index] });
    return placeRadialLabel({ x, y, angle: angles[index], offset: gap, width: block.width, height: block.height, discs: [{ x: 0, y: 0, radius: radius + gap / 2 }] });
  });
}

const degrees = (dx, dy) => ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;

// Whether a text box centred at (x, y) lies fully inside the annular sector, clear of its edges by inset.
function fitsBand({ x, y, width, height }, { inner, outer, start, end }, inset) {
  const corners = [[x - width / 2, y - height / 2], [x + width / 2, y - height / 2], [x - width / 2, y + height / 2], [x + width / 2, y + height / 2]];
  return corners.every(([cx, cy]) => {
    const radius = Math.hypot(cx, cy);
    const angle = degrees(cx, cy);
    const arcInset = (inset / Math.max(radius, 1)) * (180 / Math.PI);
    return radius >= inner + inset && radius <= outer - inset && angle >= start + arcInset && angle <= end - arcInset;
  });
}

export function layoutStackedRose({ categories, series, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const totals = categories.map((_, index) => sumAmounts(series.map((entry) => entry.values[index])));
  const seriesTotals = series.map((entry) => sumAmounts(entry.values));
  const scale = ROSE.ticks.map((ticks) => valueScale([0, ...totals], { ticks })).reduce((best, candidate) => (candidate.max < best.max ? candidate : best));
  const formatValue = amountFormatter([...series.flatMap((entry) => entry.values), ...totals, ...seriesTotals], { prefix, suffix }, localize.language);
  const formatTick = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const step = 360 / categories.length;
  const angles = categories.map((_, index) => (index + 0.5) * step);
  const blocks = categories.map((label, index) => wrapTitleBlock({ title: label, description: formatValue(totals[index]) }, {
    maxWidth: ROSE.labelWidth * textScale, wordCap: ROSE.labelWordCap * textScale, measureText, style,
  }));
  const ringTicks = scale.ticks.filter((tick) => tick > 0);
  const ringTexts = ringTicks.map((tick) => measureLines([formatTick(tick)], { style: style.description, measureText }));
  const radiusAt = (outer, value) => outer * Math.sqrt(value / scale.max);
  const ringBox = (outer, index, angle) => {
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: radiusAt(outer, ringTicks[index]), angle });
    const { width, height } = ringTexts[index];
    return { left: x - width / 2, top: y - height / 2, right: x + width / 2, bottom: y + height / 2 };
  };
  // A ring value is clear when its whole box lies beyond the paint of every wedge it spans and off every rim label.
  const clearOfPaint = (outer, box) => {
    const nearest = Math.hypot(Math.max(box.left, -box.right, 0), Math.max(box.top, -box.bottom, 0));
    if (!(nearest > 0)) return false;
    const corners = [[box.left, box.top], [box.right, box.top], [box.left, box.bottom], [box.right, box.bottom]].map(([x, y]) => degrees(x, y));
    const wraps = Math.max(...corners) - Math.min(...corners) > 180;
    const span = corners.map((angle) => (wraps && angle < 180 ? angle + 360 : angle));
    const [from, to] = [Math.min(...span), Math.max(...span)];
    const reach = Math.max(...totals.map((total, index) => {
      const touches = [0, 360].some((turn) => index * step + turn < to && (index + 1) * step + turn > from);
      return touches ? radiusAt(outer, total) : 0;
    }));
    return nearest >= reach + ROSE.ringLabelGap * 2;
  };
  // On one seam, the ring values that clear paint, rim labels and each other, outermost first, at most ROSE.labelledRings.
  const seamMarks = (outer, labels, seam) => {
    const marks = [];
    for (let index = ringTicks.length - 1; index >= 0 && marks.length < ROSE.labelledRings; index -= 1) {
      const box = ringBox(outer, index, seam * step);
      const clear = clearOfPaint(outer, box) && [...labels, ...marks.map((mark) => mark.box)].every((other) => !anyBoxesOverlap([box, other], ROSE.ringLabelGap * 2));
      if (clear) marks.push({ index, box });
    }
    return marks;
  };
  const bestMarks = (outer, labels) => categories.map((_, seam) => seamMarks(outer, labels, seam)).reduce((best, marks) => (marks.length > best.length ? marks : best));

  let outer = ROSE.radius * textScale, boxes = placeLabels(blocks, angles, outer, gap), marks = bestMarks(outer, boxes);
  while (anyBoxesOverlap(boxes, gap / 2) || !marks.length) {
    outer += ROSE.growth;
    boxes = placeLabels(blocks, angles, outer, gap);
    marks = bestMarks(outer, boxes);
  }

  const wedges = categories.map((label, index) => {
    const start = index * step, end = (index + 1) * step;
    let reached = 0;
    const bands = series.map((entry, seriesIndex) => {
      const value = entry.values[index];
      const innerValue = reached;
      reached = sumAmounts([reached, value]);
      const inner = radiusAt(outer, innerValue), bandOuter = radiusAt(outer, reached);
      if (value > 0 && !(bandOuter > inner)) throw new RangeError(`${entry.name} in ${label} cannot retain its positive area`);
      const text = value > 0 ? measureLines([formatValue(value)], { style: style.description, measureText }) : null;
      const mid = (inner + bandOuter) / 2;
      const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: mid, angle: (start + end) / 2 });
      const fits = !text || fitsBand({ x, y, width: text.width, height: text.height }, { inner, outer: bandOuter, start, end }, ROSE.bandInset);
      return { seriesIndex, value, inner, outer: bandOuter, text, fits, x, y };
    });
    return { label, total: totals[index], start, end, bands };
  });

  // Band values show only when every positive band holds its own, so no band reads as unlabelled by omission.
  const allFit = wedges.every((wedge) => wedge.bands.every((band) => band.fits));
  wedges.forEach((wedge) => wedge.bands.forEach((band) => { if (!allFit) band.text = null; }));

  const ringMarks = ringTicks.map((tick, index) => {
    const mark = marks.find((candidate) => candidate.index === index);
    return { radius: radiusAt(outer, tick), text: mark ? ringTexts[index] : null, box: mark?.box ?? null };
  });
  const plot = radialBounds(boxes, [{ x: 0, y: 0, radius: outer }]);

  const caption = wrapTitleBlock({ title: valueLabel, description: localize(AREA_NOTE) }, { maxWidth: KEY.captionWidth * textScale, wordCap: KEY.captionWidth * textScale, measureText, style });
  const shares = shareTexts(seriesTotals, localize.language);
  const entries = series.map((entry, index) => measureLegendItem(
    { label: entry.name, value: formatValue(seriesTotals[index]), secondary: shares[index] },
    { maxWidth: KEY.labelWidth * textScale, wordCap: KEY.labelWordCap * textScale, measureText },
  ));
  const columns = legendColumns(entries);
  const keyGap = KEY.rowGap * textScale;
  const keyHeight = sumAmounts(entries.map((entry) => entry.height)) + keyGap * (entries.length - 1);
  const sideWidth = Math.max(caption.width, columns.width);
  const sideHeight = caption.height + gap * 1.5 + keyHeight;

  const plotWidth = plot.right - plot.left, plotHeight = plot.bottom - plot.top;
  const bodyHeight = Math.max(plotHeight, sideHeight);
  const cx = roundCoordinate(padding - plot.left);
  const cy = roundCoordinate(padding + (bodyHeight - plotHeight) / 2 - plot.top);
  const sideX = roundCoordinate(padding + plotWidth + gap * 3);
  const sideTop = roundCoordinate(padding + (bodyHeight - sideHeight) / 2);
  let rowTop = sideTop + caption.height + gap * 1.5;
  const keyRows = entries.map((entry) => {
    const row = { entry, y: roundCoordinate(rowTop) };
    rowTop += entry.height + keyGap;
    return row;
  });

  const at = (value) => roundCoordinate(value);
  return {
    cx,
    cy,
    outer: at(outer),
    wedges: wedges.map((wedge, index) => ({
      ...wedge,
      bands: wedge.bands.map((band) => ({ ...band, inner: at(band.inner), outer: at(band.outer), x: at(band.x + cx), y: at(band.y + cy) })),
      block: blocks[index],
      box: { ...boxes[index], textX: at(boxes[index].textX + cx), top: at(boxes[index].top + cy) },
    })),
    rings: ringMarks.map((ring) => {
      if (!ring.text) return { text: null, radius: at(ring.radius) };
      const x = at(ring.box.left + cx), y = at(ring.box.top + cy);
      return { text: ring.text, radius: at(ring.radius), x, y };
    }),
    seriesCount: series.length,
    caption,
    sideX,
    sideTop,
    keyRows,
    columns,
    width: evenCeil(sideX + sideWidth + padding),
    height: evenCeil(bodyHeight + padding * 2),
  };
}

export function StackedRoseBody({ layout: l, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  // Innermost band deepest, so the stack reads outward from the centre.
  const fills = options.colors === "palette"
    ? seriesColors(l.seriesCount, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(accent, l.seriesCount, { faintest: ROSE.faintest, deepest: ROSE.deepest, theme }).reverse();
  const wedgeReach = (wedge) => wedge.bands.at(-1).outer;
  const seamReach = (index) => Math.max(wedgeReach(l.wedges[index]), wedgeReach(l.wedges[(index + l.wedges.length - 1) % l.wedges.length]));
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      {l.wedges.map((wedge, index) => wedge.bands.map((band) => band.outer > band.inner && (
        <path key={`band-${index}-${band.seriesIndex}`} d={sectorPath({ cx: l.cx, cy: l.cy, inner: band.inner, outer: band.outer, start: wedge.start, end: wedge.end })} fill={fills[band.seriesIndex]} />
      )))}
      {l.rings.map((ring, index) => (
        <Connector key={`ring-${index}`} route="arc" arc={{ cx: l.cx, cy: l.cy, radius: ring.radius, start: 0, end: 360 }} color={index === l.rings.length - 1 ? theme.colors.line : theme.colors.edge} lineWidth={LINE_WIDTHS.hairline} />
      ))}
      {l.wedges.map((wedge, index) => wedge.bands.slice(0, -1).map((band) => band.outer > band.inner && band.outer < wedgeReach(wedge) && (
        <Connector key={`band-seam-${index}-${band.seriesIndex}`} route="arc" arc={{ cx: l.cx, cy: l.cy, radius: band.outer, start: wedge.start, end: wedge.end }} color={theme.colors.soft} lineWidth={ROSE.bandSeamWidth} cap="butt" />
      )))}
      {l.wedges.map((wedge, index) => {
        const reach = seamReach(index);
        if (!(reach > 0)) return null;
        const [x2, y2] = pointOnCircle({ cx: l.cx, cy: l.cy, radius: reach, angle: wedge.start });
        return <Connector key={`seam-${index}`} x1={l.cx} y1={l.cy} x2={x2} y2={y2} head={false} color={theme.colors.soft} lineWidth={ROSE.seamWidth} />;
      })}
      {l.wedges.map((wedge, index) => wedge.bands.map((band) => band.text && (
        <TextLines key={`value-${index}-${band.seriesIndex}`} textLines={band.text} x={band.x} y={band.y - band.text.height / 2} anchor="middle" textColor={textOn(fills[band.seriesIndex])} />
      )))}
      {l.rings.map((ring, index) => ring.text && (
        <PlotAnnotation key={`tick-${index}`} x={ring.x} y={ring.y} width={ring.text.width} height={ring.text.height}>
          <TextLines textLines={ring.text} x={ring.x} y={ring.y} textColor={theme.colors.muted} />
        </PlotAnnotation>
      ))}
      {l.wedges.map((wedge, index) => (
        <TitleBlock key={`label-${index}`} titleBlock={wedge.block} x={wedge.box.textX} y={wedge.box.top} anchor={wedge.box.anchor} />
      ))}
      <TitleBlock titleBlock={l.caption} x={l.sideX} y={l.sideTop} />
      {l.keyRows.map((row, index) => (
        <LegendItem key={`key-${index}`} legendItem={row.entry} x={l.sideX} y={row.y} color={fills[index]} columns={l.columns} />
      ))}
    </g>
  );
}
