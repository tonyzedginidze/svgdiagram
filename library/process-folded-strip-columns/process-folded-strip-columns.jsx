import React from "react";
import {
  SolidShadow, StableIcon, StyleSolid, TYPE_SCALE, TextFitError, TextLines, accentShade, evenCeil, isometricProjection, itemColors, measureLines, prismFaces,
  rampColors, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: the floor seen from the front at a fixed tilt (a floor unit of depth rises TILT page pixels) with the screen
// turned TURN degrees about the vertical, so its right end stands farther back and the panels that face left, toward the
// light, open wider than the ones that face right. Heights keep one page pixel per unit.
const VIEW = Object.freeze({ tilt: 0.42, turn: 9 });
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitY: VIEW.tilt * Math.SQRT1_2, unitZ: 1 });
// The folding screen: each panel's angle to the screen's run in degrees, its board thickness, the panel length the search
// starts from, how far it grows a step until every face holds its text, and the longest it may become.
const FOLD = Object.freeze({ angle: 32, thickness: 14, minLength: 120, step: 4, maxLength: 420 });
// The paper strip wrapped across the folds: how far it stands proud of the boards, the gap between its number and title.
const STRIP = Object.freeze({ thickness: 6, numberGap: 2 });
// Clear room kept around every block of text or icon inside the visible face that holds it, across and up or down.
const INSET = Object.freeze({ x: 12, y: 12 });
// Wrap width of titles and descriptions before typography scales it; a long word widens the panel instead of splitting.
const TEXT = Object.freeze({ width: 118 });
const ICON_SIZE = 28;
// How far the contact shadow reaches past the screen's footprint on every side, in floor units.
const CONTACT_SPREAD = 7;
const NUMBER_STYLE = TYPE_SCALE.display;

const radians = (degrees) => (degrees * Math.PI) / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const unit = ([x, y]) => [x / Math.hypot(x, y), y / Math.hypot(x, y)];

// The plan's points: x along the screen's run, y into depth (away from the viewer). The screen alternates: odd panels come
// forward toward the viewer (facing left, into the light), even ones recede (facing right, in shade).
function centerline(count, length) {
  const run = length * Math.cos(radians(FOLD.angle)), depth = length * Math.sin(radians(FOLD.angle));
  return Array.from({ length: count + 1 }, (_, index) => [index * run, index % 2 === 0 ? depth : 0]);
}

// The polyline moved distance toward the viewer (negative moves it away), mitred at every fold so offset boards meet on
// one cut line; with a fold angle under 45° the mitre stays short.
function offsetLine(points, distance) {
  const normals = points.slice(1).map((point, index) => {
    const [dx, dy] = unit(sub(point, points[index]));
    return [dy, -dx];
  });
  return points.map((point, index) => {
    const before = normals[index - 1], after = normals[index];
    if (!before) return [point[0] + after[0] * distance, point[1] + after[1] * distance];
    if (!after) return [point[0] + before[0] * distance, point[1] + before[1] * distance];
    const scale = distance / (1 + before[0] * after[0] + before[1] * after[1]);
    return [point[0] + (before[0] + after[0]) * scale, point[1] + (before[1] + after[1]) * scale];
  });
}

// The two ends pushed out along their boards, so the contact shadow wraps the screen's end caps too.
function extendedEnds(points, reach) {
  const first = unit(sub(points[0], points[1])), last = unit(sub(points.at(-1), points.at(-2)));
  return [[points[0][0] + first[0] * reach, points[0][1] + first[1] * reach], ...points.slice(1, -1), [points.at(-1)[0] + last[0] * reach, points.at(-1)[1] + last[1] * reach]];
}

// Plan point to the kit's floor grid: turned about the vertical, then laid so the run crosses the page and depth rises.
function toFloor([x, y]) {
  const cos = Math.cos(radians(VIEW.turn)), sin = Math.sin(radians(VIEW.turn));
  const across = x * cos - y * sin, deep = x * sin + y * cos;
  return [(across - deep) * Math.SQRT1_2, (-across - deep) * Math.SQRT1_2];
}

