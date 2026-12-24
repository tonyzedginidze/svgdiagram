import React from "react";
import {
  englishLabels,
  Connector,
  LINE_WIDTHS,
  PlotAnnotation,
  Surface,
  TextLines,
  TitleBlock,
  amountFormatter,
  anyBoxesOverlap,
  evenCeil,
  itemColors,
  measureLines,
  placeRadialLabel,
  plotAnnotationCorners,
  pointOnCircle,
  rampColors,
  radialBounds,
  roundCoordinate,
  sectorPath,
  styleGeometry,
  styleText,
  useTheme,
  valueScale,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Plot geometry before text scaling.
const ROSE = Object.freeze({
  radius: 150, // smallest outer reference ring
  growth: 6, // radius step while labels or ring values collide
  ticks: 5, // reference rings requested from the value scale
  labelWidth: 110, // widest rim label before wrapping
  labelWordCap: 260,
  captionWidth: 360,
  ringLabelGap: 3, // clearance between neighbouring ring values
  rimWidth: 2, // value edge drawn inside each sector's arc
  faintest: 0.86, // fill mix toward the surface at zero
  deepest: 0.4, // fill mix toward the surface at the scale maximum
  shades: 101, // fill steps between zero and the scale maximum
  seamWidth: 2, // panel-coloured seam between sectors
});

const AREA_NOTE = "Sector area is proportional to value";

function placeLabels(blocks, angles, radius, gap) {
  return blocks.map((block, index) => {
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle: angles[index] });
    return placeRadialLabel({ x, y, angle: angles[index], offset: gap, width: block.width, height: block.height, discs: [{ x: 0, y: 0, radius: radius + gap / 2 }] });
  });
}

export function layoutRose({ segments, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const values = segments.map((segment) => segment.value);
  const scale = valueScale([0, ...values], { ticks: ROSE.ticks });
  const formatValue = amountFormatter(values, { prefix, suffix }, localize.language);
  const formatTick = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const step = 360 / segments.length;
  const angles = segments.map((_, index) => (index + 0.5) * step);
  const blocks = segments.map((segment) => wrapTitleBlock({ title: segment.label, description: formatValue(segment.value) }, {
    maxWidth: ROSE.labelWidth * textScale, wordCap: ROSE.labelWordCap * textScale, measureText, style,
  }));
  const rings = scale.ticks.filter((tick) => tick > 0).map((tick) => ({ tick, text: measureLines([formatTick(tick)], { style: style.description, measureText }) }));
  const radiusAt = (outer, value) => outer * Math.sqrt(value / scale.max);
  // Ring values run along the seam whose neighbouring sectors reach least far, so they sit over the bare rings.
  const seamValue = (index) => Math.max(values[index], values[(index + values.length - 1) % values.length]);
  const seamIndex = values.reduce((best, _, index) => (seamValue(index) < seamValue(best) ? index : best), 0);
  const seamAngle = seamIndex * step;
  const ringBoxes = (outer) => rings.map((ring) => {
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: radiusAt(outer, ring.tick), angle: seamAngle });
    const left = x - ring.text.width / 2, top = y - ring.text.height / 2;
    return { left, top, right: left + ring.text.width, bottom: top + ring.text.height };
  });
  const ringsClear = (outer, labels) => {
    const marks = ringBoxes(outer);
    return !anyBoxesOverlap(marks, ROSE.ringLabelGap * 2) && marks.every((mark) => labels.every((label) => !anyBoxesOverlap([mark, label], ROSE.ringLabelGap * 2)));
  };

  let outer = ROSE.radius * textScale, boxes = placeLabels(blocks, angles, outer, gap);
  while (anyBoxesOverlap(boxes, gap / 2) || !ringsClear(outer, boxes)) {
    outer += ROSE.growth;
    boxes = placeLabels(blocks, angles, outer, gap);
  }

  const caption = wrapTitleBlock({ title: valueLabel, description: localize(AREA_NOTE) }, { maxWidth: ROSE.captionWidth * textScale, wordCap: ROSE.captionWidth * textScale, measureText, style });
  const plot = radialBounds(boxes, [{ x: 0, y: 0, radius: outer }]);
  const plotWidth = plot.right - plot.left;
  const width = evenCeil(Math.max(plotWidth, caption.width) + padding * 2);
  const cx = roundCoordinate(width / 2 - (plot.left + plotWidth / 2));
  const cy = roundCoordinate(padding - plot.top);
  const captionTop = roundCoordinate(cy + plot.bottom + gap * 1.5);

  const sectors = segments.map((segment, index) => ({
    ...segment,
    start: index * step,
    end: (index + 1) * step,
    radius: roundCoordinate(radiusAt(outer, segment.value)),
    depth: segment.value / scale.max,
    block: blocks[index],
    box: { ...boxes[index], textX: roundCoordinate(boxes[index].textX + cx), top: roundCoordinate(boxes[index].top + cy) },
  }));
  sectors.forEach((sector) => {
    if (sector.value > 0 && !(sector.radius > 0)) throw new RangeError(`Segment ${sector.label} cannot retain its positive area`);
  });

  const ringMarks = rings.map((ring, index) => {
    const box = ringBoxes(outer)[index];
    const x = roundCoordinate(box.left + cx), y = roundCoordinate(box.top + cy);
    return { ...ring, radius: roundCoordinate(radiusAt(outer, ring.tick)), x, y, corners: plotAnnotationCorners({ x, y, width: ring.text.width, height: ring.text.height }) };
  });

  return {
    sectors,
    rings: ringMarks,
    outer: roundCoordinate(outer),
    cx,
    cy,
    caption,
    captionTop,
    width,
    height: evenCeil(captionTop + caption.height + padding),
  };
}

