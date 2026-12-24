import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, evenCeil, extrusionFaces, mixHex, roundCoordinate, scopedId, styleGeometry,
  styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The oblique view: flow runs straight right along -v, and one unit of depth (u, toward the viewer) moves depthX right
// and depthY down, so the viewer stands above the near upstream corner and sees each screen's upstream face.
const VIEW = Object.freeze({ depthX: 0.5, depthY: 0.6 });
// A screen's frame: depth across the floor, height, bar width, thickness along the flow, and the mesh's cell size.
const SCREEN = Object.freeze({ depth: 120, height: 128, bar: 9, thickness: 8, mesh: 10 });
// One dot per mark: radius, dots per row across the depth, their pitch across it, the pitch between floor rows along
// the flow, and the pitch between layers stacked against a screen.
const DOT = Object.freeze({ radius: 6, columns: 5, pitch: 20, rowPitch: 17, stackPitch: 13.5 });
// The arrow: its gap past the last screen, run past its last dot row, head length, how far the head flares past the
// shaft, the shaft's margin around the dots and the slab's thickness.
const ARROW = Object.freeze({ lead: 14, tail: 12, head: 54, flare: 24, rim: 8, thickness: 10 });
// Labels: column width, gap under the floor, line gaps, least gap between neighbouring columns, the swatch dot's radius
// and its gap from its count, and the outcome text's gap past the arrow tip.
const LABEL = Object.freeze({ width: 150, gap: 20, lineGap: 3, rowGap: 2, spread: 18, swatch: 4.5, swatchGap: 7, tipGap: 16 });
// The floor contact band under each screen and the soft disc under each floor dot.
const SHADOW = Object.freeze({ spread: 3, dotWidth: 1.05, dotDepth: 0.42, dotOpacity: 0.1 });

const R = DOT.radius;
// Floor dots are clear of a screen's page footprint once they stand this far downstream of its back face.
const CLEARANCE = VIEW.depthX * (SCREEN.depth - (SCREEN.depth - (DOT.columns - 1) * DOT.pitch) / 2) + 2 * R;

const projection = (x, y) => ([u, v, z]) => [roundCoordinate(x - v + VIEW.depthX * u), roundCoordinate(y + VIEW.depthY * u - z)];
// Nearer the viewer is larger u, larger v and higher z along the view direction (1, depthX, depthY).
const nearness = ({ u, s, z }) => u - VIEW.depthX * s + VIEW.depthY * z;
const columnU = (slot, count) => SCREEN.depth / 2 + (slot - (count - 1) / 2) * DOT.pitch;

// count dots in rows across the floor from flow position start, the partial row first, each row centered.
function floorDots(count, start, z) {
  const rows = Math.ceil(count / DOT.columns);
  return Array.from({ length: rows }, (_, row) => {
    const inRow = row === 0 ? count - (rows - 1) * DOT.columns : DOT.columns;
    return Array.from({ length: inRow }, (_, slot) => ({ u: columnU(slot, inRow), s: start + R + row * DOT.rowPitch, z }));
  }).flat();
}

// count dots stacked against a screen's mesh from its bottom bar up, full layers first.
function heldDots(count, screenS) {
  const layers = Math.ceil(count / DOT.columns);
  return Array.from({ length: layers }, (_, layer) => {
    const inLayer = layer === layers - 1 ? count - layer * DOT.columns : DOT.columns;
    return Array.from({ length: inLayer }, (_, slot) => ({ u: columnU(slot, inLayer), s: screenS + SCREEN.thickness / 2 - R, z: SCREEN.bar + R + 0.5 + layer * DOT.stackPitch, held: true }));
  }).flat();
}

const rowsOf = (count) => Math.ceil(count / DOT.columns);

// The bars of one frame as boxes in [u, v, z], painted back to front around the mesh between them.
function frameBoxes(screenS) {
  const { depth, height, bar, thickness } = SCREEN, v = -(screenS + thickness);
  return {
    behind: [{ at: [0, v, 0], size: [depth, thickness, bar] }, { at: [0, v, bar], size: [bar, thickness, height - 2 * bar] }],
    front: [{ at: [depth - bar, v, bar], size: [bar, thickness, height - 2 * bar] }, { at: [0, v, height - bar], size: [depth, thickness, bar] }],
  };
}

