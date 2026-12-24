import React from "react";
import {
  englishLabels,
  Connector, Pill, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, contactShadow, diagonalFloorPoint, evenCeil, floorCirclePoint, isometricProjection,
  measurePill, mixHex, ringSectorFaces, roundCoordinate, styleGeometry, styleText, sumAmountProducts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.55, unitZ: 1 });
// The largest whole's floor radius, every pie's thickness, the floor angle the part's wedge is centred on (front right),
// how far it is pulled out along that angle, the contact shadow's spread, and how far the wedge's accent leans to the surface.
const PIE = Object.freeze({ radius: 150, thickness: 30, bisector: 135, pull: 16, shadow: 4, pastel: 0.06, rest: 0.62 });
// Text columns sit gap px under the lowest pie, up to text px wide and at least columnGap px apart, their lines lineGap
// apart; a change arrow keeps reach px clear of the amounts it joins and at least stem px of line each side of its pill.
// The key sits keyGap px under the text.
const LABEL = Object.freeze({ gap: 22, text: 200, columnGap: 36, lineGap: 3, reach: 10, stem: 14, keyGap: 22 });

const DEGREES_PER_PERCENT = 3.6;

function pieFaces(project, { radius, center, wedgeCenter, span }) {
  const start = PIE.bisector - span / 2, end = PIE.bisector + span / 2;
  const rest = ringSectorFaces(project, [...center, 0], 0, radius, end, start + 360, PIE.thickness);
  const wedge = ringSectorFaces(project, [...wedgeCenter, 0], 0, radius, start, end, PIE.thickness);
  if (!rest || !wedge) throw new RangeError("A growing pie's wedge and rest must both show on the page");
  const rim = (around, from, to) => Array.from({ length: 25 }, (_, index) => floorCirclePoint(around, radius, from + ((to - from) * index) / 24));
  const footprint = [center, wedgeCenter, ...rim(center, end, start + 360), ...rim(wedgeCenter, start, end)];
  return { rest, wedge, shadow: contactShadow(project, footprint, 0, PIE.shadow) };
}

const solidPoints = (pie) => [pie.shadow, pie.rest.top, pie.wedge.top, ...pie.rest.sides.map((side) => side.points), ...pie.wedge.sides.map((side) => side.points)].flat();

// A pie's floor geometry with its front edge on the shared front line (depth 0) and its centre `along` page units across.
function pieFloor(radius, span, along) {
  const center = diagonalFloorPoint([along / VIEW.unitX, -radius * Math.SQRT2]);
  return { radius, span, center, wedgeCenter: floorCirclePoint(center, PIE.pull, PIE.bisector) };
}

