import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, Pill, STATUS_TONES, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, accentTint, boxFaces,
  evenCeil, extrusionFaces, measureBadgeLabel, measureLines, measurePill, mixHex, prismFaceFills, roundCoordinate, scopedId, styleGeometry, styleText,
  textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per unit of depth toward the viewer: depth runs left (slant) and down (rise), so the box front stays square-on.
const VIEW = Object.freeze({ slant: 0.42, rise: 0.3 });
// The box: its depth, the front margin right of the last column, and how far its card color moves from the accent
// toward the surface.
const BOX = Object.freeze({ depth: 64, right: 20, pastel: 0.62 });
// A door: its opening, the recess behind it, the leaf's thickness and swing in degrees, the clearance a swung leaf
// keeps from the next door, the cut line's width, and today's outline width and offset from the opening.
const DOOR = Object.freeze({ width: 60, height: 70, recess: 16, leaf: 3, swing: 100, clearance: 12, cut: 1, ring: 2, ringGap: 4 });
// Doors per row by door count: up to 12 doors in rows of 4, up to 20 in rows of 5, more in rows of 6.
const GRID = Object.freeze([[12, 4], [20, 5], [Infinity, 6]]);
// The countdown band across the top of the box front: padding around its pills and the gap between them.
const BAND = Object.freeze({ padding: 14, gap: 8 });
// The key beside the box: its gap from the box, inner padding, number badge size, gap to the title, title width cap,
// gap between rows and between columns, and rows per column.
const KEY = Object.freeze({ gap: 28, padding: 14, badge: "sm", textGap: 10, text: 180, rowGap: 8, columnGap: 20, rows: 16 });
// How far the recess walls darken from the box card, and the unprinted inside of a leaf toward the surface.
const SHADE = Object.freeze({ recess: 0.1, leaf: 0.55 });

const cabinetProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.slant), roundCoordinate(y + v * VIEW.rise - z)];

// A door leaf's floor ring, turned swing degrees out toward the viewer on its hinge at [u, v], the front of the box:
// closed it lies along +u, one leaf thick behind the front.
function leafRing([hingeU, hingeV]) {
  const turn = (DOOR.swing * Math.PI) / 180;
  const along = [Math.cos(turn), Math.sin(turn)], across = [-Math.sin(turn), Math.cos(turn)];
  const at = (reach, side) => [hingeU + along[0] * reach + across[0] * side, hingeV + along[1] * reach + across[1] * side];
  return [at(0, 0), at(DOOR.width, 0), at(DOOR.width, -DOOR.leaf), at(0, -DOOR.leaf)];
}

// How far a swung leaf reaches left of its hinge and below the door's bottom edge, on the page.
function leafReach() {
  const project = cabinetProjection(0, 0), ring = leafRing([0, 0]);
  const points = ring.flatMap(([u, v]) => [project([u, v, 0]), project([u, v, DOOR.height])]);
  return { left: -Math.min(...points.map(([x]) => x)), down: Math.max(...points.map(([, y]) => y)) };
}