// The visible faces of one board: its top and the sides prismFaces finds facing the viewer, keeping only the front (edge
// 0) and, at the screen's two ends, the end caps; the mitred cuts between boards are hidden inside the fold.
function boardFaces(project, quad, z, height, ends) {
  const floor = quad.map(toFloor);
  const corners = floor.map((point) => project([...point, z]));
  const faces = prismFaces(project, floor, z, height);
  const edgeOf = (side) => corners.findIndex((corner) => corner[0] === side.points[0][0] && corner[1] === side.points[0][1]);
  return { top: faces.top, sides: faces.sides.filter((side) => [0, ...ends].includes(edgeOf(side))) };
}

// The page line along a board's front edge at height 0, from its two plan ends: y at any page x across the face.
function frontLine(project, from, to) {
  const [x1, y1] = project([...toFloor(from), 0]), [x2, y2] = project([...toFloor(to), 0]);
  return { left: x1, right: x2, at: (x) => y1 + ((y2 - y1) * (x - x1)) / (x2 - x1) };
}

// The vertical room an upright block of width w centered at x needs between a lower line and an upper line (both at
// height 0), beyond its own height: how far the sloped lines rise and fall across its width.
const slopeRoom = (lower, upper, x, width) => Math.max(upper.at(x - width / 2), upper.at(x + width / 2)) - Math.min(lower.at(x - width / 2), lower.at(x + width / 2));

function plan(count, length) {
  const middle = centerline(count, length);
  return {
    front: offsetLine(middle, FOLD.thickness / 2),
    back: offsetLine(middle, -FOLD.thickness / 2),
    strip: offsetLine(middle, FOLD.thickness / 2 + STRIP.thickness),
    shadowFront: offsetLine(extendedEnds(middle, CONTACT_SPREAD), FOLD.thickness / 2 + CONTACT_SPREAD),
    shadowBack: offsetLine(extendedEnds(middle, CONTACT_SPREAD), -FOLD.thickness / 2 - CONTACT_SPREAD),
  };
}

export function layoutFoldedStripColumns({ steps }, measureText, options) {
  const geometry = styleGeometry(options), text = styleText(options);
  const width = TEXT.width * geometry.textScale;
  const blocks = steps.map((step, index) => {
    const number = measureLines([String(index + 1).padStart(2, "0")], { style: NUMBER_STYLE, measureText });
    const title = wrapLines(step.title, { style: text.title, maxWidth: width, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: text.description, maxWidth: width, wordCap: Infinity, measureText });
    return {
      number, title, description,
      strip: { width: Math.max(number.width, title.width), height: number.height + STRIP.numberGap + title.height },
      panel: Math.max(description.width, ICON_SIZE),
    };
  });
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  const faceWidths = (shape) => steps.map((_, index) => {
    const screen = frontLine(draft, shape.front[index], shape.front[index + 1]);
    const strip = frontLine(draft, shape.strip[index], shape.strip[index + 1]);
    return { screen: screen.right - screen.left, strip: strip.right - strip.left };
  });
  const fits = (shape) => faceWidths(shape).every((face, index) => face.screen >= blocks[index].panel + INSET.x * 2 && face.strip >= blocks[index].strip.width + INSET.x * 2);
  let length = FOLD.minLength, shape = plan(steps.length, length);
  while (!fits(shape)) {
    length += FOLD.step;
    if (length > FOLD.maxLength) throw new TextFitError("Every step's title and description must fit its folded panel; shorten the longest words");
    shape = plan(steps.length, length);
  }

  // Heights shared by every panel: the strip's foot sits where the tallest description clears, the strip is as tall as the
  // tallest number and title, and the boards rise far enough above it to hold an icon, each with its face's slope.
  const lines = steps.map((_, index) => ({
    screen: frontLine(draft, shape.front[index], shape.front[index + 1]),
    strip: frontLine(draft, shape.strip[index], shape.strip[index + 1]),
  }));
  const center = (line) => (line.left + line.right) / 2;
  const stripFoot = Math.max(...blocks.map((block, index) => block.description.height + INSET.y * 2 + slopeRoom(lines[index].screen, lines[index].strip, center(lines[index].screen), block.description.width)));
  const stripHeight = Math.max(...blocks.map((block, index) => block.strip.height + INSET.y * 2 + slopeRoom(lines[index].strip, lines[index].strip, center(lines[index].strip), block.strip.width)));
  const height = stripFoot + stripHeight + Math.max(...lines.map((line) => ICON_SIZE + INSET.y * 2 + slopeRoom(line.screen, line.screen, center(line.screen), ICON_SIZE)));
  const stripTop = stripFoot + stripHeight;
  const last = steps.length - 1;

  const place = (project) => {
    const panels = steps.map((_, index) => {
      const ends = [index === 0 && 3, index === last && 1].filter(Number.isInteger);
      const screenQuad = [shape.front[index], shape.front[index + 1], shape.back[index + 1], shape.back[index]];
      const stripQuad = [shape.strip[index], shape.strip[index + 1], shape.front[index + 1], shape.front[index]];
      const screen = frontLine(project, shape.front[index], shape.front[index + 1]);
      const strip = frontLine(project, shape.strip[index], shape.strip[index + 1]);
      const block = blocks[index];
      const screenX = roundCoordinate(center(screen)), stripX = roundCoordinate(center(strip));
      const edge = (line, x, w, pick) => pick(line.at(x - w / 2), line.at(x + w / 2));
      const descriptionTop = roundCoordinate(edge(strip, screenX, block.description.width, Math.max) - stripFoot + INSET.y);
      const stripRoom = [edge(strip, stripX, block.strip.width, Math.max) - stripTop, edge(strip, stripX, block.strip.width, Math.min) - stripFoot];
      const blockTop = roundCoordinate((stripRoom[0] + stripRoom[1] - block.strip.height) / 2);
      const iconRoom = [edge(screen, screenX, ICON_SIZE, Math.max) - height, edge(screen, screenX, ICON_SIZE, Math.min) - stripTop];
      return {
        index,
        screen: boardFaces(project, screenQuad, 0, height, ends),
        strip: boardFaces(project, stripQuad, stripFoot, stripHeight, ends),
        facing: index % 2 === 0 ? "left" : "right",
        number: { lines: block.number, x: stripX, y: blockTop },
        title: { lines: block.title, x: stripX, y: roundCoordinate(blockTop + block.number.height + STRIP.numberGap) },
        description: { lines: block.description, x: screenX, y: descriptionTop },
        icon: { x: roundCoordinate(screenX - ICON_SIZE / 2), y: roundCoordinate((iconRoom[0] + iconRoom[1] - ICON_SIZE) / 2) },
      };
    });
    const shadow = [...shape.shadowFront, ...[...shape.shadowBack].reverse()].map((point) => project([...toFloor(point), 0]));
    return { panels, shadow };
  };

  const ink = (layout) => [
    ...layout.shadow,
    ...layout.panels.flatMap((panel) => [panel.screen, panel.strip].flatMap((faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)])),
  ];
  const points = ink(place(draft));
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  return {
    width: evenCeil(maxX - minX),
    height: evenCeil(maxY - minY),
    geometry,
    ...place(isometricProjection({ x: roundCoordinate(-minX), y: roundCoordinate(-minY), ...UNIT })),
  };
}