function meshPath(project, screenS) {
  const { depth, height, bar, mesh, thickness } = SCREEN, v = -(screenS + thickness / 2);
  const segment = (a, b) => `M${project(a).join(" ")}L${project(b).join(" ")}`;
  const across = Array.from({ length: Math.floor((depth - 2 * bar) / mesh) }, (_, index) => bar + (index + 1) * mesh).filter((u) => u < depth - bar - 1);
  const up = Array.from({ length: Math.floor((height - 2 * bar) / mesh) }, (_, index) => bar + (index + 1) * mesh).filter((z) => z < height - bar - 1);
  return [...across.map((u) => segment([u, v, bar], [u, v, height - bar])), ...up.map((z) => segment([bar, v, z], [depth - bar, v, z]))].join("");
}

function arrowRing(shaftStart, shaftEnd) {
  const half = ((DOT.columns - 1) / 2) * DOT.pitch + R + ARROW.rim, middle = SCREEN.depth / 2, flare = half + ARROW.flare;
  return [
    [middle - half, -shaftStart], [middle + half, -shaftStart], [middle + half, -shaftEnd], [middle + flare, -shaftEnd],
    [middle, -(shaftEnd + ARROW.head)], [middle - flare, -shaftEnd], [middle - half, -shaftEnd],
  ];
}