const polygonArea = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = points[(index + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;

// The page y range a convex polygon covers at page x.
function verticalSpan(points, x) {
  const ys = points.flatMap(([x1, y1], index) => {
    const [x2, y2] = points[(index + 1) % points.length];
    if (x < Math.min(x1, x2) || x > Math.max(x1, x2)) return [];
    if (x1 === x2) return [y1, y2];
    return [y1 + ((y2 - y1) * (x - x1)) / (x2 - x1)];
  });
  return [Math.min(...ys), Math.max(...ys)];
}

// An upright text block centered on a convex face, checked to lie inside it at both of its side edges.
function centeredOnFace(points, block) {
  const xs = points.map(([x]) => x), cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const left = cx - block.width / 2, right = cx + block.width / 2;
  const spans = [left, right].map((x) => verticalSpan(points, x));
  const top = Math.max(...spans.map(([low]) => low)), bottom = Math.min(...spans.map(([, high]) => high));
  if (left < Math.min(...xs) || right > Math.max(...xs) || bottom - top < block.height) throw new TextFitError("A door number does not fit on its swung leaf");
  return { x: roundCoordinate(cx), y: roundCoordinate((top + bottom - block.height) / 2) };
}

export function layoutAdventDoors({ doors, todayDoor }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = doors.length, columns = GRID.find(([most]) => count <= most)[1], rows = Math.ceil(count / columns);
  const reach = leafReach();
  const gutter = Math.ceil(reach.left) + DOOR.clearance, rowGap = Math.ceil(reach.down) + DOOR.clearance;

  const states = doors.map((door, index) => {
    const number = index + 1;
    return { ...door, number, today: number === todayDoor, late: number < todayDoor && !door.checked };
  });
  const tally = {
    opened: states.filter((door) => door.checked).length,
    late: states.filter((door) => door.late).length,
    toGo: count - todayDoor,
  };
  const pills = [
    { key: "opened", tone: "accent", pill: measurePill(localize("{0} opened", [tally.opened]), { dot: true, measureText }) },
    { key: "late", tone: "negative", pill: measurePill(localize("{0} late", [tally.late]), { dot: true, measureText }) },
    { key: "today", tone: "today", pill: measurePill(localize("Today {0}", [todayDoor]), { dot: true, measureText }) },
    { key: "toGo", tone: "neutral", pill: measurePill(localize("{0} to go", [tally.toGo]), { dot: true, measureText }) },
  ];
  const pillsWidth = pills.reduce((sum, { pill }) => sum + pill.width, 0) + BAND.gap * (pills.length - 1);
  const bandHeight = Math.max(...pills.map(({ pill }) => pill.height)) + BAND.padding * 2;
  const gridWidth = gutter + columns * DOOR.width + (columns - 1) * gutter + BOX.right;
  const frontWidth = Math.max(gridWidth, BAND.padding * 2 + pillsWidth);
  const frontHeight = bandHeight + rows * DOOR.height + (rows - 1) * rowGap + rowGap;
  const gridLeft = gutter + (frontWidth - gridWidth) / 2;

  const numberStyle = TYPE_SCALE.display, leafStyle = TYPE_SCALE.bodyStrong;
  const cells = states.map((door, index) => {
    const column = index % columns, row = Math.floor(index / columns);
    const u0 = gridLeft + column * (DOOR.width + gutter), top = frontHeight - bandHeight - row * (DOOR.height + rowGap);
    return { ...door, u0, z0: top - DOOR.height, z1: top };
  });

  const drawAt = (project) => {
    const box = boxFaces(project, [0, 0, 0], [frontWidth, BOX.depth, frontHeight]);
    const front = BOX.depth, back = BOX.depth - DOOR.recess;
    const doorsDrawn = cells.map((cell) => {
      const { u0, z0, z1 } = cell, u1 = u0 + DOOR.width;
      const opening = [[u0, front, z0], [u1, front, z0], [u1, front, z1], [u0, front, z1]].map(project);
      const result = { ...cell, opening };
      if (cell.checked) {
        result.recess = {
          back: [[u0, back, z0], [u1, back, z0], [u1, back, z1], [u0, back, z1]].map(project),
          side: [[u0, front, z0], [u0, back, z0], [u0, back, z1], [u0, front, z1]].map(project),
          floor: [[u0, front, z0], [u1, front, z0], [u1, back, z0], [u0, back, z0]].map(project),
        };
        result.leaf = extrusionFaces(project, [leafRing([u0, front])], z0, DOOR.height);
      }
      return result;
    });
    return { box, doors: doorsDrawn };
  };
  const extentOf = (drawn) => {
    const points = [drawn.box.top, drawn.box.left, drawn.box.right, ...drawn.doors.filter((door) => door.leaf).flatMap((door) => door.leaf.sides.map((side) => side.points))].flat();
    return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
  };
  const draft = extentOf(drawAt(cabinetProjection(0, 0)));
  const project = cabinetProjection(padding - draft.minX, padding - draft.minY);
  const drawn = drawAt(project);
  const extent = extentOf(drawn);

  const numberBlock = (text, style) => measureLines([text], { style, measureText });
  drawn.doors.forEach((door) => {
    if (door.checked) {
      const inner = door.leaf.sides.filter((side) => side.facing === "right").reduce((largest, side) => (polygonArea(side.points) > polygonArea(largest.points) ? side : largest));
      const block = numberBlock(String(door.number), leafStyle);
      door.leafNumber = { block, inner: inner.points, ...centeredOnFace(inner.points, block) };
      const [backLeft, backBottom] = door.recess.back[0], [openingRight, openingTop] = door.opening[2];
      const badgeSize = BADGE_SIZES.md.badgeSize;
      door.badge = { x: roundCoordinate((backLeft + openingRight - badgeSize) / 2), y: roundCoordinate((openingTop + backBottom - badgeSize) / 2) };
    } else {
      const block = numberBlock(String(door.number), numberStyle);
      if (block.width > DOOR.width - DOOR.ringGap * 2) throw new TextFitError("A door number does not fit on its door");
      const [left, top] = door.opening[3], [right, bottom] = door.opening[1];
      door.closedNumber = { block, x: roundCoordinate((left + right) / 2), y: roundCoordinate((top + bottom - block.height) / 2) };
    }
  });

  const [frontLeft, frontTop] = drawn.box.left[3];
  let pillX = frontLeft + (frontWidth - pillsWidth) / 2;
  const bandPills = pills.map((entry) => {
    const placed = { ...entry, x: roundCoordinate(pillX), y: roundCoordinate(frontTop + (bandHeight - entry.pill.height) / 2) };
    pillX += entry.pill.width + BAND.gap;
    return placed;
  });

  const listed = drawn.doors.filter((door) => door.title !== undefined);
  const badgeSize = BADGE_SIZES[KEY.badge].badgeSize;
  const entries = listed.map((door) => {
    const title = wrapLines(door.title, { style: style.title, maxWidth: KEY.text, wordCap: Infinity, measureText });
    return { door, title, label: measureBadgeLabel(String(door.number), { size: KEY.badge, measureText }), height: Math.max(badgeSize, title.height) };
  });
  const keyColumns = Math.max(1, Math.ceil(entries.length / KEY.rows)), perColumn = Math.ceil(entries.length / keyColumns);
  const columnsOf = Array.from({ length: keyColumns }, (_, index) => entries.slice(index * perColumn, (index + 1) * perColumn));
  const columnWidths = columnsOf.map((column) => badgeSize + KEY.textGap + Math.ceil(Math.max(0, ...column.map((entry) => entry.title.width))));
  const keyX = extent.maxX + KEY.gap, keyY = frontTop;
  let columnX = keyX + KEY.padding;
  const keyRows = columnsOf.flatMap((column, columnIndex) => {
    let y = keyY + KEY.padding;
    const placed = column.map((entry) => {
      const row = { ...entry, badgeX: roundCoordinate(columnX), badgeY: roundCoordinate(y + (entry.height - badgeSize) / 2), textX: roundCoordinate(columnX + badgeSize + KEY.textGap), textY: roundCoordinate(y + (entry.height - entry.title.height) / 2) };
      y += entry.height + KEY.rowGap;
      return row;
    });
    columnX += columnWidths[columnIndex] + KEY.columnGap;
    return placed;
  });
  const keyHeight = Math.max(...columnsOf.map((column) => column.reduce((sum, entry) => sum + entry.height, 0) + KEY.rowGap * (column.length - 1))) + KEY.padding * 2;
  const keyWidth = columnWidths.reduce((sum, width) => sum + width, 0) + KEY.columnGap * (keyColumns - 1) + KEY.padding * 2;

  return {
    width: evenCeil(keyX + keyWidth + padding), height: evenCeil(Math.max(extent.maxY, keyY + keyHeight) + padding),
    box: drawn.box, doors: drawn.doors, bandPills, key: { x: roundCoordinate(keyX), y: roundCoordinate(keyY), width: keyWidth, height: keyHeight, rows: keyRows },
  };
}

function CutLines({ opening, color }) {
  const [[x0, y1], [x1], , [, y0]] = opening;
  return <g>
    {[[x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1]].map(([ax, ay, bx, by], index) => (
      <Connector key={index} x1={ax} y1={ay} x2={bx} y2={by} color={color} lineWidth={DOOR.cut} dash="dashed" />
    ))}
  </g>;
}

function TodayRing({ opening, color }) {
  const [[x0, y1], [x1], , [, y0]] = opening, gap = DOOR.ringGap;
  const corners = [[x0 - gap, y0 - gap], [x1 + gap, y0 - gap], [x1 + gap, y1 + gap], [x0 - gap, y1 + gap]];
  return <g>
    {corners.map(([ax, ay], index) => {
      const [bx, by] = corners[(index + 1) % corners.length];
      return <Connector key={index} x1={ax} y1={ay} x2={bx} y2={by} color={color} lineWidth={DOOR.ring} cap="round" />;
    })}
  </g>;
}

export function AdventDoorsBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent, negative = STATUS_TONES.negative;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const card = mixHex(accent, theme.colors.surface, BOX.pastel);
  const recess = prismFaceFills(mixHex(card, theme.colors.strong, SHADE.recess), theme);
  const leaf = mixHex(card, theme.colors.surface, SHADE.leaf);
  const fills = prismFaceFills(card, theme);
  const closed = (door) => (door.today ? { fill: accent, ink: textOn(accent) } : door.late ? { fill: accentTint(negative, theme), ink: accentShade(negative, theme) } : { fill: theme.colors.surface, ink: accentShade(accent, theme) });
  const pillColor = { accent, negative, today: accent, neutral: theme.colors.muted };
  const pillVariant = { accent: "tint", negative: "tint", today: "solid", neutral: "tint" };
  const rowBadge = (door) => (door.today ? { color: accent, variant: "solid" } : door.late ? { color: negative, variant: "tint" } : { color: accent, variant: "tint" });
  return <g>
    <StyleSolid faces={layout.box} color={card} treatment={paint} />
    {layout.doors.map((door) => {
      if (!door.checked) {
        const { fill, ink } = closed(door);
        return <g key={door.number}>
          <StyleShape points={door.opening} color={fill} treatment={paint} radius={0} />
          <CutLines opening={door.opening} color={door.today ? accentShade(accent, theme) : theme.colors.line} />
          <TextLines textLines={door.closedNumber.block} x={door.closedNumber.x} y={door.closedNumber.y} anchor="middle" textColor={ink} />
        </g>;
      }
      const clipId = scopedId("advent-opening", [door.number, ...door.opening.flat()]);
      return <g key={door.number}>
        <defs><clipPath id={clipId}><polygon points={door.opening.map((point) => point.join(",")).join(" ")} /></clipPath></defs>
        <g clipPath={`url(#${clipId})`}>
          <StyleShape points={door.recess.back} color={recess.left} treatment={paint} radius={0} />
          <StyleShape points={door.recess.side} color={recess.right} treatment={paint} radius={0} />
          <StyleShape points={door.recess.floor} color={recess.top} treatment={paint} radius={0} />
        </g>
        <Badge icon={door.icon} size="md" x={door.badge.x} y={door.badge.y} color={accent} />
      </g>;
    })}
    {layout.doors.filter((door) => door.today).map((door) => <TodayRing key={door.number} opening={door.opening} color={accent} />)}
    {layout.doors.filter((door) => door.checked).map((door) => <g key={door.number}>
      <StyleSolid faces={door.leaf} color={leaf} treatment={paint} />
      <TextLines textLines={door.leafNumber.block} x={door.leafNumber.x} y={door.leafNumber.y} anchor="middle" textColor={accentShade(accent, theme)} />
    </g>)}
    {layout.bandPills.map((entry) => <Pill key={entry.key} pill={entry.pill} x={entry.x} y={entry.y} color={pillColor[entry.tone]} variant={pillVariant[entry.tone]} />)}
    <Surface x={layout.key.x} y={layout.key.y} width={layout.key.width} height={layout.key.height} />
    {layout.key.rows.map((row) => <g key={row.door.number}>
      <Badge label={row.label} size={KEY.badge} x={row.badgeX} y={row.badgeY} {...rowBadge(row.door)} />
      <TextLines textLines={row.title} x={row.textX} y={row.textY} textColor={row.door.late ? accentShade(negative, theme) : theme.colors.strong} />
    </g>)}
  </g>;
}
