import React from "react";
import {
  Connector,
  DESIGN_STYLE_OPTIONS,
  SOLID_FACE_RADIUS,
  StyleShape,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  evenCeil,
  isometricProjection,
  pointOnCircle,
  prismFaceFills,
  roundCoordinate,
  styleGeometry,
  textOn,
  useTheme,
  visibleParts,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

const FORM = Object.freeze({ inner: 60, outer: 132, step: 6, maximum: 300, depth: 18, minimumStage: 100, margin: 16 });
const LABEL = Object.freeze({ inset: 10, titleWidth: 140, wordCap: 280, arrowGap: 12 });
const HEAD = Object.freeze({ length: 8, halfWidth: 4 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));
const rectangle = (x, y, width, height, inset = 0) => [[x - inset, y - inset], [x + width + inset, y - inset],
  [x + width + inset, y + height + inset], [x - inset, y + height + inset]];
const atCircle = (radius, angle, cx = 0, cy = 0) => pointOnCircle({ cx, cy, radius, angle });

function arcPoints(radius, start, end, extra = []) {
  const angles = [start, end, ...extra.filter(angle => angle > start && angle < end)];
  for (let angle = Math.ceil(start / 5) * 5; angle < end; angle += 5) if (angle > start) angles.push(angle);
  return [...new Set(angles)].sort((a, b) => a - b).map(angle => atCircle(radius, angle));
}

function sectorPoints(inner, outer, start, end, extra = []) {
  return [...arcPoints(outer, start, end, extra), ...arcPoints(inner, start, end).reverse()];
}

export function layoutAcquisitionLoop({ steps, subject, stages }, measureText, options) {
  const textStyle = styleText(options);
  const title = entry => wrapLines(entry.title, { style: textStyle.title,
    maxWidth: LABEL.titleWidth, wordCap: LABEL.wordCap, measureText });
  const entryTitles = [...steps, subject].map(title);
  const loopTitles = stages.map(title);
  let outer = FORM.outer;
  function captionsFit(radius) {
    return loopTitles.every((text, index) => {
      const points = sectorPoints(FORM.inner, radius, 270 + index * 120, 390 + index * 120);
      const [x, y] = atCircle((FORM.inner + radius) / 2, 330 + index * 120);
      return visibleParts(rectangle(x - text.width / 2, y - text.height / 2,
        text.width, text.height, LABEL.inset), [points]).length === 0;
    });
  }
  while (!captionsFit(outer) && outer < FORM.maximum) outer += FORM.step;
  if (!captionsFit(outer)) throw new TextFitError("The recurring titles cannot fit on the actual annular fronts");
  const neck = evenCeil(Math.max(outer - FORM.inner,
    ...entryTitles.map(text => text.height + LABEL.arrowGap + HEAD.halfWidth * 2 + LABEL.inset * 2)));
  const heights = [neck + 64, neck + 32, neck, neck];
  const widths = entryTitles.map(text => evenCeil(Math.max(FORM.minimumStage, text.width + LABEL.inset * 3)));
  const edges = [0];
  widths.forEach(width => edges.push(edges.at(-1) + width));
  const joinX = edges.at(-1);
  const centerX = joinX + outer;
  const contactAngle = Math.asin(neck / 2 / outer) * 180 / Math.PI;
  const contact = [270 - contactAngle, 270 + contactAngle];
  const outerDisk = arcPoints(outer, 0, 360, contact).map(([x, y]) => [x + centerX, y]);
  const entryOriginal = entryTitles.map((text, index) => ({ text, index,
    points: [[edges[index], -heights[index] / 2],
      [index === 2 ? centerX - FORM.inner : edges[index + 1], -heights[index + 1] / 2],
      [index === 2 ? centerX - FORM.inner : edges[index + 1], heights[index + 1] / 2],
      [edges[index], heights[index] / 2]],
  }));
  const customerParts = visibleParts(entryOriginal[2].points, [outerDisk]);
  if (customerParts.length !== 1 || customerParts[0].length !== 1) {
    throw new TextFitError("The shared threshold must retain one continuous entry throat against the loop contour");
  }
  const fronts = entryOriginal.map(entry => ({ ...entry,
    points: entry.index === 2 ? customerParts[0][0] : entry.points,
  }));
  const upperContact = atCircle(outer, contact[1], centerX);
  const entryRoof = [[0, -heights[0] / 2], [edges[1], -heights[1] / 2],
    [edges[2], -neck / 2], upperContact];

  const place = (offsetX, offsetY) => {
    const project = isometricProjection({ x: offsetX, y: offsetY, unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
    const front = ([x, y]) => project([x / 2, -x / 2, -y]);
    const back = ([x, y]) => project([x / 2, -x / 2 - FORM.depth, -y]);
    const wall = points => [...points.map(front), ...[...points].reverse().map(back)];
    const entries = fronts.map(entry => {
      const x = (edges[entry.index] + edges[entry.index + 1]) / 2;
      const y = -(entry.text.height + LABEL.arrowGap + HEAD.halfWidth * 2) / 2;
      const arrowY = y + entry.text.height + LABEL.arrowGap + HEAD.halfWidth;
      return { ...entry, points: entry.points.map(front),
        caption: { text: entry.text, x: roundCoordinate(offsetX + x - entry.text.width / 2),
          y: roundCoordinate(offsetY + y), width: entry.text.width, height: entry.text.height },
        arrow: { x1: roundCoordinate(offsetX + edges[entry.index] + LABEL.inset),
          x2: roundCoordinate(offsetX + edges[entry.index + 1] - LABEL.inset), y: roundCoordinate(offsetY + arrowY) },
      };
    });
    const recurring = loopTitles.map((text, index) => {
      const start = 270 + index * 120, end = start + 120;
      const points = sectorPoints(FORM.inner, outer, start, end, contact.flatMap(angle => [angle, angle + 360]))
        .map(([x, y]) => front([x + centerX, y]));
      const [x, y] = atCircle((FORM.inner + outer) / 2, start + 60, centerX);
      const caption = { text, x: roundCoordinate(offsetX + x - text.width / 2),
        y: roundCoordinate(offsetY + y - text.height / 2), width: text.width, height: text.height };
      const arc = { cx: roundCoordinate(offsetX + centerX), cy: offsetY,
        radius: outer - 12, start: end - 40, end: end - 16 };
      return { index, start, end, points, caption, arc };
    });
    [...entries, ...recurring].forEach(region => {
      if (visibleParts(rectangle(region.caption.x, region.caption.y,
        region.caption.width, region.caption.height, 4), [region.points]).length) {
        throw new TextFitError(`The complete ${region.caption.text.lines.join(" ")} title leaves its owned front`);
      }
    });
    const walls = [
      { kind: "roof", points: wall(entryRoof) },
      { kind: "outer", points: wall(arcPoints(outer, 330, 510).map(([x, y]) => [x + centerX, y])) },
      { kind: "inner", points: wall(arcPoints(FORM.inner, 150, 330).map(([x, y]) => [x + centerX, y])) },
    ];
    const seams = [1, 2].map(index => [[edges[index], -heights[index] / 2], [edges[index], heights[index] / 2]].map(front));
    const ringSeams = [270, 390, 510].map(angle => [atCircle(FORM.inner, angle, centerX), atCircle(outer, angle, centerX)].map(front));
    return { entries, recurring, walls, seams, ringSeams, offsetX, offsetY, centerX: offsetX + centerX,
      outer, inner: FORM.inner, neck, joinX: offsetX + joinX, edges, widths,
    };
  };
  const initial = place(0, 0);
  const points = [...initial.entries.flatMap(entry => entry.points), ...initial.recurring.flatMap(stage => stage.points),
    ...initial.walls.flatMap(wall => wall.points)];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return {
    ...place(roundCoordinate(FORM.margin - minX), roundCoordinate(FORM.margin - minY)),
    width: evenCeil(maxX - minX + FORM.margin * 2), height: evenCeil(maxY - minY + FORM.margin * 2),
  };
}

export function AcquisitionLoopBody({ layout, options }) {
  const theme = useTheme();
  const color = options.accent ?? theme.colors.accent;
  const fills = prismFaceFills(color, theme);
  const ink = textOn(fills.left);
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const caption = entry => <TextLines textLines={entry.text} x={entry.x} y={entry.y} />;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.walls.map(wall => <StyleShape key={wall.kind} points={wall.points}
      color={wall.kind === "inner" ? fills.right : fills.top} treatment={treatment}
      radius={SOLID_FACE_RADIUS} light={wall.kind === "roof" ? undefined : "round"} />)}
    {layout.entries.map(entry => <StyleShape key={entry.index} points={entry.points}
      color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright">
      {caption(entry.caption)}
      <Connector x1={entry.arrow.x1} y1={entry.arrow.y} x2={entry.arrow.x2} y2={entry.arrow.y}
        color={ink} lineWidth={1.5} head={HEAD} />
    </StyleShape>)}
    {layout.recurring.map(stage => <StyleShape key={stage.index} points={stage.points}
      color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright">
      {caption(stage.caption)}
      <Connector route="arc" arc={stage.arc} color={ink} lineWidth={1.5} head={HEAD} />
    </StyleShape>)}
    {[...layout.seams, ...layout.ringSeams].map((points, index) => <Connector key={index}
      x1={points[0][0]} y1={points[0][1]} x2={points[1][0]} y2={points[1][1]}
      color={ink} lineWidth={1} lineOpacity={0.5} head={false} />)}
  </g>;
}