function measureTexts({ unit, markValue, startCount, outcomeLabel, stages }, measureText, options, localize) {
  const style = styleText(options);
  const counts = [startCount, ...stages.map((stage) => stage.value)];
  const format = amountFormatter([...counts, markValue], undefined, localize.language);
  const wrap = (text, lineStyle) => wrapLines(text, { style: lineStyle, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const block = (lines) => {
    const height = lines.reduce((sum, line, index) => sum + line.height + (index ? LABEL.rowGap : 0), 0);
    return { lines, height, width: Math.ceil(Math.max(...lines.map((line) => line.width))) };
  };
  const swatchWidth = 2 * LABEL.swatch + LABEL.swatchGap;
  const screens = stages.map((stage, index) => {
    const title = wrap(stage.title, style.title);
    const passed = wrap(localize("{0} passed", [format(stage.value)]), TYPE_SCALE.small), held = wrap(localize("{0} held back", [format(counts[index] - stage.value)]), TYPE_SCALE.small);
    const counted = block([passed, held]);
    return { title, passed, held, countsWidth: counted.width + swatchWidth, height: title.height + LABEL.lineGap + counted.height, width: Math.ceil(Math.max(title.width, counted.width + swatchWidth)) };
  });
  const start = block([wrap(`${format(startCount)} ${unit}`, style.title), wrap(localize("Each dot = {0} of the {1}", [format(markValue), unit]), TYPE_SCALE.small)]);
  const outcome = block([wrap(`${format(counts.at(-1))} ${unit}`, style.title), wrap(outcomeLabel, TYPE_SCALE.small)]);
  return { counts: counts.map((count) => count / markValue), screens, start, outcome, swatchWidth };
}

// Flow positions: the starting pile, then each screen after the dots that reach it, pushed on when its label column
// would crowd its neighbour's; then the arrow carrying the last screen's survivors.
function placeFlow(texts) {
  const { counts, screens } = texts;
  const labelCenter = (screenS) => screenS + SCREEN.thickness / 2 + (VIEW.depthX * SCREEN.depth) / 2;
  const gaps = [], placed = [];
  let start = 0, previousCenter = null, previousWidth = 0;
  screens.forEach((text, index) => {
    const floor = floorDots(counts[index + 1], start, R);
    const lastRow = start + R + (rowsOf(counts[index + 1]) - 1) * DOT.rowPitch;
    if (index === 0) {
      previousCenter = (start + lastRow) / 2 + (VIEW.depthX * SCREEN.depth) / 2;
      previousWidth = texts.start.width;
    }
    let screenS = lastRow + DOT.rowPitch + R - SCREEN.thickness / 2;
    const least = previousCenter + (previousWidth + text.width) / 2 + LABEL.spread;
    if (labelCenter(screenS) < least) screenS += least - labelCenter(screenS);
    gaps.push({ dots: [...floor, ...heldDots(counts[index] - counts[index + 1], screenS)] });
    placed.push({ s: screenS });
    previousCenter = labelCenter(screenS);
    previousWidth = text.width;
    start = screenS + SCREEN.thickness + CLEARANCE;
  });
  const survivors = counts.at(-1), lastScreen = placed.at(-1).s;
  const arrowDots = floorDots(survivors, start, ARROW.thickness + R);
  const shaftEnd = start + R + (rowsOf(survivors) - 1) * DOT.rowPitch + R + ARROW.tail;
  return { gaps, screens: placed, arrow: { ring: arrowRing(lastScreen + SCREEN.thickness + ARROW.lead, shaftEnd), dots: arrowDots, tip: shaftEnd + ARROW.head } };
}

function drawFlow(flow, texts, project) {
  const dot = (entry) => {
    const [x, y] = project([entry.u, -entry.s, entry.z]), [, floorY] = project([entry.u, -entry.s, entry.z - R]);
    return { ...entry, x, y, floorY, near: nearness(entry) };
  };
  const paintOrder = (dots) => dots.map(dot).sort((a, b) => a.near - b.near);
  const screens = flow.screens.map(({ s }) => {
    const boxes = frameBoxes(s);
    const faces = (list) => list.map(({ at, size }) => boxFaces(project, at, size));
    return {
      s, behind: faces(boxes.behind), front: faces(boxes.front), mesh: meshPath(project, s),
      contact: contactShadow(project, [[0, -(s + SCREEN.thickness)], [SCREEN.depth, -(s + SCREEN.thickness)], [SCREEN.depth, -s], [0, -s]], 0, SHADOW.spread),
      labelX: project([SCREEN.depth / 2, -(s + SCREEN.thickness / 2), 0])[0],
    };
  });
  const arrowFaces = extrusionFaces(project, [flow.arrow.ring], 0, ARROW.thickness);
  const tip = project([SCREEN.depth / 2, -flow.arrow.tip, ARROW.thickness / 2]);
  const gaps = flow.gaps.map((gap) => paintOrder(gap.dots));
  const firstFloor = flow.gaps[0].dots.filter((entry) => !entry.held).map(dot);
  const pileX = (Math.min(...firstFloor.map((entry) => entry.x)) + Math.max(...firstFloor.map((entry) => entry.x))) / 2;
  return {
    screens, gaps, pileX,
    arrow: { faces: arrowFaces, contact: contactShadow(project, flow.arrow.ring, 0, SHADOW.spread), dots: paintOrder(flow.arrow.dots), tip },
    outcome: { x: tip[0] + LABEL.tipGap, y: tip[1] - texts.outcome.height / 2 },
  };
}

function drawnPoints(drawn) {
  const facePoints = (faces) => [faces.top, faces.left, faces.right, ...(faces.sides ?? []).map((side) => side.points)].filter(Boolean).flat();
  const dotPoints = (dots) => dots.flatMap(({ x, y, floorY }) => [[x - R, y - R], [x + R, Math.max(y + R, floorY + R * SHADOW.dotDepth)]]);
  return [
    ...drawn.screens.flatMap((screen) => [...screen.behind, ...screen.front].flatMap(facePoints)),
    ...drawn.gaps.flatMap(dotPoints), ...facePoints(drawn.arrow.faces), ...dotPoints(drawn.arrow.dots),
  ];
}

export function layoutMeshScreens(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const texts = measureTexts(parameters, measureText, options, localize);
  const flow = placeFlow(texts);
  const extent = (points) => ({
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  });
  const draft = drawFlow(flow, texts, projection(0, 0));
  const draftBounds = extent(drawnPoints(draft));
  const minX = Math.min(draftBounds.minX, draft.pileX - texts.start.width / 2, ...draft.screens.map((screen, index) => screen.labelX - texts.screens[index].width / 2));
  const minY = Math.min(draftBounds.minY, draft.outcome.y);
  const drawn = drawFlow(flow, texts, projection(padding - minX, padding - minY));
  const bounds = extent(drawnPoints(drawn));
  const labelTop = roundCoordinate(bounds.maxY + LABEL.gap);
  const labels = {
    top: labelTop,
    start: { x: roundCoordinate(drawn.pileX), text: texts.start },
    screens: drawn.screens.map((screen, index) => ({ x: roundCoordinate(screen.labelX), text: texts.screens[index] })),
    outcome: { x: roundCoordinate(drawn.outcome.x), y: roundCoordinate(drawn.outcome.y), text: texts.outcome },
  };
  const labelHeight = Math.max(texts.start.height, ...texts.screens.map((text) => text.height));
  const right = Math.max(bounds.maxX, labels.outcome.x + texts.outcome.width, labels.start.x + texts.start.width / 2, ...labels.screens.map((label) => label.x + label.text.width / 2));
  return {
    width: evenCeil(right + padding), height: evenCeil(Math.max(labelTop + labelHeight, labels.outcome.y + texts.outcome.height) + padding),
    ...drawn, labels, swatchWidth: texts.swatchWidth,
  };
}

// Light from the upper left: a lit crown falling off to a shaded rim, so each dot reads as a small sphere.
function DotGradient({ id, stops }) {
  return <radialGradient id={id} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

function Dot({ x, y, r, paint }) {
  return <circle cx={x} cy={y} r={roundCoordinate(r - 0.4)} fill={`url(#${paint.gradient})`} stroke={paint.outline} strokeWidth={0.8} />;
}

function Dots({ dots, paints, dark, ink }) {
  return <g>
    {!dark && dots.filter((entry) => !entry.held).map((entry, index) => (
      <ellipse key={`shadow-${index}`} cx={entry.x} cy={roundCoordinate(entry.floorY)} rx={roundCoordinate(R * SHADOW.dotWidth)} ry={roundCoordinate(R * SHADOW.dotDepth)} fill={ink} fillOpacity={SHADOW.dotOpacity} />
    ))}
    {dots.map((entry, index) => <Dot key={index} x={entry.x} y={entry.y} r={R} paint={entry.held ? paints.held : paints.passing} />)}
  </g>;
}

function Frame({ faces, color, treatment }) {
  return faces.map((face, index) => <StyleSolid key={index} faces={face} color={color} treatment={treatment} />);
}

function CountRow({ textLines, x, y, swatchWidth, paint }) {
  return <g>
    <Dot x={roundCoordinate(x + LABEL.swatch)} y={roundCoordinate(y + textLines.height / 2)} r={LABEL.swatch} paint={paint} />
    <TextLines textLines={textLines} x={roundCoordinate(x + swatchWidth)} y={y} textColor={paint.text} />
  </g>;
}

export function MeshScreensBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const accent = options.accent ?? colors.accent;
  const sphere = (tone) => [[0, mixHex(tone, colors.surface, 0.6)], [0.45, tone], [0.85, mixHex(tone, ink, 0.22)], [1, mixHex(tone, ink, 0.38)]];
  const paintOf = (tone, text) => {
    const stops = sphere(tone);
    return { stops, gradient: scopedId("mesh-screen-dot", stops.flat()), outline: mixHex(tone, ink, 0.45), text };
  };
  const paints = { passing: paintOf(accent, colors.strong), held: paintOf(colors.faint, colors.muted) };
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const frameColor = mixHex(colors.muted, colors.surface, 0.3);
  const meshColor = mixHex(colors.line, colors.muted, 0.35);
  const arrowColor = mixHex(accent, colors.surface, 0.62);
  const { labels } = layout;
  const screenCount = layout.screens.length;

  return <g>
    <defs>{[paints.passing, paints.held].map((paint) => <DotGradient key={paint.gradient} id={paint.gradient} stops={paint.stops} />)}</defs>
    <SolidShadow points={layout.arrow.contact} kind="contact" />
    <StyleSolid faces={layout.arrow.faces} color={arrowColor} treatment={treatment} />
    <Dots dots={layout.arrow.dots} paints={paints} dark={dark} ink={ink} />
    {[...layout.screens].reverse().map((screen, back) => {
      const index = screenCount - 1 - back;
      return <g key={index}>
        <SolidShadow points={screen.contact} kind="contact" />
        <Frame faces={screen.behind} color={frameColor} treatment={treatment} />
        <path d={screen.mesh} fill="none" stroke={meshColor} strokeWidth={0.8} strokeLinecap="round" />
        <Frame faces={screen.front} color={frameColor} treatment={treatment} />
        <Dots dots={layout.gaps[index]} paints={paints} dark={dark} ink={ink} />
      </g>;
    })}

    <g>
      <TextLines textLines={labels.start.text.lines[0]} x={labels.start.x} y={labels.top} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={labels.start.text.lines[1]} x={labels.start.x} y={labels.top + labels.start.text.lines[0].height + LABEL.rowGap} anchor="middle" textColor={colors.muted} />
    </g>
    {labels.screens.map((label, index) => {
      const { text } = label, left = roundCoordinate(label.x - text.countsWidth / 2), countsTop = labels.top + text.title.height + LABEL.lineGap;
      return <g key={index}>
        <TextLines textLines={text.title} x={label.x} y={labels.top} anchor="middle" textColor={colors.strong} />
        <CountRow textLines={text.passed} x={left} y={countsTop} swatchWidth={layout.swatchWidth} paint={paints.passing} />
        <CountRow textLines={text.held} x={left} y={countsTop + text.passed.height + LABEL.rowGap} swatchWidth={layout.swatchWidth} paint={paints.held} />
      </g>;
    })}
    <g>
      <TextLines textLines={labels.outcome.text.lines[0]} x={labels.outcome.x} y={labels.outcome.y} textColor={colors.strong} />
      <TextLines textLines={labels.outcome.text.lines[1]} x={labels.outcome.x} y={labels.outcome.y + labels.outcome.text.lines[0].height + LABEL.rowGap} textColor={colors.muted} />
    </g>
  </g>;
}
