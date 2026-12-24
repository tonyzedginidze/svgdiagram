import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, boxFaces, castShadow, contactShadow, countShareText, decimalIntegerGrid, evenCeil, mixHex,
  paletteColor, roundCoordinate, scopedId, styleGeometry, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, and how far one unit of depth toward the reader moves a point left and down the page,
// so every row stays level and the panels show their glass, front edge and right end.
const VIEW = Object.freeze({ scale: 32, depthX: 0.42, depthY: 0.5 });
// A solar panel in grid units: width along the row, gap to its neighbour, slope length, tilt in degrees, slab
// thickness, height of its low front edge, the frame left around the glass, and its cell grid (across, up the slope).
export const PANEL = Object.freeze({ width: 1, gap: 0.12, length: 1.5, tilt: 25, thickness: 0.08, low: 0.5, frame: 0.07, columns: 3, rows: 5, max: 16 });
// The stand: post and rail cross-section, and where the front and back rails sit as fractions of the slope.
const STAND = Object.freeze({ size: 0.08, front: 0.18, back: 0.82 });
// The row-end tag in page px: gap from the row, padding, gap between the share and the amounts, the widest name,
// and the clear gap between a tag and the neighbouring rows.
const TAG = Object.freeze({ gap: 12, padding: 8, lineGap: 2, columnGap: 8, nameWidth: 170, rowGap: 10 });
// The key below the rows in page px: gap above it, padding, swatch size, gap from swatch to text, gap between entries.
const KEY = Object.freeze({ gap: 16, padding: 8, swatch: [24, 16], swatchGap: 6, entryGap: 18, textWidth: 170 });
// The contact shadow's spread around a row's stand, in grid units.
const SHADOW = Object.freeze({ contact: 0.08 });
// Colors: glass is indigo deepened toward the ink, its cell lines lightened back toward the surface; the frame and
// stand are slate lightened toward the surface; offline glass is slate lightened, its cross slate deepened.
const COLOR = Object.freeze({ glass: 0.62, cells: 0.3, frame: 0.55, stand: 0.35, offline: 0.45, offlineCells: 0.35, cross: 0.35 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const slope = [Math.cos(radians(PANEL.tilt)), Math.sin(radians(PANEL.tilt))];
const project = ([u, v, z]) => [roundCoordinate(VIEW.scale * (u - VIEW.depthX * v)), roundCoordinate(VIEW.scale * (VIEW.depthY * v - z))];
const pitch = PANEL.width + PANEL.gap;

// Each row's installed and online panel counts: capacity and value in whole panels of unitValue, exact on one decimal grid.
export function panelCounts(unitValue, resources) {
  const [unit, ...amounts] = decimalIntegerGrid([unitValue, ...resources.flatMap((resource) => [resource.capacity, resource.value])]).values;
  return resources.map((_, index) => {
    const field = `resources[${index}]`, capacity = amounts[2 * index], value = amounts[2 * index + 1];
    if (capacity % unit !== 0n) throw new TypeError(`${field}.capacity must be a whole multiple of unitValue, so every panel stands for the same amount`);
    if (value % unit !== 0n) throw new TypeError(`${field}.value must be a whole multiple of unitValue, so it lights whole panels`);
    if (value > capacity) throw new TypeError(`${field}.value must not exceed its capacity`);
    const installed = capacity / unit;
    if (installed > BigInt(PANEL.max)) throw new TypeError(`${field}.capacity is ${installed} panels of unitValue; choose a unitValue that makes every row at most ${PANEL.max} panels`);
    return { installed: Number(installed), online: Number(value / unit) };
  });
}

// A point on a panel whose low front edge starts at the origin: across the row, up the slope, and off the glass plane
// (negative below it).
const panelPoint = (across, up, off = 0) => [across, -up * slope[0] + off * slope[1], PANEL.low + up * slope[1] + off * slope[0]];

// One panel at the origin: its framed slab, glass, cell lines, the offline cross, its two posts, and its floor outline.
function panelPrototype() {
  const { width, length, thickness, frame, columns, rows } = PANEL;
  const at = (across, up, off) => project(panelPoint(across, up, off));
  const slab = {
    top: [at(0, 0), at(width, 0), at(width, length), at(0, length)],
    sides: [
      { facing: "right", points: [at(width, 0, -thickness), at(width, length, -thickness), at(width, length), at(width, 0)] },
      { facing: "left", points: [at(0, 0, -thickness), at(width, 0, -thickness), at(width, 0), at(0, 0)] },
    ],
  };
  const inner = [frame, width - frame], up = [frame, length - frame];
  const glass = [at(inner[0], up[0]), at(inner[1], up[0]), at(inner[1], up[1]), at(inner[0], up[1])];
  const cells = [
    ...Array.from({ length: columns - 1 }, (_, index) => inner[0] + ((index + 1) * (inner[1] - inner[0])) / columns).map((across) => [at(across, up[0]), at(across, up[1])]),
    ...Array.from({ length: rows - 1 }, (_, index) => up[0] + ((index + 1) * (up[1] - up[0])) / rows).map((along) => [at(inner[0], along), at(inner[1], along)]),
  ];
  const cross = [[glass[0], glass[2]], [glass[1], glass[3]]];
  const posts = [STAND.front, STAND.back].map((fraction) => {
    const [, v, z] = panelPoint(width / 2, fraction * length, -thickness);
    return boxFaces(project, [width / 2 - STAND.size / 2, v - STAND.size / 2, 0], [STAND.size, STAND.size, z - STAND.size]);
  });
  return { slab, glass, cells, cross, posts };
}

// The two rails along a row of length across, each resting on its posts under the panels.
function rowRails(length) {
  return [STAND.front, STAND.back].map((fraction) => {
    const [, v, z] = panelPoint(0, fraction * PANEL.length, -PANEL.thickness);
    return boxFaces(project, [PANEL.width / 2 - STAND.size, v - STAND.size / 2, z - STAND.size], [length - PANEL.width + 2 * STAND.size, STAND.size, STAND.size]);
  });
}

const translate = (points, [x, y]) => points.map(([px, py]) => [roundCoordinate(px + x), roundCoordinate(py + y)]);
const facePoints = (faces) => [...faces.top, ...(faces.sides ?? [faces.left, faces.right]).flatMap((side) => side.points ?? side)];
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// A row's tag text: its name, the derived share online and the supplied amounts.
function rowTag(resource, count, formats, measureText, localize) {
  const name = wrapLines(resource.label, { style: TYPE_SCALE.bodyStrong, maxWidth: TAG.nameWidth, measureText });
  const share = wrapLines(countShareText(count.online, count.installed, localize.language), { style: TYPE_SCALE.bodyStrong, maxWidth: TAG.nameWidth, measureText });
  const amounts = wrapLines(`${formats.plain(resource.value)} / ${formats.unit(resource.capacity)}`, { style: TYPE_SCALE.small, maxWidth: TAG.nameWidth, measureText });
  const width = Math.ceil(2 * TAG.padding + Math.max(name.width, share.width + TAG.columnGap + amounts.width));
  return { name, share, amounts, width, contentHeight: name.height + TAG.lineGap + Math.max(share.height, amounts.height) };
}

// The key's entries left to right: online glass, offline glass, one panel's amount, and the share's heading.
function keyEntries({ valueLabel, remainingLabel, utilizationLabel, unitValue }, formats, measureText) {
  const wrap = (text, style = TYPE_SCALE.small) => wrapLines(text, { style, maxWidth: KEY.textWidth, measureText });
  const entries = [
    { swatch: "online", text: wrap(valueLabel) },
    { swatch: "offline", text: wrap(remainingLabel) },
    { swatch: "frame", text: wrap(`= ${formats.unit(unitValue)}`) },
    { glyph: wrap("%", TYPE_SCALE.bodyStrong), text: wrap(utilizationLabel) },
  ];
  let x = KEY.padding;
  const placed = entries.map((entry) => {
    const mark = entry.glyph ? entry.glyph.width : KEY.swatch[0];
    const item = { ...entry, x, textX: x + mark + KEY.swatchGap };
    x = item.textX + entry.text.width + KEY.entryGap;
    return item;
  });
  const height = Math.ceil(2 * KEY.padding + Math.max(KEY.swatch[1], ...entries.map((entry) => entry.text.height)));
  return { entries: placed, width: Math.ceil(x - KEY.entryGap + KEY.padding), height };
}

export function layoutSolarArray(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const { resources, unitValue, unit } = parameters;
  const counts = panelCounts(unitValue, resources);
  const amounts = [unitValue, ...resources.flatMap((resource) => [resource.capacity, resource.value])];
  const formats = { plain: amountFormatter(amounts, undefined, localize.language), unit: amountFormatter(amounts, { suffix: unit }, localize.language) };
  const panel = panelPrototype();
  const tags = resources.map((resource, index) => rowTag(resource, counts[index], formats, measureText, localize));
  const tagHeight = Math.ceil(2 * TAG.padding + Math.max(...tags.map((tag) => tag.contentHeight)));

  // A row at the origin: its points' extent about the middle of its last panel's right glass edge, where its tag centers.
  const rowShape = (installed) => {
    const length = installed * pitch - PANEL.gap;
    const rails = rowRails(length);
    const last = project([(installed - 1) * pitch, 0, 0]);
    const footprint = [[0, -PANEL.length * slope[0] - PANEL.thickness], [length, -PANEL.length * slope[0] - PANEL.thickness], [length, 0], [0, 0]];
    const standLine = [STAND.front, STAND.back].map((fraction) => panelPoint(0, fraction * PANEL.length)[1]);
    const standFootprint = [[0, standLine[1]], [length, standLine[1]], [length, standLine[0]], [0, standLine[0]]];
    const shadows = [
      { kind: "cast", points: castShadow(project, footprint, 0, PANEL.low + PANEL.length * slope[1]) },
      { kind: "contact", points: contactShadow(project, standFootprint, 0, SHADOW.contact) },
    ];
    const points = [...facePoints(panel.slab), ...panel.posts.flatMap(facePoints)];
    const extent = extentOf([...points, ...translate(points, last), ...rails.flatMap(facePoints), ...shadows.flatMap((shadow) => shadow.points)]);
    const anchor = project([installed * pitch - PANEL.gap, ...panelPoint(0, PANEL.length / 2).slice(1)]);
    return { rails, shadows, extent, anchor: [extent.maxX, anchor[1]] };
  };
  const shapes = counts.map((count) => rowShape(count.installed));
  const above = Math.max(...shapes.map((shape) => shape.anchor[1] - shape.extent.minY));
  const below = Math.max(...shapes.map((shape) => shape.extent.maxY - shape.anchor[1]));
  const screenPitch = Math.max(tagHeight + TAG.rowGap, tagHeight / 2 + Math.max(above, below) + TAG.rowGap);
  const rowDepth = screenPitch / (VIEW.scale * VIEW.depthY);

  const rows = counts.map((count, index) => {
    const shape = shapes[index], origin = project([0, index * rowDepth, 0]);
    const shift = (points) => translate(points, origin);
    const moveFaces = (faces) => ({ top: shift(faces.top), left: shift(faces.left), right: shift(faces.right) });
    const panels = Array.from({ length: count.installed }, (_, at) => ({ offset: project([at * pitch, index * rowDepth, 0]), online: at < count.online }));
    const tag = tags[index];
    const tagX = Math.ceil(shape.anchor[0] + origin[0] + TAG.gap), tagY = Math.round(shape.anchor[1] + origin[1] - tagHeight / 2);
    return {
      panels, rails: shape.rails.map(moveFaces), shadows: shape.shadows.map((shadow) => ({ ...shadow, points: shift(shadow.points) })),
      extent: { minX: shape.extent.minX + origin[0], maxX: shape.extent.maxX + origin[0], minY: shape.extent.minY + origin[1], maxY: shape.extent.maxY + origin[1] },
      tag: { ...tag, x: tagX, y: tagY, height: tagHeight },
    };
  });

  const key = keyEntries(parameters, formats, measureText);
  const frontRow = rows.at(-1);
  key.x = Math.round(Math.min(...rows.map((row) => row.extent.minX)));
  key.y = Math.ceil(Math.max(...rows.map((row) => row.extent.maxY), frontRow.tag.y + tagHeight) + KEY.gap);

  const bounds = extentOf([
    ...rows.flatMap((row) => [[row.extent.minX, row.extent.minY], [row.extent.maxX, row.extent.maxY], [row.tag.x + row.tag.width, row.tag.y], [row.tag.x, row.tag.y + tagHeight]]),
    [key.x, key.y], [key.x + key.width, key.y + key.height],
  ]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift, panel, rows, key };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");
const segmentsPath = (segments) => segments.map(([[x1, y1], [x2, y2]]) => `M${x1} ${y1}L${x2} ${y2}`).join("");

// A flat key swatch of a panel's glass: online with its cells, offline with its cross, or the frame alone.
function Swatch({ kind, x, y, palette }) {
  const [width, height] = KEY.swatch, columns = [1, 2].map((index) => roundCoordinate(x + (index * width) / 3)), middle = y + height / 2;
  const fill = { online: palette.glass, offline: palette.offline, frame: palette.frameTop }[kind];
  return <g>
    <rect x={x} y={y} width={width} height={height} rx={2} fill={fill} stroke={palette.frame} strokeWidth={1.5} />
    {kind === "online" && <path d={`${columns.map((column) => `M${column} ${y}L${column} ${y + height}`).join("")}M${x} ${middle}L${x + width} ${middle}`} stroke={palette.cells} strokeWidth={0.75} fill="none" />}
    {kind === "offline" && <path d={`M${x + 3} ${y + 3}L${x + width - 3} ${y + height - 3}M${x + width - 3} ${y + 3}L${x + 3} ${y + height - 3}`} stroke={palette.cross} strokeWidth={1.5} strokeLinecap="round" fill="none" />}
  </g>;
}

export function SolarArrayBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const ink = theme.mode === "dark" ? colors.surface : colors.strong;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const glass = mixHex(paletteColor("indigo"), ink, COLOR.glass), slate = paletteColor("slate");
  const offline = mixHex(slate, colors.surface, COLOR.offline);
  const palette = {
    glass, cells: mixHex(glass, colors.surface, COLOR.cells), frame: mixHex(slate, colors.surface, COLOR.frame), frameTop: colors.surface,
    stand: mixHex(slate, colors.surface, COLOR.stand), offline, offlineCells: mixHex(offline, colors.surface, COLOR.offlineCells), cross: mixHex(slate, ink, COLOR.cross),
  };
  const { panel, rows, key } = layout;
  const ids = {
    posts: scopedId("solar-posts", [palette.stand, panel.posts.flatMap(facePoints).flat()]),
    slab: scopedId("solar-slab", [palette.frame, facePoints(panel.slab).flat()]),
    online: scopedId("solar-online", [glass, palette.cells, panel.glass.flat()]),
    offline: scopedId("solar-offline", [offline, palette.cross, panel.glass.flat()]),
  };
  const instances = (row, id) => row.panels.map((item, index) => <use key={index} href={`#${typeof id === "function" ? id(item) : id}`} transform={`translate(${item.offset[0]} ${item.offset[1]})`} />);
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <defs>
      <g id={ids.posts}>{panel.posts.map((post, index) => <StyleSolid key={index} faces={post} color={palette.stand} treatment={paint} />)}</g>
      <g id={ids.slab}><StyleSolid faces={panel.slab} color={palette.frame} treatment={paint} /></g>
      <g id={ids.online}>
        <polygon points={pointList(panel.glass)} fill={glass} />
        <path d={segmentsPath(panel.cells)} stroke={palette.cells} strokeWidth={0.75} fill="none" />
      </g>
      <g id={ids.offline}>
        <polygon points={pointList(panel.glass)} fill={offline} />
        <path d={segmentsPath(panel.cells)} stroke={palette.offlineCells} strokeWidth={0.75} fill="none" />
        <path d={segmentsPath(panel.cross)} stroke={palette.cross} strokeWidth={1.75} strokeLinecap="round" fill="none" />
      </g>
    </defs>
    {rows.flatMap((row) => row.shadows).map((shadow, index) => <SolidShadow key={index} points={shadow.points} kind={shadow.kind} />)}
    {rows.map((row, index) => <g key={index}>
      {instances(row, ids.posts)}
      {row.rails.map((rail, at) => <StyleSolid key={at} faces={rail} color={palette.stand} treatment={paint} />)}
      {row.panels.map((item, at) => <g key={at} transform={`translate(${item.offset[0]} ${item.offset[1]})`}>
        <use href={`#${ids.slab}`} />
        <use href={`#${item.online ? ids.online : ids.offline}`} />
      </g>)}
    </g>)}
    {rows.map(({ tag }, index) => {
      const lower = tag.y + TAG.padding + tag.name.height + TAG.lineGap, shareX = tag.x + TAG.padding;
      return <g key={index}>
        <Surface x={tag.x} y={tag.y} width={tag.width} height={tag.height} radius={6} />
        <TextLines textLines={tag.name} x={shareX} y={tag.y + TAG.padding} textColor={colors.strong} />
        <TextLines textLines={tag.share} x={shareX} y={lower} textColor={colors.strong} />
        <TextLines textLines={tag.amounts} x={shareX + tag.share.width + TAG.columnGap} y={lower + (tag.share.height - tag.amounts.height) / 2} textColor={colors.muted} />
      </g>;
    })}
    <Surface x={key.x} y={key.y} width={key.width} height={key.height} radius={6} />
    {key.entries.map((entry, index) => {
      const middle = key.y + key.height / 2;
      return <g key={index}>
        {entry.glyph
          ? <TextLines textLines={entry.glyph} x={key.x + entry.x} y={middle - entry.glyph.height / 2} textColor={colors.strong} />
          : <Swatch kind={entry.swatch} x={key.x + entry.x} y={middle - KEY.swatch[1] / 2} palette={palette} />}
        <TextLines textLines={entry.text} x={key.x + entry.textX} y={middle - entry.text.height / 2} textColor={colors.body} />
      </g>;
    })}
  </g>;
}
