import React from "react";
import {
  DASHES,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  boxFaces,
  castShadow,
  contactShadow,
  evenCeil,
  isometricProjection,
  measureLines,
  mixHex,
  prismFaces,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  styleGeometry,
  styleText,
  useTheme,
  wrapEyebrow,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// True isometric floor, one page pixel across per unit along the row, so sizes read as page sizes. Every tower stands
// corner-on in one row across the page: "along" runs across it (u - v), "depth" down it (u + v).
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
// One slab per level: its square footprint's side (the tower's half-width on the page), its thickness, the smallest
// even gap that keeps neighbouring slabs separate steps, and how far a group color moves toward the theme's surface
// for the shared pastel material. Every tower shares these, so equal levels stand equally high.
const SLAB = Object.freeze({ side: 28, thickness: 16, gap: 6, pastel: 0.4 });
// Planned slabs up to a target: a plain surface fill and a dashed outline in the group's color.
const GHOST = Object.freeze({ lineWidth: 1 });
// The touching platforms: how far a group color moves toward the surface for its floor, the room around a group name
// on a platform's front face, and the floor kept in front of and behind the towers and their cast shadows.
const PLATFORM = Object.freeze({ tint: 0.7, padX: 10, padY: 6, front: 16, back: 8 });
// The neutral plinth under every platform.
const PLINTH = Object.freeze({ height: 8 });
// The scale tower's floor: how far it reaches past the tower on its open left side. The neutral scale: how far its
// slabs move from the muted text role, and its platform from the edge role, toward the theme's surface.
const KEY_MARGIN = 6;
const SCALE = Object.freeze({ slabTint: 0.55, platformTint: 0.5 });
// The smallest clear run between two towers along the row.
const TOWER_GAP = 16;
// Item names above their towers: wrap width, how far one long word may widen it, the gap to the tower's top, and the
// clear run between neighbouring names.
const NAME = Object.freeze({ maxWidth: 76, gap: 8, clearance: 14 });
// Level names left of the scale tower: their gap to it and to the floor's receding edge, and the room between rows.
const LEVEL_NAME = Object.freeze({ gap: 8, rowGap: 2 });
// How far a contact shadow spreads past a tower's foot.
const CONTACT_SPREAD = 2;
// The key row under the plinth: the slab glyph's side and thickness, and the gaps around its entries.
const KEY = Object.freeze({ side: 7, thickness: 6, glyphGap: 6, entryGap: 18 });

const depthOf = ([u, v]) => u + v;

// The square footprint of a tower centered at along on the row's depth 0, corner-on: its back corner first.
function footprint(along, side) {
  const u = (along - side) / 2, v = (-side - along) / 2;
  return [[u, v], [u + side, v], [u + side, v + side], [u, v + side]];
}

// A platform from along aL to aR at the towers' depth, between the floor's front and back edges (straight across the
// page): its ends run back along -v (constant u), parallel to every cast shadow, so they never cut a tower or its
// shadow. Past the floor's last shadow, at vMin, its back corner turns square, so the floor's far end stays short.
function platformOutline(aL, aR, { front, back, vMin }) {
  const backRight = back - aR / 2 < vMin ? [[aR / 2, vMin], [back - vMin, vMin]] : [[aR / 2, back - aR / 2]];
  return [[aL / 2, front - aL / 2], [aR / 2, front - aR / 2], ...backRight, [aL / 2, back - aL / 2]];
}

// The slabs of one tower: filled from the lowest level up to current, planned up to target.
function slabsOf({ current, target }, base, pitch) {
  return Array.from({ length: target ?? current }, (_, level) => ({ z: base + level * pitch, planned: level >= current }));
}

// The one pitch between neighbouring towers. Each name sits just above its own tower's top (tops are heights above
// the platform), so two names compete for room only where their heights overlap, and a name must clear its
// neighbour's tower only where that tower rises past it; otherwise the towers alone set the pitch.
function rowPitch(names, tops) {
  const span = (index) => [tops[index] + NAME.gap, tops[index] + NAME.gap + names[index].height];
  const clearOf = (index) => names[index].width / 2 + SLAB.side + NAME.clearance;
  const neighbours = names.slice(1).flatMap((name, left) => {
    const right = left + 1, [lowLeft, highLeft] = span(left), [lowRight, highRight] = span(right);
    const shareHeight = lowLeft < highRight + NAME.clearance && lowRight < highLeft + NAME.clearance;
    return [
      shareHeight ? (names[left].width + name.width) / 2 + NAME.clearance : 0,
      tops[right] > lowLeft - NAME.clearance ? clearOf(left) : 0,
      tops[left] > lowRight - NAME.clearance ? clearOf(right) : 0,
    ];
  });
  const secondNeighbours = names.slice(2).map((name, left) => ((names[left].width + name.width) / 2 + NAME.clearance) / 2);
  return evenCeil(Math.max(2 * SLAB.side + TOWER_GAP, ...neighbours, ...secondNeighbours));
}

export function layoutLevelTowers({ levels, levelLabel, groups, towers, currentLabel, targetLabel }, measureText, options) {
  const geometry = styleGeometry(options), text = styleText(options), scale = geometry.textScale;
  const names = towers.map((tower) => wrapTitleBlock({
    title: tower.name,
    ...(tower.target !== undefined && { description: `${targetLabel}: ${levels[tower.target - 1]}` }),
  }, { style: { ...text, description: TYPE_SCALE.small }, maxWidth: NAME.maxWidth * scale, wordCap: Infinity, measureText }));
  const levelNames = levels.map((name) => measureLines([name], { style: TYPE_SCALE.small, measureText }));
  const heading = wrapEyebrow(levelLabel, { maxWidth: NAME.maxWidth * scale, wordCap: Infinity, measureText });
  const pitchZ = evenCeil(Math.max(SLAB.thickness + SLAB.gap, Math.max(...levelNames.map((name) => name.height)) + LEVEL_NAME.rowGap));
  const heightOf = (count) => (count - 1) * pitchZ + SLAB.thickness;
  const groupNames = groups.map((group) => wrapEyebrow(group, { maxWidth: 2 * NAME.maxWidth * scale, wordCap: Infinity, measureText }));
  const headingPitch = Math.max(...groupNames.map((name, group) => (name.width + 2 * PLATFORM.padX) / towers.filter((tower) => tower.group === group).length));
  const pitch = evenCeil(Math.max(rowPitch(names, towers.map((tower) => heightOf(tower.target ?? tower.current))), headingPitch));
  const side = SLAB.side;
  // The scale tower stands first at along 0 on its own neutral platform, named like the groups' platforms; each item
  // follows one pitch apart, its group's members together.
  const keyLeft = -SLAB.side - KEY_MARGIN, keyRight = keyLeft + Math.max(pitch / 2 + SLAB.side + KEY_MARGIN, heading.width + 2 * PLATFORM.padX);
  // The first name clears the scale tower, the tallest on the floor.
  const first = Math.max(keyRight + pitch / 2, side + NAME.clearance + names[0].width / 2);
  const centers = towers.map((_, index) => first + index * pitch);
  const spans = groups.map((_, group) => {
    const members = towers.flatMap((tower, index) => (tower.group === group ? [index] : []));
    return { group, first: members[0], last: members.at(-1) };
  });
  const thickness = evenCeil(Math.max(heading.height, ...groupNames.map((name) => name.height)) + 2 * PLATFORM.padY);
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  const standing = [
    { along: 0, count: levels.length },
    ...towers.map((tower, index) => ({ along: centers[index], count: tower.current })),
  ].flatMap(({ along, count }) => shadowFootprint(draft, footprint(along, side), heightOf(count)));
  const floor = {
    front: side + PLATFORM.front,
    back: Math.min(...standing.map(depthOf)) - PLATFORM.back,
    vMin: Math.min(...standing.map(([, v]) => v)) - PLATFORM.back,
  };
  const seams = spans.map(({ first, last }) => [centers[first] - pitch / 2, centers[last] + pitch / 2]);
  const rowEnd = seams.at(-1)[1];

  const place = (project) => {
    const plinth = prismFaces(project, platformOutline(keyLeft, rowEnd, floor), -PLINTH.height, PLINTH.height);
    // A platform's faces and its name centered on its front face.
    const platform = ([aL, aR], lines) => {
      const [left, top] = project([aL / 2, floor.front - aL / 2, thickness]), [right] = project([aR / 2, floor.front - aR / 2, thickness]);
      return { faces: prismFaces(project, platformOutline(aL, aR, floor), 0, thickness), name: { lines, x: roundCoordinate((left + right) / 2), y: roundCoordinate(top + (thickness - lines.height) / 2) } };
    };
    const keyPlatform = platform([keyLeft, keyRight], heading);
    const platforms = spans.map(({ group }, index) => ({ group, ...platform(seams[index], groupNames[group]) }));
    const solid = (along, z, height) => {
      const [[u, v]] = footprint(along, side);
      return boxFaces(project, [u, v, z], [side, side, height]);
    };
    const tower = (along, slabs) => slabs.map((slab) => ({ ...slab, faces: solid(along, slab.z, SLAB.thickness) }));
    const topOf = (slabs) => Math.min(...slabs.at(-1).faces.top.map(([, y]) => y));
    const shadows = (along, count) => [
      { kind: "cast", points: castShadow(project, footprint(along, side), thickness, heightOf(count)) },
      { kind: "contact", points: contactShadow(project, footprint(along, side), thickness, CONTACT_SPREAD) },
    ];
    const items = towers.map((item, index) => {
      const slabs = tower(centers[index], slabsOf(item, thickness, pitchZ));
      const [x] = project([centers[index] / 2, -centers[index] / 2, 0]);
      return { group: item.group, slabs, shadows: shadows(centers[index], item.current), name: { block: names[index], x, y: roundCoordinate(topOf(slabs) - NAME.gap - names[index].height) } };
    });
    const scaleSlabs = tower(0, slabsOf({ current: levels.length }, thickness, pitchZ));
    // Level names stand right-aligned left of the scale tower, each level with its slab, and clear of the floor's
    // left edge, which recedes up and to the right from the front corner.
    const [vertexX] = scaleSlabs[0].faces.left[0];
    const [cornerX, cornerY] = project([keyLeft / 2, floor.front - keyLeft / 2, thickness]);
    const floorEdgeX = (y) => cornerX + (cornerY - y) * Math.sqrt(3);
    const rows = scaleSlabs.map((slab, level) => {
      const [, middle] = project([-side / 2, side / 2, slab.z + SLAB.thickness / 2]);
      return { lines: levelNames[level], y: roundCoordinate(middle - levelNames[level].height / 2) };
    });
    const levelX = roundCoordinate(Math.min(vertexX - LEVEL_NAME.gap, ...rows.map((row) => floorEdgeX(row.y + row.lines.height) - LEVEL_NAME.gap)));
    const scaleTower = {
      slabs: scaleSlabs,
      shadows: shadows(0, levels.length),
      levels: rows.map((row) => ({ ...row, x: levelX })),
    };
    const floorBottom = Math.max(...plinth.sides.flatMap((face) => face.points.map(([, y]) => y)));
    const [keyX] = project([keyLeft / 2, floor.front - keyLeft / 2, 0]);
    return { plinth, keyPlatform, platforms, items, scaleTower, keyTop: roundCoordinate(floorBottom + geometry.gap), keyX: roundCoordinate(keyX) };
  };

  // A key glyph is one small slab, corner-on like the towers', standing with its left corner at x and its top at y.
  const glyphHeight = 2 * KEY.side * UNIT.unitY + KEY.thickness;
  const glyph = (x, y, planned) => {
    const project = isometricProjection({ x: x + KEY.side, y: y + KEY.side * UNIT.unitY + KEY.thickness, ...UNIT });
    const [[u, v]] = footprint(0, KEY.side);
    return { planned, faces: boxFaces(project, [u, v, 0], [KEY.side, KEY.side, KEY.thickness]) };
  };
  const keyLabels = [currentLabel, targetLabel].filter((label) => label !== undefined).map((label) => measureLines([label], { style: TYPE_SCALE.small, measureText }));
  const keyRow = (left, top) => {
    let x = left;
    const rowHeight = Math.max(glyphHeight, ...keyLabels.map((label) => label.height));
    return keyLabels.map((label, index) => {
      const entry = {
        glyph: glyph(x, roundCoordinate(top + (rowHeight - glyphHeight) / 2), index === 1),
        label: { lines: label, x: x + 2 * KEY.side + KEY.glyphGap, y: roundCoordinate(top + (rowHeight - label.height) / 2) },
      };
      x += 2 * KEY.side + KEY.glyphGap + label.width + KEY.entryGap;
      return entry;
    });
  };

  const sketch = place(draft);
  const sketchKey = keyRow(sketch.keyX, sketch.keyTop);
  const box = (lines, x, y, anchor) => {
    const left = anchor === "middle" ? x - lines.width / 2 : anchor === "end" ? x - lines.width : x;
    return [[left, y], [left + lines.width, y + lines.height]];
  };
  const solidPoints = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])].flat();
  const points = [
    ...solidPoints(sketch.plinth), ...[sketch.keyPlatform, ...sketch.platforms].flatMap((platform) => solidPoints(platform.faces)),
    ...[...sketch.items, sketch.scaleTower].flatMap((item) => item.slabs.flatMap((slab) => solidPoints(slab.faces))),
    ...sketch.items.flatMap((item) => box(item.name.block, item.name.x, item.name.y, "middle")),
    ...sketch.scaleTower.levels.flatMap((row) => box(row.lines, row.x, row.y, "end")),
    ...sketchKey.flatMap((entry) => [...solidPoints(entry.glyph.faces), ...box(entry.label.lines, entry.label.x, entry.label.y, "start")]),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  const placed = place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT }));
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    groupCount: groups.length,
    geometry,
    ...placed,
    key: keyRow(placed.keyX, placed.keyTop),
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

