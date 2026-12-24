import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleCard, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, castShadow, cardShadowReach, contactShadow,
  countShareText, diagonalFloorPoint, evenCeil, isometricProjection, mixHex, paletteColor, prismFaceFills, prismFaces,
  roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The tray projection: page pixels per floor unit across (unitX) and down (unitY), per unit of height (unitZ), and how far
// each tray is turned on the floor so its front and right end both face the viewer.
const VIEW = Object.freeze({ unitX: 23, unitY: 13.5, unitZ: 24, turnDegrees: 14 });
// One cell per floor unit: the open well's share of it, the solid border round the grid, the soil level and the rim top.
const TRAY = Object.freeze({ hole: 0.8, border: 0.32, soil: 0.4, top: 0.52, contact: 0.1, gap: 24 });
// Seedling and seed marks in page pixels, from the visible soil point at a cell's center.
const SPROUT = Object.freeze({ stem: 10, leafSpan: 7.5, leafRise: 3.5, leafLift: 5.5, stemWidth: 1.6, seedRx: 2.6, seedRy: 1.6 });
// Hanging tray tags: inner padding, the gap below the tray's front edge across the tag, and the strap that holds each tag.
const TAG = Object.freeze({ padX: 12, padY: 8, rowGap: 2, valueGap: 6, drop: 9, strap: 5 });
// The key's mini cells and the header spacing.
const KEY = Object.freeze({ glyph: 22, gap: 6, itemGap: 18, headerGap: 10, ruleGap: 18 });

const turn = (VIEW.turnDegrees * Math.PI) / 180;
const floor = ([a, b]) => diagonalFloorPoint([a * Math.cos(turn) - b * Math.sin(turn), a * Math.sin(turn) + b * Math.cos(turn)]);
const at = (project, [a, b], z) => project([...floor([a, b]), z]);
const inset = (1 - TRAY.hole) / 2;
const holeCorners = (a, b) => [[a + inset, b + inset], [a + inset + TRAY.hole, b + inset], [a + inset + TRAY.hole, b + inset + TRAY.hole], [a + inset, b + inset + TRAY.hole]];

function trayGrid(capacity) {
  const rows = Math.ceil(Math.sqrt(capacity / 1.6));
  return { rows, columns: Math.ceil(capacity / rows) };
}

// A whole-count rate compared exactly: a/b > c/d when a*d > c*b.
const compareRates = (left, right) => left.positiveCount * right.count - right.positiveCount * left.count;

// Everything one tray draws, around a projection origin at its back-left floor corner.
function trayGeometry(project, { rows, columns }) {
  const width = columns + TRAY.border * 2, depth = rows + TRAY.border * 2;
  const outer = [[0, 0], [width, 0], [width, depth], [0, depth]];
  const outerFloor = outer.map(floor);
  const cells = Array.from({ length: rows * columns }, (_, index) => {
    const column = index % columns, row = Math.floor(index / columns);
    const a = TRAY.border + column, b = TRAY.border + row;
    return { index, offset: at(project, [a, b], 0), soil: at(project, [a + 0.5, b + 0.5], TRAY.soil), hole: holeCorners(a, b) };
  });
  const sides = prismFaces(project, outerFloor, 0, TRAY.top).sides;
  return {
    cells,
    faces: { top: outer.map((point) => at(project, point, TRAY.top)), holes: cells.map(({ hole }) => hole.map((point) => at(project, point, TRAY.top))), sides },
    shadows: { cast: castShadow(project, outerFloor, 0, TRAY.top), contact: contactShadow(project, outerFloor, 0, TRAY.contact) },
    frontTop: at(project, [width / 2, depth], TRAY.top),
    frontEdge: [at(project, [0, depth], 0), at(project, [width, depth], 0)],
  };
}

