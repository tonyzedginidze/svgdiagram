import React from "react";
import {
  Connector,
  PlotAnnotation,
  StyleSolid,
  TextLines,
  TYPE_SCALE,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  mixHex,
  plotAnnotationCorners,
  prismFaces,
  styleGeometry,
  useTheme,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

// Lane rows stay conventional; shallow projected roofs provide depth without changing the workflow's reading order.
const LANE = Object.freeze({
  margin: 18,
  padding: 12,
  headerGap: 22,
  taskDepth: 24,
  depth: 54,
  side: 12,
  thickness: 10,
  rowGap: 22,
  depthSkew: 0.7,
});
// The corridor is reserved between complete projected silhouettes, including both roofs and side faces.
const ROUTE = Object.freeze({ gap: 74, clearance: 12, headLength: 9, headHalfWidth: 4 });
const TREATMENT = Object.freeze({
  cardFill: "solid",
  borderWeight: "none",
  shadow: "none",
  spacing: "compact",
  cardShape: "square",
});

function facePoints(faces) {
  return [...faces.top, ...faces.sides.flatMap(({ points }) => points)];
}

export function layoutHandoffs(parameters, measureText, options) {
  const textStyle = styleText(options);
  const headings = parameters.lanes.map(({ name }) => wrapLines(name, {
    style: textStyle.title,
    maxWidth: 108,
    wordCap: Infinity,
    measureText,
  }));
  const texts = parameters.steps.map(({ title }) => wrapLines(title, {
    style: textStyle.title,
    maxWidth: 124,
    wordCap: Infinity,
    measureText,
  }));
  const run = evenCeil(Math.max(140, ...texts.map(({ width }) => width + LANE.padding * 2)));
  const rise = evenCeil(Math.max(44, ...texts.map(({ height }) => height + LANE.padding * 2)));
  const headerWidth = Math.max(...headings.map(({ width }) => width));
  const rowPitch = evenCeil(LANE.depth + (rise + LANE.rowGap) * Math.sqrt(3));
  const columnPitch = run + ROUTE.gap + LANE.taskDepth * LANE.depthSkew;
  const trackRun = (texts.length - 1) * columnPitch + run;
  const laneOf = parameters.steps.map(({ lane }) => parameters.lanes.findIndex(({ id }) => id === lane));
  const taskInset = (LANE.depth - LANE.taskDepth) / 2;
  const floorPoint = ([along, back]) => diagonalFloorPoint([
    along + back * LANE.depthSkew,
    -back,
  ]);

  function place(project) {
    const at = (along, back, height = 0) => project([...floorPoint([along, back]), height]);
    const rectangle = (start, back, width, depth) => [
      [start, back],
      [start + width, back],
      [start + width, back + depth],
      [start, back + depth],
    ].map(floorPoint);
    const lanes = parameters.lanes.map((lane, index) => {
      const back = -index * rowPitch;
      const start = -back * LANE.depthSkew;
      const [x, y] = at(start, back + taskInset, rise / 2);
      const heading = headings[index];
      return {
        ...lane,
        index,
        faces: prismFaces(
          project,
          rectangle(start - LANE.side, back, trackRun + LANE.side * 2, LANE.depth),
          -LANE.thickness,
          LANE.thickness,
        ),
        heading,
        annotation: {
          x: x - LANE.headerGap - headerWidth,
          y: y - heading.height / 2,
          width: heading.width,
          height: heading.height,
        },
      };
    });
    const tasks = parameters.steps.map((step, index) => {
      const lane = laneOf[index];
      const back = -lane * rowPitch + taskInset;
      const start = index * columnPitch - back * LANE.depthSkew;
      const [x, y] = at(start + LANE.padding, back, rise - LANE.padding);
      const faces = prismFaces(project, rectangle(start, back, run, LANE.taskDepth), 0, rise);
      const points = facePoints(faces);
      return {
        ...step,
        index,
        laneIndex: lane,
        text: texts[index],
        faces,
        x,
        y,
        centerY: at(start, back, rise / 2)[1],
        left: Math.min(...points.map(([pageX]) => pageX)),
        right: Math.max(...points.map(([pageX]) => pageX)),
      };
    });
    const arrows = tasks.slice(1).map((target, index) => {
      const source = tasks[index];
      const start = [source.right + ROUTE.clearance, source.centerY];
      const end = [target.left - ROUTE.clearance, target.centerY];
      const middle = (start[0] + end[0]) / 2;
      const points = source.centerY === target.centerY
        ? [start, end]
        : [start, [middle, start[1]], [middle, end[1]], end];
      return { from: index, to: index + 1, points };
    });
    return { lanes, tasks, arrows };
  }

  const draft = place(isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 }));
  const points = [
    ...draft.lanes.flatMap(({ faces, annotation }) => [
      ...facePoints(faces),
      ...plotAnnotationCorners(annotation),
    ]),
    ...draft.tasks.flatMap(({ faces }) => facePoints(faces)),
    ...draft.arrows.flatMap(({ points }) => points),
  ];
  const minX = Math.min(...points.map(([x]) => x));
  const maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y));
  const maxY = Math.max(...points.map(([, y]) => y));
  return {
    ...place(isometricProjection({
      x: LANE.margin - minX,
      y: LANE.margin - minY,
      unitX: 1,
      unitZ: 1,
    })),
    width: evenCeil(maxX - minX + LANE.margin * 2),
    height: evenCeil(maxY - minY + LANE.margin * 2),
  };
}

export function HandoffsBody({ layout, accent }) {
  const theme = useTheme();
  const treatment = styleGeometry(TREATMENT);
  return <g>
    {layout.lanes.map((lane) => <StyleSolid
      key={lane.id}
      faces={lane.faces}
      color={mixHex(accent, theme.colors.surface, lane.index % 2 ? 0.87 : 0.82)}
      treatment={treatment}
    />)}
    {layout.arrows.map((arrow) => <Connector
      key={arrow.from}
      points={arrow.points}
      route="orthogonal"
      color={theme.colors.muted}
      lineWidth={1.5}
      head={{ length: ROUTE.headLength, halfWidth: ROUTE.headHalfWidth }}
    />)}
    {layout.tasks.toSorted((first, second) => first.laneIndex - second.laneIndex).map((task) => <StyleSolid
      key={task.index}
      faces={task.faces}
      color={mixHex(accent, theme.colors.surface, 0.42)}
      treatment={treatment}
      labels={{ left: <TextLines textLines={task.text} x={task.x} y={task.y} /> }}
    />)}
    {layout.lanes.map((lane) => <PlotAnnotation key={lane.id} {...lane.annotation}>
      <TextLines textLines={lane.heading} x={lane.annotation.x} y={lane.annotation.y} />
    </PlotAnnotation>)}
  </g>;
}