// Text on a face reads its ink inside that face's own contrast context.
function FaceText({ lines, x, y, role }) {
  const { colors } = useTheme();
  return <TextLines textLines={lines} x={x} y={y} anchor="middle" textColor={colors[role]} />;
}

function PanelIcon({ icon, x, y, color }) {
  const theme = useTheme();
  return <StableIcon icon={icon} x={x} y={y} size={ICON_SIZE} color={accentShade(color, theme)} />;
}

export function FoldedStripColumnsBody({ layout, steps, options }) {
  const theme = useTheme(), { colors } = theme;
  const count = layout.panels.length;
  const accent = options.accent ?? colors.accent;
  const stripColors = options.colors === "palette"
    ? itemColors(count, { colors: "palette", accent, palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: 0.45, theme });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.panels.map((panel) => (
      <StyleSolid key={`screen-${panel.index}`} faces={panel.screen} color={colors.edge} treatment={paint} labels={{
        [panel.facing]: <g>
          <PanelIcon icon={steps[panel.index].icon} x={panel.icon.x} y={panel.icon.y} color={stripColors[panel.index]} />
          <FaceText lines={panel.description.lines} x={panel.description.x} y={panel.description.y} role="body" />
        </g>,
      }} />
    ))}
    {layout.panels.map((panel) => (
      <StyleSolid key={`strip-${panel.index}`} faces={panel.strip} color={stripColors[panel.index]} treatment={paint} labels={{
        [panel.facing]: <g>
          <FaceText lines={panel.number.lines} x={panel.number.x} y={panel.number.y} role="strong" />
          <FaceText lines={panel.title.lines} x={panel.title.x} y={panel.title.y} role="strong" />
        </g>,
      }} />
    ))}
  </g>;
}
