import React from "react";
import {
  Connector,
  PlotAnnotation,
  StyleSolid,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  boxFaces,
  calendarDate,
  calendarDay,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  mixHex,
  plotAnnotationCorners,
  prismFaces,
  spreadLabels,
  styleGeometry,
  useTheme,
  wrapLines,
  wrapTitleBlock,
  styleText,
} from "svgdiagram-ai/kit";

// Two complete Monday-first rows retain every actual date; the calendar needs no larger supporting floor.
const DAY = Object.freeze({
  margin: 18,
  width: 70,
  depth: 70,
  gap: 10,
  thickness: 6,
  depthSkew: 0.7,
  numberAlong: 18,
  numberBack: 20,
  weekGap: 24,
  headingGap: 14,
});
// Equal markers denote dated events only. Their outside captions use clear vertical corridors between weekday labels.
const EVENT = Object.freeze({
  size: 16,
  height: 18,
  width: 132,
  gap: 18,
  captionGap: 16,
  outward: 10,
  textGap: 6,
});
const TREATMENT = Object.freeze({
  cardFill: "solid",
  borderWeight: "none",
  shadow: "none",
  spacing: "compact",
  cardShape: "square",
});

function prismPoints(faces) {
  return [...faces.top, ...faces.sides.flatMap(({ points }) => points)];
}

export function layoutFortnight(parameters, measureText, options) {
  const textStyle = styleText(options);
  const first = calendarDay(parameters.start, "start");
  const headings = parameters.weekdays.map((name) => wrapLines(name, {
    style: TYPE_SCALE.smallStrong,
    maxWidth: 96,
    wordCap: Infinity,
    measureText,
  }));
  const dates = Array.from({ length: 14 }, (_, index) => {
    const date = calendarDate(first + index);
    return {
      date,
      index,
      week: Math.floor(index / 7),
      column: index % 7,
      text: wrapLines(String(Number(date.slice(8))), {
        style: TYPE_SCALE.smallStrong,
        maxWidth: 40,
        wordCap: Infinity,
        measureText,
      }),
    };
  });
  const weeks = [0, 1].map((index) => wrapLines(calendarDate(first + index * 7), {
    style: TYPE_SCALE.small,
    maxWidth: 100,
    wordCap: Infinity,
    measureText,
  }));
  const events = parameters.events.map((event, index) => ({
    ...event,
    index,
    offset: calendarDay(event.date, "event date") - first,
    text: wrapTitleBlock({ title: event.title, description: event.date }, {
      maxWidth: EVENT.width,
      wordCap: Infinity,
      measureText,
      style: { title: textStyle.title, description: TYPE_SCALE.small, gap: 4 },
    }),
  }));
  const width = evenCeil(Math.max(DAY.width, ...headings.map((text) => text.width + 32)));
  const columnPitch = width + DAY.gap;
  const rowPitch = evenCeil(DAY.depth + (EVENT.height + DAY.weekGap) * Math.sqrt(3));
  const weekWidth = Math.max(...weeks.map((text) => text.width));
  const floorPoint = ([along, back]) => diagonalFloorPoint([
    along + back * DAY.depthSkew,
    -back,
  ]);

  function place(project) {
    const at = (along, back, height = 0) => project([...floorPoint([along, back]), height]);
    const tiles = dates.map((date) => {
      const back = (1 - date.week) * rowPitch;
      const start = date.column * columnPitch - back * DAY.depthSkew;
      const footprint = [
        [start, back],
        [start + width, back],
        [start + width, back + DAY.depth],
        [start, back + DAY.depth],
      ].map(floorPoint);
      const [x, y] = at(start + DAY.numberAlong, back + DAY.numberBack, DAY.thickness);
      return {
        ...date,
        start,
        back,
        footprint,
        faces: prismFaces(project, footprint, 0, DAY.thickness),
        x,
        y: y - date.text.height / 2,
      };
    });
    const markers = events.map((event) => {
      const tile = tiles[event.offset];
      const [u, v] = floorPoint([tile.start + width - 22, tile.back + DAY.depth * 0.65]);
      const half = EVENT.size / 2;
      const faces = boxFaces(project, [u - half, v - half, DAY.thickness], [EVENT.size, EVENT.size, EVENT.height]);
      const anchor = faces.top.reduce((rightmost, point) => point[0] > rightmost[0] ? point : rightmost);
      return { ...event, week: tile.week, column: tile.column, faces, anchor };
    });
    const gridPoints = [
      ...tiles.flatMap(({ faces }) => prismPoints(faces)),
      ...markers.flatMap(({ faces }) => Object.values(faces).flat()),
    ];
    const gridTop = Math.min(...gridPoints.map(([, y]) => y));
    const gridBottom = Math.max(...gridPoints.map(([, y]) => y));
    const gridLeft = Math.min(...gridPoints.map(([x]) => x));
    const gridRight = Math.max(...gridPoints.map(([x]) => x));
    const headingHeight = Math.max(...headings.map((text) => text.height));
    const headingY = gridTop - DAY.headingGap - headingHeight;
    const weekdayLabels = headings.map((text, column) => {
      const [x] = at(column * columnPitch + width / 2, DAY.depth / 2, DAY.thickness);
      return {
        text,
        annotation: { x: x - text.width / 2, y: headingY, width: text.width, height: text.height },
      };
    });
    const weekLabels = weeks.map((text, week) => {
      const back = (1 - week) * rowPitch;
      const [, y] = at(-back * DAY.depthSkew, back + DAY.depth / 2, DAY.thickness);
      return {
        text,
        annotation: { x: gridLeft - EVENT.gap - weekWidth, y: y - text.height / 2, width: text.width, height: text.height },
      };
    });
    const captions = [];
    for (const week of [0, 1]) {
      const owned = markers.filter((marker) => marker.week === week);
      if (!owned.length) continue;
      const captionHeight = Math.max(...owned.map(({ text }) => text.height));
      const y = week === 0
        ? headingY - EVENT.gap - captionHeight
        : gridBottom + EVENT.gap + 10;
      const bridgeY = week === 0 ? y + captionHeight + 8 : y - 10;
      const positions = spreadLabels(owned.map((marker) => ({
        center: marker.anchor[0] + EVENT.outward,
        height: marker.text.width,
      })), {
        top: gridLeft - weekWidth - EVENT.gap,
        bottom: gridRight,
        gap: EVENT.captionGap,
      });
      owned.forEach((marker, index) => {
        const x = positions[index];
        const centerX = x + marker.text.width / 2;
        const corridorX = marker.anchor[0] + EVENT.outward;
        const edgeY = week === 0 ? y + marker.text.height + EVENT.textGap : y - EVENT.textGap;
        captions.push({
          ...marker,
          annotation: { x, y, width: marker.text.width, height: marker.text.height },
          leader: [
            marker.anchor,
            [corridorX, marker.anchor[1]],
            [corridorX, bridgeY],
            [centerX, bridgeY],
            [centerX, edgeY],
          ].filter((point, pointIndex, all) => !pointIndex || point[0] !== all[pointIndex - 1][0] || point[1] !== all[pointIndex - 1][1]),
        });
      });
    }
    return { tiles, markers, weekdayLabels, weekLabels, captions };
  }

  const draft = place(isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 }));
  const points = [
    ...draft.tiles.flatMap(({ faces }) => prismPoints(faces)),
    ...draft.markers.flatMap(({ faces }) => Object.values(faces).flat()),
    ...[...draft.weekdayLabels, ...draft.weekLabels, ...draft.captions].flatMap(({ annotation }) => plotAnnotationCorners(annotation)),
    ...draft.captions.flatMap(({ leader }) => leader),
  ];
  const minX = Math.min(...points.map(([x]) => x));
  const maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y));
  const maxY = Math.max(...points.map(([, y]) => y));
  return {
    ...place(isometricProjection({
      x: DAY.margin - minX,
      y: DAY.margin - minY,
      unitX: 1,
      unitZ: 1,
    })),
    width: evenCeil(maxX - minX + DAY.margin * 2),
    height: evenCeil(maxY - minY + DAY.margin * 2),
  };
}

