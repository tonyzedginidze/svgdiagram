import React from "react";
import {
  englishLabels,
  CONNECTOR_HEAD,
  Connector,
  LINE_WIDTHS,
  Marker,
  Pill,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  boxesOverlap,
  castShadow,
  contactShadow,
  cylinderFaces,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  markerExtent,
  measureLines,
  measurePill,
  mixHex,
  prismFaces,
  roundCoordinate,
  segmentBoxRange,
  shadowFootprint,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

// Cylinders stand along the floor's diagonal, a pitch apart in floor units, each a radius wide, so a jump has room to
// rise between neighbours. The tallest stands plotHeight pixels; every other height is exactly proportional on one zero
// floor. The footprint is sampled at footprintSides points for the floor and shadows; pastel moves the accent toward the
// card surface for the solid's body.
const CYLINDER = Object.freeze({ pitch: 2.4, radius: 0.5, minUnit: 40, plotHeight: 200, footprintSides: 24, contactSpread: 0.05, pastel: 0.4 });
// A value sits on its cylinder's round face, padding inside the visible strip below the top rim, using at most faceShare
// of the face's page width so the curve never crowds it; when any face is too short, every value moves to the plinth.
const FACE = Object.freeze({ padding: 8, faceShare: 0.78 });
// Each jump is a parabola from top centre to top centre whose apex rises clearance pixels above the higher top's rim, so
// the change chip at the apex clears that top; markers sit on the tops, and lines stop gap pixels short of them. The arc
// is sampled at samples points to test that no chip sits on a neighbouring jump.
const JUMP = Object.freeze({ clearance: 22, lineWidth: LINE_WIDTHS.regular, marker: "sm", gap: 1, samples: 32, chipGap: 6 });
// The floor's room behind the cast shadows, in front of and beside the cylinders (floor units), and the padding of the
// period labels on its front face.
const FLOOR = Object.freeze({ margin: { back: 0.35, front: 1, side: 0.45 }, labelPadding: 8, lineGap: 2 });
// How long a period label may run before wrapping, the gap between neighbouring labels, and how far the unit may widen
// while chips and jumps are kept apart.
const LABEL = Object.freeze({ maxWidth: 104, textGap: 14 });
const WIDEN = Object.freeze({ step: 4, attempts: 60 });

// The signed change from one period to the next, with its share of the earlier value in whole percent, never shown as
// no change when there is one.
export function changeText(previous, next, format, formatPercent = englishLabels.percent) {
  const delta = sumAmounts([next, -previous]);
  const percent = Math.round(Math.abs((delta / previous) * 100));
  const sign = delta > 0 ? "+" : delta < 0 ? "-" : "";
  return `${delta > 0 ? "+" : ""}${format(delta)} (${sign}${formatPercent(delta !== 0 && percent === 0 ? "<1" : percent)})`;
}

export function changeFormatter(bars, { prefix, suffix }, language) {
  const values = bars.map((bar) => bar.value);
  const deltas = values.slice(1).map((value, index) => sumAmounts([value, -values[index]]));
  return amountFormatter([...values, ...deltas], { prefix, suffix }, language);
}

function circleFootprint([u, v], radius) {
  return Array.from({ length: CYLINDER.footprintSides }, (_, index) => {
    const angle = (index * 2 * Math.PI) / CYLINDER.footprintSides;
    return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
  });
}

// The parabola y = apexY + a (x - apexX)^2 through both top centres whose apex sits at apexY: the apex divides the run
// in the ratio of the square roots of each end's drop.
function jumpParabola([ax, ay], [bx, by], apexY) {
  const dropA = Math.sqrt(ay - apexY), dropB = Math.sqrt(by - apexY);
  const apexX = ax + ((bx - ax) * dropA) / (dropA + dropB);
  const a = (ay - apexY) / (apexX - ax) ** 2;
  return { ax, bx, apexX, apexY, a, y: (x) => apexY + a * (x - apexX) ** 2 };
}

// The x on the parabola, moving from endX toward the apex, whose point lies distance pixels from the end's point.
function xAtDistance(parabola, endX, distance) {
  const endY = parabola.y(endX);
  let near = endX, far = parabola.apexX;
  for (let step = 0; step < 48; step++) {
    const middle = (near + far) / 2;
    if (Math.hypot(middle - endX, parabola.y(middle) - endY) < distance) near = middle;
    else far = middle;
  }
  return (near + far) / 2;
}

// The quadratic Bezier that is exactly the parabola between x0 and x1: its control point is where the two end tangents
// meet, halfway across.
function parabolaPath(parabola, x0, x1) {
  const y0 = parabola.y(x0), controlX = (x0 + x1) / 2;
  const controlY = y0 + 2 * parabola.a * (x0 - parabola.apexX) * (controlX - x0);
  const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
  return `M${point(x0, y0)}Q${point(controlX, controlY)} ${point(x1, parabola.y(x1))}`;
}

const chipBox = (chip) => ({ left: chip.x, top: chip.y, right: chip.x + chip.pill.width, bottom: chip.y + chip.pill.height });

// Whether every chip clears every other chip and every jump but its own.
function chipsClear(jumps) {
  const boxes = jumps.map((jump) => chipBox(jump.chip));
  if (boxes.some((box, index) => boxes.slice(index + 1).some((other) => boxesOverlap(box, other, JUMP.chipGap)))) return false;
  return jumps.every((jump, index) => boxes.every((box, other) => {
    if (other === index) return true;
    const area = { x: box.left - JUMP.chipGap, y: box.top - JUMP.chipGap, width: box.right - box.left + JUMP.chipGap * 2, height: box.bottom - box.top + JUMP.chipGap * 2 };
    return jump.samples.slice(1).every((point, step) => segmentBoxRange(jump.samples[step], point, area) === null);
  }));
}

export function layoutCylinderJumps({ bars, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = changeFormatter(bars, { prefix, suffix }, localize.language);
  const highest = Math.max(...bars.map((bar) => bar.value));
  const items = bars.map((bar) => ({
    value: measureLines([format(bar.value)], { style: style.title, measureText }),
    label: wrapLines(bar.label, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: Infinity, measureText }),
    height: roundCoordinate(valuePosition(bar.value, 0, highest) * CYLINDER.plotHeight),
  }));
  const chips = bars.slice(1).map((bar, index) => measurePill(changeText(bars[index].value, bar.value, format, localize.percent), { measureText }));
  const faceWidth = (unitX) => 2 * CYLINDER.radius * Math.SQRT2 * unitX;
  const onFaces = items.every((item) => item.height >= item.value.height + FACE.padding * 2);
  const faceUnit = Math.max(...items.map((item) => (item.value.width + FACE.padding * 2) / (FACE.faceShare * faceWidth(1))));
  const plinthUnit = Math.max(...items.map((item) => (Math.max(item.label.width, onFaces ? 0 : item.value.width) + LABEL.textGap) / CYLINDER.pitch));
  const blockHeight = Math.max(...items.map((item) => item.label.height + (onFaces ? 0 : FLOOR.lineGap + item.value.height)));
  const bandHeight = evenCeil(blockHeight + FLOOR.labelPadding * 2);
  const markerReach = markerExtent(JUMP.marker) + JUMP.gap;

  const build = (unitX) => {
    const unit = { unitX, unitY: unitX / Math.sqrt(3), unitZ: 1 };
    const floorProjection = isometricProjection({ x: 0, y: 0, ...unit });
    const rimDepth = CYLINDER.radius * Math.SQRT2 * unit.unitY;
    const stands = items.map((item, index) => {
      const center = diagonalFloorPoint([index * CYLINDER.pitch, 0]);
      const footprint = circleFootprint(center, CYLINDER.radius);
      return { center, footprint, shadow: shadowFootprint(floorProjection, footprint, item.height) };
    });
    const floorOutline = diagonalFloor(stands.flatMap((stand) => stand.footprint), stands.flatMap((stand) => stand.shadow), FLOOR.margin);

    const place = (project) => {
      const floor = prismFaces(project, floorOutline, -bandHeight, bandHeight);
      const frontY = Math.max(...floor.top.map(([, y]) => y));
      const labelY = roundCoordinate(frontY + (bandHeight - blockHeight) / 2);
      const cylinders = stands.map((stand, index) => {
        const item = items[index], [u, v] = stand.center;
        const [x, topY] = project([u, v, item.height]);
        return {
          faces: cylinderFaces(project, [u, v, 0], CYLINDER.radius, item.height),
          shadows: { cast: castShadow(project, stand.footprint, 0, item.height), contact: contactShadow(project, stand.footprint, 0, CYLINDER.contactSpread) },
          top: [x, topY],
          value: item.value,
          valueY: onFaces ? roundCoordinate(topY + rimDepth + FACE.padding) : roundCoordinate(labelY + item.label.height + FLOOR.lineGap),
          label: item.label,
          labelY,
        };
      });
      const jumps = chips.map((pill, index) => {
        const from = cylinders[index].top, to = cylinders[index + 1].top;
        const apexY = Math.min(from[1], to[1]) - rimDepth - JUMP.clearance - pill.height / 2;
        const parabola = jumpParabola(from, to, apexY);
        const startX = xAtDistance(parabola, from[0], markerReach);
        const endX = xAtDistance(parabola, to[0], markerReach);
        const last = index === chips.length - 1;
        const lineEndX = last ? xAtDistance(parabola, to[0], markerReach + CONNECTOR_HEAD.length) : endX;
        return {
          d: parabolaPath(parabola, startX, lineEndX),
          head: last && { x1: roundCoordinate(lineEndX), y1: roundCoordinate(parabola.y(lineEndX)), x2: roundCoordinate(endX), y2: roundCoordinate(parabola.y(endX)) },
          samples: Array.from({ length: JUMP.samples + 1 }, (_, step) => {
            const x = startX + ((endX - startX) * step) / JUMP.samples;
            return [roundCoordinate(x), roundCoordinate(parabola.y(x))];
          }),
          chip: { pill, x: roundCoordinate(parabola.apexX - pill.width / 2), y: roundCoordinate(apexY - pill.height / 2) },
        };
      });
      return { floor, cylinders, jumps };
    };
    return { unit, place, draft: place(floorProjection) };
  };

  let unitX = evenCeil(Math.max(CYLINDER.minUnit, faceUnit, plinthUnit));
  let built = build(unitX);
  for (let attempt = 0; !chipsClear(built.draft.jumps); attempt++) {
    if (attempt === WIDEN.attempts) throw new Error("Change chips could not be kept clear of neighbouring jumps");
    unitX += WIDEN.step;
    built = build(unitX);
  }

  const { draft } = built;
  const points = [
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.floor.top,
    ...draft.cylinders.flatMap((cylinder) => [...cylinder.faces.top, ...cylinder.shadows.cast]),
    ...draft.jumps.flatMap((jump) => { const box = chipBox(jump.chip); return [[box.left, box.top], [box.right, box.bottom]]; }),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    onFaces,
    ...built.place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...built.unit })),
  };
}