function trayBounds(geometry) {
  const points = [
    ...geometry.faces.top, ...geometry.faces.sides.flatMap(({ points: face }) => face),
    ...geometry.shadows.cast, ...geometry.shadows.contact,
    ...geometry.cells.flatMap(({ soil: [x, y] }) => [[x - SPROUT.leafSpan - 1, y - SPROUT.stem - SPROUT.leafLift - 1], [x + SPROUT.leafSpan + 1, y + SPROUT.seedRy]]),
  ];
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

export function layoutSeedlingTrays({ positiveLabel, negativeLabel, unit, groups }, measureText, options, localize = englishLabels) {
  const capacity = Math.max(...groups.map(({ count }) => count));
  const grid = trayGrid(capacity);
  const local = trayGeometry(isometricProjection({ x: 0, y: 0, ...VIEW }), grid);
  const bounds = trayBounds(local);
  const trayWidth = bounds.right - bounds.left;
  const reach = cardShadowReach(options);

  const best = groups.reduce((top, group) => (compareRates(group, top) > 0 ? group : top), groups[0]);
  const allTied = groups.every((group) => compareRates(group, best) === 0);
  const leaders = allTied ? [] : groups.filter((group) => compareRates(group, best) === 0);
  const rateOf = ({ positiveCount, count }) => countShareText(positiveCount, count, localize.language);

  const tagText = groups.map((group) => {
    const name = wrapLines(group.name, { style: TYPE_SCALE.bodyStrong, measureText, maxWidth: trayWidth - TAG.padX * 2, wordCap: trayWidth + 24 });
    const rate = wrapLines(rateOf(group), { style: TYPE_SCALE.title, measureText, maxWidth: 200 });
    const counts = wrapLines(localize("{0} of {1}", [group.positiveCount, group.count]), { style: TYPE_SCALE.small, measureText, maxWidth: 200 });
    return { name, rate, counts, valueWidth: rate.width + TAG.valueGap + counts.width };
  });
  const tagInner = Math.max(...tagText.flatMap(({ name, valueWidth }) => [name.width, valueWidth]));
  const tagWidth = evenCeil(tagInner + TAG.padX * 2);
  const tagHeight = evenCeil(TAG.padY * 2 + Math.max(...tagText.map(({ name }) => name.height)) + TAG.rowGap + TYPE_SCALE.title.lineSpacing);
  const slotWidth = evenCeil(Math.max(trayWidth, tagWidth + reach));
  const sceneWidth = groups.length * slotWidth + (groups.length - 1) * TRAY.gap;

  const unused = groups.some(({ count }) => count < grid.rows * grid.columns);
  const keyItems = [
    { kind: "sprout", label: positiveLabel },
    { kind: "seed", label: negativeLabel },
    ...(unused ? [{ kind: "empty", label: localize("Unused cell") }] : []),
  ].map((item) => ({ ...item, text: wrapLines(item.label, { style: TYPE_SCALE.small, measureText, maxWidth: 150, wordCap: 190 }) }));
  const keyItemWidth = (item) => KEY.glyph + KEY.gap + item.text.width;
  const keyWidth = keyItems.reduce((sum, item) => sum + keyItemWidth(item), 0) + KEY.itemGap * (keyItems.length - 1);

  const summary = wrapTitleBlock({
    eyebrow: localize("Highest rate"),
    title: leaders.length ? `${leaders.map(({ name }) => name).join(", ")} · ${rateOf(best)}` : localize("Every group · {0}", [rateOf(best)]),
    description: localize("One cell = one {0} · rates rounded to 0.1%", [unit]),
  }, { measureText, style: styleText(options), maxWidth: 380, wordCap: 420 });

  const width = evenCeil(Math.max(sceneWidth + 16, summary.width + keyWidth + KEY.ruleGap * 2 + 16));
  const left = (width - sceneWidth) / 2;
  const headerHeight = Math.max(summary.height, KEY.glyph);
  const ruleY = headerHeight + KEY.headerGap;
  const trayTop = ruleY + KEY.ruleGap;
  const originY = trayTop - bounds.top;
  const [[edgeLeftX, edgeLeftY], [edgeRightX, edgeRightY]] = local.frontEdge;
  const edgeY = (x) => edgeLeftY + ((Math.min(Math.max(x, edgeLeftX), edgeRightX) - edgeLeftX) / (edgeRightX - edgeLeftX)) * (edgeRightY - edgeLeftY);
  const trayCenter = (bounds.left + bounds.right) / 2;
  const tagTop = roundCoordinate(originY + Math.max(edgeY(trayCenter - tagWidth / 2), edgeY(trayCenter + tagWidth / 2)) + TAG.drop);
  let keyX = width - 8 - keyWidth;
  const key = keyItems.map((item) => {
    const placed = { ...item, x: keyX, y: headerHeight - KEY.glyph };
    keyX += keyItemWidth(item) + KEY.itemGap;
    return placed;
  });

  const trays = groups.map((group, index) => {
    const slotLeft = left + index * (slotWidth + TRAY.gap);
    const center = slotLeft + slotWidth / 2;
    const originX = roundCoordinate(center - (bounds.left + bounds.right) / 2);
    const project = isometricProjection({ x: originX, y: originY, ...VIEW });
    const geometry = trayGeometry(project, grid);
    const cells = geometry.cells.map((cell) => ({
      ...cell,
      state: cell.index < group.positiveCount ? "sprout" : cell.index < group.count ? "seed" : "empty",
    }));
    const marks = cells.filter(({ state }) => state !== "empty").sort((one, other) => one.soil[1] - other.soil[1] || one.soil[0] - other.soil[0]);
    return {
      ...geometry, cells, marks, center, leader: leaders.includes(group),
      tag: { x: roundCoordinate(center - tagWidth / 2), y: tagTop, width: tagWidth + reach, height: tagHeight + reach, ...tagText[index] },
    };
  });

  return {
    width, height: evenCeil(Math.max(tagTop + tagHeight + reach, originY + bounds.bottom) + 2),
    summary, key, ruleY, trays, tagWidth, tagHeight,
  };
}

function seedlingPath(stem, side) {
  const tipX = side * SPROUT.leafSpan, tipY = -stem - SPROUT.leafRise;
  return `M0 ${-stem} Q${roundCoordinate(side * SPROUT.leafSpan * 0.35)} ${-stem - SPROUT.leafLift - 1} ${tipX} ${tipY} Q${roundCoordinate(side * SPROUT.leafSpan * 0.5)} ${-stem + 1} 0 ${-stem}Z`;
}

function SeedlingMark({ paint }) {
  return <g>
    <ellipse cx={0} cy={0.4} rx={3.2} ry={1.3} fill={paint.crumb} />
    <path d={`M0 0 C0.9 ${-SPROUT.stem * 0.35} -0.9 ${-SPROUT.stem * 0.7} 0 ${-SPROUT.stem}`} fill="none" stroke={paint.stem} strokeWidth={SPROUT.stemWidth} strokeLinecap="round" />
    <path d={seedlingPath(SPROUT.stem, -1)} fill={paint.leaf} />
    <path d={seedlingPath(SPROUT.stem, 1)} fill={paint.leafLit} />
    <path d={`M0 ${-SPROUT.stem} Q${SPROUT.leafSpan * 0.45} ${-SPROUT.stem - SPROUT.leafLift * 0.55} ${SPROUT.leafSpan * 0.85} ${-SPROUT.stem - SPROUT.leafRise * 0.95}`} fill="none" stroke={paint.leaf} strokeWidth={0.6} strokeOpacity={0.6} />
  </g>;
}

function SeedMark({ paint }) {
  return <g>
    <ellipse cx={0} cy={0} rx={SPROUT.seedRx} ry={SPROUT.seedRy} fill={paint.seed} stroke={paint.seedEdge} strokeWidth={0.6} />
    <ellipse cx={-0.7} cy={-0.5} rx={0.9} ry={0.45} fill={paint.seedLit} />
  </g>;
}

// One cell's well under a projection at the origin: its floor (soil or bare) and the two far walls the viewer sees.
function CellWell({ floorColor, walls }) {
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const [[a0, b0], [a1], , [, b1]] = holeCorners(0, 0);
  const quad = (points) => points.map(([point, z]) => at(project, point, z).join(",")).join(" ");
  return <g>
    <polygon points={quad(holeCorners(0, 0).map((point) => [point, TRAY.soil]))} fill={floorColor} />
    <polygon points={quad([[[a0, b0], TRAY.soil], [[a1, b0], TRAY.soil], [[a1, b0], TRAY.top], [[a0, b0], TRAY.top]])} fill={walls.back} />
    <polygon points={quad([[[a0, b0], TRAY.soil], [[a0, b1], TRAY.soil], [[a0, b1], TRAY.top], [[a0, b0], TRAY.top]])} fill={walls.side} />
  </g>;
}

function KeyGlyph({ kind, x, y, paint, ids }) {
  const baseY = y + KEY.glyph - 6;
  const cx = x + KEY.glyph / 2;
  return <g>
    <rect x={x + 1} y={baseY - 3} width={KEY.glyph - 2} height={7} rx={3} fill={kind === "empty" ? paint.bare : paint.soil} />
    {kind !== "empty" && <use x={cx} y={baseY} href={`#${ids[kind]}`} />}
  </g>;
}

export function SeedlingTraysBody({ layout }) {
  const theme = useTheme();
  const { colors, options } = theme;
  const solid = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const { summary, key, ruleY, trays, width, tagWidth } = layout;
  const tray = mixHex(paletteColor("slate"), colors.surface, 0.62);
  const trayFaces = prismFaceFills(tray, theme);
  const leaf = mixHex(paletteColor("emerald"), paletteColor("amber"), 0.28);
  const soil = mixHex(mixHex(paletteColor("amber"), paletteColor("slate"), 0.35), colors.contrast, 0.58);
  const paint = {
    soil, bare: mixHex(tray, colors.contrast, 0.14), crumb: mixHex(soil, colors.contrast, 0.25),
    leaf: mixHex(leaf, colors.contrast, 0.12), leafLit: mixHex(leaf, colors.surface, 0.12), stem: mixHex(leaf, colors.contrast, 0.3),
    seed: mixHex(paletteColor("amber"), colors.surface, 0.6), seedEdge: mixHex(soil, colors.surface, 0.2), seedLit: mixHex(paletteColor("amber"), colors.surface, 0.85),
  };
  const walls = { back: mixHex(trayFaces.left, colors.contrast, 0.1), side: mixHex(trayFaces.right, colors.contrast, 0.16) };
  const ids = {
    sprout: scopedId("seedling-sprout", [paint.leaf, paint.leafLit, paint.stem, paint.crumb, SPROUT.stem, SPROUT.leafSpan]),
    seed: scopedId("seedling-seed", [paint.seed, paint.seedEdge, SPROUT.seedRx]),
    sown: scopedId("seedling-cell-sown", [paint.soil, walls.back, walls.side, VIEW.turnDegrees, TRAY.hole]),
    empty: scopedId("seedling-cell-empty", [paint.bare, walls.back, walls.side, VIEW.turnDegrees, TRAY.hole]),
  };
  const accentTag = styleGeometry({ ...options, cardFill: "tinted" });
  return <g>
    <defs>
      <g id={ids.sprout}><SeedlingMark paint={paint} /></g>
      <g id={ids.seed}><SeedMark paint={paint} /></g>
      <g id={ids.sown}><CellWell floorColor={paint.soil} walls={walls} /></g>
      <g id={ids.empty}><CellWell floorColor={paint.bare} walls={walls} /></g>
    </defs>
    <TitleBlock x={8} y={0} titleBlock={summary} />
    {key.map((item, index) => <g key={index}>
      <KeyGlyph kind={item.kind} x={item.x} y={item.y} paint={paint} ids={ids} />
      <TextLines x={item.x + KEY.glyph + KEY.gap} y={item.y + KEY.glyph - item.text.height - 1} textLines={item.text} textColor={colors.body} />
    </g>)}
    <Connector x1={8} x2={width - 8} y1={ruleY} y2={ruleY} lineWidth={1} />
    {trays.map((trayLayout, index) => {
      const { shadows, cells, faces, marks, frontTop, tag, leader } = trayLayout;
      const strapTop = frontTop[1] - 2;
      return <g key={index}>
        <SolidShadow kind="cast" points={shadows.cast} />
        <SolidShadow kind="contact" points={shadows.contact} />
        {cells.map(({ offset: [x, y], state }, cellIndex) => <use key={cellIndex} x={x} y={y} href={`#${state === "empty" ? ids.empty : ids.sown}`} />)}
        <StyleSolid treatment={solid} faces={faces} color={tray} />
        {marks.map(({ soil: [x, y], state }, markIndex) => <use key={markIndex} x={x} y={y} href={`#${ids[state]}`} />)}
        <rect x={roundCoordinate(frontTop[0] - TAG.strap / 2)} y={strapTop} width={TAG.strap} height={roundCoordinate(tag.y - strapTop + 6)} rx={1.5} fill={mixHex(colors.muted, colors.surface, 0.45)} />
        <StyleCard x={tag.x} y={tag.y} width={tag.width} height={tag.height} color={leader ? colors.accent : undefined} treatment={leader ? accentTag : undefined}>
          <circle cx={roundCoordinate(frontTop[0])} cy={tag.y + 4} r={1.6} fill={colors.muted} />
          <TextLines x={tag.x + tagWidth / 2} y={tag.y + TAG.padY} anchor="middle" textLines={tag.name} textColor={colors.strong} />
          <TextLines x={tag.x + (tagWidth - tag.valueWidth) / 2} y={tag.y + TAG.padY + tag.name.height + TAG.rowGap} textLines={tag.rate} textColor={colors.strong} />
          <TextLines x={tag.x + (tagWidth - tag.valueWidth) / 2 + tag.rate.width + TAG.valueGap} y={tag.y + TAG.padY + tag.name.height + TAG.rowGap + 2} textLines={tag.counts} textColor={colors.muted} />
        </StyleCard>
      </g>;
    })}
  </g>;
}