// A planned slab: its outline seen from above, with the three edges that meet at its near top corner, dashed over the
// theme surface, so it reads as a step still to build rather than a solid one.
function PlannedSlab({ faces, color }) {
  const theme = useTheme(), { top, left, right } = faces;
  return <g>
    <polygon points={pointList([top[0], top[1], right[0], left[1], left[0], top[3]])} fill={theme.colors.surface} stroke={color} strokeWidth={GHOST.lineWidth} strokeDasharray={DASHES.dashed} strokeLinejoin="round" />
    <polyline points={pointList([top[3], top[2], top[1]])} fill="none" stroke={color} strokeWidth={GHOST.lineWidth} strokeDasharray={DASHES.dashed} />
    <line x1={top[2][0]} y1={top[2][1]} x2={left[1][0]} y2={left[1][1]} stroke={color} strokeWidth={GHOST.lineWidth} strokeDasharray={DASHES.dashed} />
  </g>;
}

function Slabs({ slabs, color, treatment, plannedColor }) {
  return slabs.map((slab, index) => slab.planned
    ? <PlannedSlab key={index} faces={slab.faces} color={plannedColor} />
    : <StyleSolid key={index} faces={slab.faces} color={color} treatment={treatment} />);
}

export function LevelTowersBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.groupCount, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const scaleColor = mixHex(theme.colors.muted, theme.colors.surface, SCALE.slabTint);
  const shadows = [...layout.items, layout.scaleTower].flatMap((item) => item.shadows);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={paint} />
    {[{ ...layout.keyPlatform, color: mixHex(theme.colors.edge, theme.colors.surface, SCALE.platformTint) }, ...layout.platforms.map((platform) => ({ ...platform, color: mixHex(colors[platform.group], theme.colors.surface, PLATFORM.tint) }))].map((platform, index) => (
      <StyleSolid key={index} faces={platform.faces} color={platform.color} treatment={paint} labels={{ left: <TextLines textLines={platform.name.lines} x={platform.name.x} y={platform.name.y} anchor="middle" /> }} />
    ))}
    {shadows.filter((shadow) => shadow.kind === "cast").map((shadow, index) => <SolidShadow key={index} kind="cast" points={shadow.points} />)}
    {shadows.filter((shadow) => shadow.kind === "contact").map((shadow, index) => <SolidShadow key={index} kind="contact" points={shadow.points} />)}
    <Slabs slabs={layout.scaleTower.slabs} color={scaleColor} treatment={paint} />
    {layout.items.map((item, index) => <Slabs key={index} slabs={item.slabs} color={mixHex(colors[item.group], theme.colors.surface, SLAB.pastel)} plannedColor={colors[item.group]} treatment={paint} />)}
    {layout.scaleTower.levels.map((row, index) => <TextLines key={index} textLines={row.lines} x={row.x} y={row.y} anchor="end" />)}
    {layout.items.map((item, index) => <TitleBlock key={index} titleBlock={item.name.block} x={item.name.x} y={item.name.y} anchor="middle" />)}
    {layout.key.map((entry, index) => <g key={index}>
      {entry.glyph.planned
        ? <PlannedSlab faces={entry.glyph.faces} color={colors[0]} />
        : <StyleSolid faces={entry.glyph.faces} color={mixHex(colors[0], theme.colors.surface, SLAB.pastel)} treatment={paint} />}
      <TextLines textLines={entry.label.lines} x={entry.label.x} y={entry.label.y} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}
