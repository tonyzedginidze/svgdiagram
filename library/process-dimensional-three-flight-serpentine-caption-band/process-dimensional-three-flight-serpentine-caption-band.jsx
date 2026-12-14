import React from "react";
import {
  SOLID_FACE_RADIUS,
  StyleShape,
  TextFitError,
  TitleBlock,
  TYPE_SCALE,
  evenCeil,
  intersectParts,
  isometricProjection,
  pointOnCircle,
  prismFaceFills,
  roundCoordinate,
  styleGeometry,
  useTheme,
  visibleParts,
  wrapTitleBlock,
  styleText,
} from "svgdiagram-ai/kit";

const BAND = Object.freeze({
  captionWidth: 224,
  minimumSpan: 232,
  minimumThickness: 80,
  flightGap: 44,
  padding: 16,
  depth: 14,
  headRatio: 0.65,
  quarterSamples: 24,
  margin: 16,
  maximumWidth: 1000,
  maximumHeight: 520,
});
const TREATMENT = Object.freeze({
  cardFill: "solid",
  borderWeight: "none",
  shadow: "none",
  spacing: "compact",
  cardShape: "square",
});
const rectangle = ({ x, y, width, height }, inset = 0) => [
  [x - inset, y - inset],
  [x + width + inset, y - inset],
  [x + width + inset, y + height + inset],
  [x - inset, y + height + inset],
];

function arcPoints(cx, cy, radius, start, end) {
  const intervals = Math.round(Math.abs(end - start) / 90 * BAND.quarterSamples);
  return Array.from({ length: intervals + 1 }, (_, index) => pointOnCircle({
    cx,
    cy,
    radius,
    angle: start + (end - start) * index / intervals,
  }));
}