export function RoseBody({ layout: l, options }) {
  const theme = useTheme();
  const colors = itemColors(l.sectors.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const fills = l.sectors.map((sector, index) => rampColors(colors[index], ROSE.shades, { faintest: ROSE.faintest, deepest: ROSE.deepest, theme })[Math.round(sector.depth * (ROSE.shades - 1))]);
  const seamReach = (index) => Math.max(l.sectors[index].radius, l.sectors[(index + l.sectors.length - 1) % l.sectors.length].radius);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      {l.sectors.map((sector, index) => sector.radius > 0 && (
        <path key={`fill-${index}`} d={sectorPath({ cx: l.cx, cy: l.cy, inner: 0, outer: sector.radius, start: sector.start, end: sector.end })} fill={fills[index]} />
      ))}
      {l.rings.map((ring, index) => (
        <Connector key={`ring-${index}`} route="arc" arc={{ cx: l.cx, cy: l.cy, radius: ring.radius, start: 0, end: 360 }} color={index === l.rings.length - 1 ? theme.colors.line : theme.colors.edge} lineWidth={LINE_WIDTHS.hairline} />
      ))}
      {l.sectors.map((sector, index) => sector.radius > ROSE.rimWidth && (
        <Connector key={`rim-${index}`} route="arc" arc={{ cx: l.cx, cy: l.cy, radius: sector.radius - ROSE.rimWidth / 2, start: sector.start, end: sector.end }} color={colors[index]} lineWidth={ROSE.rimWidth} cap="butt" />
      ))}
      {l.sectors.map((sector, index) => {
        const reach = seamReach(index);
        if (!(reach > 0)) return null;
        const [x2, y2] = pointOnCircle({ cx: l.cx, cy: l.cy, radius: reach, angle: sector.start });
        return <Connector key={`seam-${index}`} x1={l.cx} y1={l.cy} x2={x2} y2={y2} head={false} color={theme.colors.soft} lineWidth={ROSE.seamWidth} />;
      })}
      {l.rings.map((ring, index) => (
        <PlotAnnotation key={`tick-${index}`} x={ring.x} y={ring.y} width={ring.text.width} height={ring.text.height}>
          <TextLines textLines={ring.text} x={ring.x} y={ring.y} textColor={theme.colors.muted} />
        </PlotAnnotation>
      ))}
      {l.sectors.map((sector, index) => (
        <TitleBlock key={`label-${index}`} titleBlock={sector.block} x={sector.box.textX} y={sector.box.top} anchor={sector.box.anchor} />
      ))}
      <TitleBlock titleBlock={l.caption} x={l.width / 2} y={l.captionTop} anchor="middle" />
    </g>
  );
}