export function FortnightBody({ layout, accent }) {
  const theme = useTheme();
  const treatment = styleGeometry(TREATMENT);
  return <g>
    {layout.tiles.map((tile) => <StyleSolid
      key={tile.date}
      faces={tile.faces}
      color={mixHex(accent, theme.colors.surface, tile.column >= 5 ? 0.92 : 0.82)}
      treatment={treatment}
      labels={{ top: <TextLines textLines={tile.text} x={tile.x} y={tile.y} /> }}
    />)}
    {layout.markers.map((marker) => <StyleSolid
      key={marker.index}
      faces={marker.faces}
      color={mixHex(accent, theme.colors.surface, 0.28)}
      treatment={treatment}
    />)}
    {layout.captions.map((caption) => <Connector
      key={caption.index}
      route="orthogonal"
      points={caption.leader}
      color={theme.colors.muted}
      lineWidth={1.25}
    />)}
    {[...layout.weekdayLabels, ...layout.weekLabels].map((label, index) => <PlotAnnotation key={index} {...label.annotation}>
      <TextLines textLines={label.text} x={label.annotation.x} y={label.annotation.y} />
    </PlotAnnotation>)}
    {layout.captions.map((caption) => <PlotAnnotation key={caption.index} {...caption.annotation}>
      <TitleBlock titleBlock={caption.text} x={caption.annotation.x} y={caption.annotation.y} />
    </PlotAnnotation>)}
  </g>;
}