function joinedOutline(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

export function layoutSerpentineProcess({ stages }, measureText, options) {
  const textStyle = styleText(options);
  const texts = stages.map((stage) => wrapTitleBlock(stage, {
    style: { title: textStyle.title, description: TYPE_SCALE.body, gap: 6 },
    maxWidth: BAND.captionWidth,
    wordCap: Infinity,
    measureText,
  }));
  const thickness = evenCeil(Math.max(BAND.minimumThickness, ...texts.map(({ height }) => height + BAND.padding * 2)));
  const span = evenCeil(Math.max(BAND.minimumSpan, ...texts.map(({ width }) => width + BAND.padding * 2)));
  const radius = (thickness + BAND.flightGap) / 2;
  const outer = radius + thickness / 2;
  const inner = radius - thickness / 2;
  const firstTurnY = thickness / 2 + radius;
  const secondTurnY = thickness / 2 + radius * 3;
  const head = evenCeil(thickness * BAND.headRatio);
  const lastTop = radius * 4;
  const tip = [span + head, lastTop + thickness / 2];

  const outlines = [
    joinedOutline([
      [0, 0], [span, 0],
      ...arcPoints(span, firstTurnY, outer, 0, 90),
      ...arcPoints(span, firstTurnY, inner, 90, 0),
      [0, thickness],
    ]),
    joinedOutline([
      ...arcPoints(span, firstTurnY, outer, 90, 180),
      [0, radius * 2 + thickness],
      ...arcPoints(0, secondTurnY, inner, 0, -90),
      ...arcPoints(0, secondTurnY, outer, -90, 0),
      [span, radius * 2],
      ...arcPoints(span, firstTurnY, inner, 180, 90),
    ]),
    joinedOutline([
      ...arcPoints(0, secondTurnY, outer, -90, -180),
      [span, lastTop + thickness], tip, [span, lastTop],
      ...arcPoints(0, secondTurnY, inner, 180, 270),
    ]),
  ];
  const outline = joinedOutline([
    [0, 0], [span, 0],
    ...arcPoints(span, firstTurnY, outer, 0, 180),
    [0, radius * 2 + thickness],
    ...arcPoints(0, secondTurnY, inner, 0, -180),
    [span, lastTop], tip, [span, lastTop + thickness],
    ...arcPoints(0, secondTurnY, outer, 180, 360),
    [span, radius * 2],
    ...arcPoints(span, firstTurnY, inner, 180, 0),
    [0, thickness],
  ]);

  function place(offsetX = 0, offsetY = 0) {
    const project = isometricProjection({ x: offsetX, y: offsetY, unitX: 1, unitZ: 1 });
    const at = ([x, y], back = 0) => project([x / 2, -x / 2 - back, -y]);
    const front = outline.map((point) => at(point));
    const wallRuns = [];
    outline.forEach((point, index) => {
      const next = outline[(index + 1) % outline.length];
      const edgeX = next[0] - point[0];
      const edgeY = next[1] - point[1];
      const outside = -edgeX * BAND.depth / Math.sqrt(3) - edgeY * BAND.depth;
      if (outside >= 0) return;
      const previous = wallRuns.at(-1);
      if (previous?.lastIndex === index - 1) {
        previous.front.push(at(next));
        previous.back.push(at(next, BAND.depth));
        previous.lastIndex = index;
      } else {
        wallRuns.push({
          lastIndex: index,
          front: [at(point), at(next)],
          back: [at(point, BAND.depth), at(next, BAND.depth)],
        });
      }
    });
    const walls = wallRuns.map(({ front, back }) => joinedOutline([...front, ...[...back].reverse()]));
    const flights = texts.map((text, index) => ({
      index,
      text,
      owner: outlines[index].map((point) => at(point)),
      plate: {
        x: offsetX,
        y: offsetY + index * radius * 2,
        width: span,
        height: thickness,
      },
      x: roundCoordinate(offsetX + (span - text.width) / 2),
      y: roundCoordinate(offsetY + index * radius * 2 + (thickness - text.height) / 2),
      width: text.width,
      height: text.height,
    }));
    for (const flight of flights) {
      const completeCaption = rectangle(flight, 8);
      if (visibleParts(completeCaption, [flight.owner]).length
        || visibleParts(completeCaption, [rectangle(flight.plate)]).length) {
        throw new TextFitError("Every complete phase caption must stay in its own broad horizontal flight");
      }
      if (walls.some((wall) => intersectParts(completeCaption, wall).length)) {
        throw new TextFitError("The projected solid return must not obscure any phase caption");
      }
    }
    return { front, walls, flights, tip: at(tip), offsetX, offsetY };
  }

  const initial = place();
  const points = [initial.front, ...initial.walls].flat();
  const minX = Math.min(...points.map(([x]) => x));
  const maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y));
  const maxY = Math.max(...points.map(([, y]) => y));
  const width = evenCeil(maxX - minX + BAND.margin * 2);
  const height = evenCeil(maxY - minY + BAND.margin * 2);
  if (width > BAND.maximumWidth || height > BAND.maximumHeight) {
    throw new TextFitError("The complete three-phase process captions cannot fit a compact serpentine band");
  }
  return {
    ...place(roundCoordinate(BAND.margin - minX), roundCoordinate(BAND.margin - minY)),
    width,
    height,
    span,
    thickness,
    radius,
    inner,
    outer,
    firstTurnY,
    secondTurnY,
    depth: BAND.depth,
  };
}

export function SerpentineProcessBody({ layout, options }) {
  const theme = useTheme();
  const fills = prismFaceFills(options.accent || theme.colors.accent, theme);
  const treatment = styleGeometry(TREATMENT);
  return <g>
    {layout.walls.map((points, index) => <StyleShape key={index} points={points} color={fills.top} treatment={treatment} radius={SOLID_FACE_RADIUS} />)}
    <StyleShape points={layout.front} color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright">
      {layout.flights.map((flight) => <TitleBlock key={flight.index} titleBlock={flight.text} x={flight.x + flight.width / 2} y={flight.y} anchor="middle" />)}
    </StyleShape>
  </g>;
}