// Text placed inside a face or on the plinth, in the owning face's own strong text color.
function OwnedText({ textLines, x, y }) {
  const { colors } = useTheme();
  return <TextLines textLines={textLines} x={x} y={y} anchor="middle" textColor={colors.strong} />;
}

export function CylinderJumpsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const plinthText = <g>{layout.cylinders.map((cylinder, index) => <g key={index}>
    <OwnedText textLines={cylinder.label} x={cylinder.top[0]} y={cylinder.labelY} />
    {!layout.onFaces && <OwnedText textLines={cylinder.value} x={cylinder.top[0]} y={cylinder.valueY} />}
  </g>)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: plinthText }} />
    {layout.cylinders.map((cylinder, index) => <SolidShadow key={index} kind="cast" points={cylinder.shadows.cast} />)}
    {layout.cylinders.map((cylinder, index) => <SolidShadow key={index} kind="contact" points={cylinder.shadows.contact} />)}
    {layout.cylinders.map((cylinder, index) => (
      <StyleSolid key={index} faces={cylinder.faces} color={mixHex(accent, theme.colors.surface, CYLINDER.pastel)} treatment={paint}
        labels={layout.onFaces ? { round: <OwnedText textLines={cylinder.value} x={cylinder.top[0]} y={cylinder.valueY} /> } : {}} />
    ))}
    {layout.jumps.map((jump, index) => <g key={index}>
      <path d={jump.d} fill="none" stroke={accent} strokeWidth={JUMP.lineWidth} strokeLinecap="round" />
      {jump.head && <Connector {...jump.head} color={accent} lineWidth={JUMP.lineWidth} head />}
    </g>)}
    {layout.cylinders.map((cylinder, index) => <Marker key={index} x={cylinder.top[0]} y={cylinder.top[1]} size={JUMP.marker} color={accent} />)}
    {layout.jumps.map((jump, index) => <Pill key={index} pill={jump.chip.pill} x={jump.chip.x} y={jump.chip.y} color={accent} />)}
  </g>;
}
