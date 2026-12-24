import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces,
  evenCeil, isometricPaintOrder, isometricProjection, mixHex, scopedId, styleGeometry, styleText, useTheme,
  wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export const CHAIR = Object.freeze({ width: 0.43, depth: 0.45, pitch: 0.56, reach: 0.57, wall: 0.12, seat: 0.37, back: 0.77, rim: 0.095 });
const ROOM = Object.freeze({ unitX: 20, unitY: 12, unitZ: 24, floor: 0.26, cut: 0.49, table: 0.64, gap: 43, inset: 14 });

const fixture = (at, size, kind) => ({ at, size, kind });

function furniture(table) {
  const { x, y, width, depth, seats } = table;
  const eachSide = seats / 2;
  const tableBox = fixture([x, y, 0], [width, depth, ROOM.table], "table");
  const seatsAt = Array.from({ length: eachSide }, (_, i) => x + (i + 0.5) * width / eachSide - CHAIR.width / 2);
  const chairs = seatsAt.flatMap((u) => [
    fixture([u, y - CHAIR.reach, 0], [CHAIR.width, CHAIR.depth, CHAIR.back], "front"),
    fixture([u, y + depth + CHAIR.reach - CHAIR.depth, 0], [CHAIR.width, CHAIR.depth, CHAIR.back], "back"),
  ]);
  return [tableBox, ...chairs];
}

function makeChairs(project) {
  const seat = boxFaces(project, [0, 0, 0], [CHAIR.width, CHAIR.depth, CHAIR.seat]);
  const backs = [0, CHAIR.depth - CHAIR.rim].map((v) =>
    boxFaces(project, [0, v, CHAIR.seat], [CHAIR.width, CHAIR.rim, CHAIR.back - CHAIR.seat]));
  return { seat, backs };
}

export function layoutMeetingRoomPair({ width: roomWidth, depth, partitionX, beforeLabel, afterLabel, tables }, measureText, options, localize = englishLabels) {
  const format = amountFormatter([roomWidth, depth], undefined, localize.language);
  const line = (text, style = TYPE_SCALE.small, limit = 139) => wrapLines(text, { measureText, style, maxWidth: limit, wordCap: limit + 25 });
  const dimensions = line(localize("{0} m × {1} m · same scale", [format(roomWidth), format(depth)]), TYPE_SCALE.smallStrong, 310);
  const note = line(localize("Low walls show the partition position · each chair counts as one seat"), TYPE_SCALE.small, 418);
  const projection = { unitX: ROOM.unitX, unitY: ROOM.unitY, unitZ: ROOM.unitZ };
  const floorSpan = (roomWidth + depth) * ROOM.unitX;
  const designHeight = roomWidth * ROOM.unitY + depth * ROOM.unitY + ROOM.floor * ROOM.unitZ;
  const layouts = ["before", "after"].map((layout, index) => {
    const furniturePlan = tables.filter((table) => table.layout === layout);
    const capacity = furniturePlan.reduce((sum, table) => sum + table.seats, 0);
    const heading = wrapTitleBlock({
      eyebrow: index ? localize("Partition open") : localize("Partition in use"),
      title: index ? afterLabel : beforeLabel,
      description: localize("{0} seats", [capacity]),
    }, { measureText, style: styleText(options), maxWidth: floorSpan - 18, wordCap: floorSpan });
    return { furniturePlan, heading };
  });
  const major = Math.max(...layouts.map(({ heading }) => heading.height));
  const top = major + ROOM.cut * ROOM.unitZ + 24;
  const gap = Math.max(ROOM.gap, 2 * ROOM.inset);
  const sceneWidth = floorSpan * 2 + gap;
  const width = evenCeil(Math.max(sceneWidth + 2 * ROOM.inset, dimensions.width + 18, note.width + 18));
  const startX = (width - sceneWidth) / 2;
  const scenes = layouts.map(({ furniturePlan, heading }, index) => {
    const left = startX + index * (floorSpan + gap);
    const project = isometricProjection({ ...projection, x: left + depth * ROOM.unitX, y: top });
    const floor = boxFaces(project, [0, 0, -ROOM.floor], [roomWidth, depth, ROOM.floor]);
    const outer = [
      fixture([0, 0, 0], [CHAIR.wall, depth, ROOM.cut], "wall"),
      fixture([CHAIR.wall, 0, 0], [roomWidth - CHAIR.wall, CHAIR.wall, ROOM.cut], "wall"),
    ];
    const partition = index ? [] : [fixture([partitionX - CHAIR.wall / 2, CHAIR.wall, 0], [CHAIR.wall, depth - CHAIR.wall, ROOM.cut], "partition")];
    const placement = isometricPaintOrder([...outer, ...partition, ...furniturePlan.flatMap(furniture)]).map((entry) => ({
      kind: entry.kind, position: project(entry.at),
      faces: ["front", "back"].includes(entry.kind) ? null : boxFaces(project, entry.at, entry.size),
    }));
    return { floor, heading, placement, center: left + floorSpan / 2 };
  });
  const footerY = evenCeil(top + designHeight + 16);
  return {
    width, height: evenCeil(footerY + dimensions.height + note.height + 13),
    scenes, dimensions, note, footerY,
    prototypes: makeChairs(isometricProjection({ ...projection, x: 0, y: 0 })),
  };
}

export function MeetingRoomPairBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { width, scenes, dimensions, note, footerY, prototypes } = layout;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const wall = mixHex(colors.accent, colors.surface, 0.77);
  const chair = mixHex(colors.accent, colors.surface, 0.48);
  const wood = mixHex(colors.accent, colors.surface, 0.28);
  const ids = prototypes.backs.map((faces, index) => scopedId("meeting-chair", [index, chair, ...Object.values(faces).flat(2)]));
  return <g>
    <defs>
      {prototypes.backs.map((faces, index) => <g id={ids[index]} key={ids[index]}>
        <StyleSolid faces={prototypes.seat} color={chair} treatment={paint} />
        <StyleSolid faces={faces} color={chair} treatment={paint} />
      </g>)}
    </defs>
    {scenes.map(({ heading, floor, placement, center }, i) => <g key={i}>
      <TitleBlock x={center} y={0} titleBlock={heading} anchor="middle" />
      <StyleSolid faces={floor} color={mixHex(colors.line, colors.surface, 0.35)} treatment={paint} />
      {placement.map(({ kind, faces, position: [x, y] }, index) => {
        if (!faces) return <use key={index} x={x} y={y} href={`#${ids[kind === "back" ? 1 : 0]}`} />;
        const color = kind === "table" ? wood : kind === "partition" ? colors.accent : wall;
        return <StyleSolid key={index} faces={faces} color={color} treatment={paint} />;
      })}
    </g>)}
    <Connector x1={ROOM.inset} x2={width - ROOM.inset} y1={footerY - 8} y2={footerY - 8} lineWidth={1} />
    <TextLines x={width / 2} y={footerY} anchor="middle" textLines={dimensions} textColor={colors.strong} />
    <TextLines x={width / 2} y={footerY + dimensions.height + 3} anchor="middle" textLines={note} textColor={colors.muted} />
  </g>;
}