export function layoutGrowingPies({ valueLabel, partLabel, prefix = "", unit = "", periods }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const largest = Math.max(...periods.map((period) => period.value));
  const parts = periods.map((period) => sumAmountProducts([[period.value, period.sharePercent, 0.01]]));
  const changes = parts.slice(1).map((part, index) => sumAmountProducts([[part], [-1, parts[index]]]));
  const amount = amountFormatter([...periods.map((period) => period.value), ...parts, ...changes], { prefix, suffix: unit }, localize.language);
  const share = amountFormatter(periods.map((period) => period.sharePercent), { suffix: "%" }, localize.language);

  const texts = periods.map((period, index) => {
    const label = wrapLines(period.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const whole = wrapLines(`${valueLabel} ${amount(period.value)}`, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const part = wrapLines(`${partLabel} ${share(period.sharePercent)} = ${amount(parts[index])}`, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return { label, whole, part, width: Math.ceil(Math.max(label.width, whole.width, part.width)) };
  });
  const pills = changes.map((change) => measurePill(`${change > 0 ? "+" : ""}${amount(change)}`, { size: "sm", measureText }));

  const floors = periods.map((period) => ({ radius: PIE.radius * Math.sqrt(period.value / largest), span: period.sharePercent * DEGREES_PER_PERCENT }));
  const draft = isometricProjection({ x: 0, y: 0, ...VIEW });
  const reach = floors.map((floor) => {
    const xs = solidPoints(pieFaces(draft, pieFloor(floor.radius, floor.span, 0))).map(([x]) => x);
    return [-Math.min(...xs), Math.max(...xs)];
  });
  const halves = texts.map((text, index) => [Math.max(reach[index][0], text.width / 2), Math.max(reach[index][1], text.width / 2)]);
  const centers = halves.reduce((list, half, index) => {
    if (!index) return [half[0]];
    const previous = list[index - 1];
    const byColumns = previous + halves[index - 1][1] + LABEL.columnGap + half[0];
    const byArrow = previous + (texts[index - 1].part.width + texts[index].part.width) / 2 + 2 * (LABEL.reach + LABEL.stem) + pills[index - 1].width;
    return [...list, Math.max(byColumns, byArrow)];
  }, []);

  const draftPies = floors.map((floor, index) => pieFaces(draft, pieFloor(floor.radius, floor.span, centers[index])));
  const ys = draftPies.flatMap(solidPoints).map(([, y]) => y);
  const project = isometricProjection({ x: padding, y: roundCoordinate(padding - Math.min(...ys)), ...VIEW });
  const pies = floors.map((floor, index) => pieFaces(project, pieFloor(floor.radius, floor.span, centers[index])));
  const pieBottom = Math.max(...pies.flatMap(solidPoints).map(([, y]) => y));

  const textTop = pieBottom + LABEL.gap;
  const columns = texts.map((text, index) => {
    const x = roundCoordinate(padding + centers[index]);
    const wholeY = textTop + text.label.height + LABEL.lineGap, partY = wholeY + text.whole.height + LABEL.lineGap;
    return { text, x, labelY: roundCoordinate(textTop), wholeY: roundCoordinate(wholeY), partY: roundCoordinate(partY), bottom: partY + text.part.height };
  });
  const arrows = pills.map((pill, index) => {
    const from = columns[index], to = columns[index + 1];
    const y = roundCoordinate(from.partY + from.text.part.style.lineSpacing / 2);
    const x1 = roundCoordinate(from.x + from.text.part.width / 2 + LABEL.reach), x2 = roundCoordinate(to.x - to.text.part.width / 2 - LABEL.reach);
    return { x1, x2, y, pill, pillX: roundCoordinate((x1 + x2 - pill.width) / 2), pillY: roundCoordinate(y - pill.height / 2) };
  });

  const right = padding + centers.at(-1) + halves.at(-1)[1];
  const keyText = wrapEyebrow(localize("Pie area shows {0} · wedge angle shows {1} share", [valueLabel, partLabel]), { maxWidth: right - padding, measureText });
  const keyY = Math.max(...columns.map((column) => column.bottom)) + LABEL.keyGap;
  return {
    pies, columns, arrows,
    key: { text: keyText, x: roundCoordinate((padding + right) / 2), y: roundCoordinate(keyY) },
    width: evenCeil(right + padding),
    height: evenCeil(keyY + keyText.height + padding),
  };
}

export function GrowingPiesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const wedgeColor = mixHex(accent, colors.surface, PIE.pastel), restColor = mixHex(colors.muted, colors.surface, PIE.rest);
  const ink = accentShade(accent, theme);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.pies.map((pie, index) => <g key={index}>
      <SolidShadow points={pie.shadow} kind="contact" />
      <StyleSolid faces={pie.rest} color={restColor} treatment={paint} />
      <StyleSolid faces={pie.wedge} color={wedgeColor} treatment={paint} />
    </g>)}
    {layout.columns.map((column, index) => <g key={index}>
      <TextLines textLines={column.text.label} x={column.x} y={column.labelY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={column.text.whole} x={column.x} y={column.wholeY} anchor="middle" textColor={colors.muted} />
      <TextLines textLines={column.text.part} x={column.x} y={column.partY} anchor="middle" textColor={ink} />
    </g>)}
    {layout.arrows.map((arrow, index) => <g key={index}>
      <Connector x1={arrow.x1} y1={arrow.y} x2={arrow.x2} y2={arrow.y} head color={ink} lineWidth={1.5} />
      <Pill pill={arrow.pill} x={arrow.pillX} y={arrow.pillY} color={accent} />
    </g>)}
    <TextLines textLines={layout.key.text} x={layout.key.x} y={layout.key.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
