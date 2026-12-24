import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, boxFaces, contactShadow, countShareText, evenCeil,
  isometricPaintOrder, measureLines, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A front-on oblique view: the date axis runs straight across, height straight up, and depth recedes up and right by
// these shares of a cell per unit of depth, so every front face stays square on and a shallow top and right side show.
const VIEW = Object.freeze({ depthX: 0.42, depthY: 0.28 });
// One cell is the page width of a period and the edge of a cube: at least min px, and wider than the widest date or
// cumulative share by textGap.
const CELL = Object.freeze({ min: 44, textGap: 14 });
// Each cube is inset this much of its cell on every side, so the units of a column stay countable.
const CUBE = Object.freeze({ inset: 0.035 });
// The date plinth reaches side cells past the first and last period, front and back cells beyond the cubes, and is as
// tall as one line of dates with padY px above and below.
const PLINTH = Object.freeze({ side: 0.18, front: 0.16, back: 0.1, padY: 7, floorShadow: 0.08 });
// A confidence gate is a thin pane thickness cells wide standing on the plinth across the axis at a period's end, from
// back cells behind the cubes to front cells before them; its pane is tinted at paneOpacity under a rim at rimOpacity.
const GATE = Object.freeze({ thickness: 0.04, front: 0.1, back: 0.05, paneOpacity: 0.16, rimOpacity: 0.6 });
// A gate's flag hangs left from the top of its post, padX/padY around its share and date, which sit gap apart; it
// clears every column, pane and flag below it by clear px.
const FLAG = Object.freeze({ padX: 8, padY: 4, gap: 6, clear: 8 });
// Each column's contact shadow on the plinth spreads this many cells around its footprint.
const SHADOW = Object.freeze({ contact: 0.04 });
// The cumulative row sits gap below the plinth; row headers end headerGap left of the plinth and wrap at headerWidth.
const ROW = Object.freeze({ gap: 8, headerGap: 12, headerWidth: 112 });
// The committed-date callout sits gap below the rows, padX/padY around its parts, which sit textGap apart.
const TARGET = Object.freeze({ gap: 12, padX: 10, padY: 5, textGap: 6, lineWidth: 1.5 });
// The key sits gap below everything else; its cubes are drawn at scale, cubeGap before their text, entries itemGap apart.
const KEY = Object.freeze({ gap: 16, scale: 0.5, cubeGap: 8, itemGap: 22 });
// The confidence levels a gate marks, in percent of all runs.
const CONFIDENCE = Object.freeze([50, 85, 95]);

const CUBE_EDGE = 1 - CUBE.inset * 2;

const obliqueProjection = (cell) => ([u, v, z]) => [roundCoordinate(u * cell + (1 - v) * VIEW.depthX * cell), roundCoordinate((v - 1) * VIEW.depthY * cell - z * cell)];
const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();
const spanOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)), top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});
const overlaps = (a, b) => a.left < b.right && b.left < a.right;
const line = (text, style, measureText) => measureLines([text], { style, measureText });

// The confidence levels grouped by the first period whose cumulative runs reach them, earliest first.
function confidenceGates(cumulative, total) {
  const gates = [];
  CONFIDENCE.forEach((level) => {
    const period = cumulative.findIndex((runs) => runs * 100 >= level * total);
    const last = gates.at(-1);
    if (last?.period === period) last.levels.push(level);
    else gates.push({ period, levels: [level] });
  });
  return gates;
}

// A flag's measured parts side by side: its share in bold and its date.
function measureRowParts(parts, pad) {
  const height = Math.max(...parts.map((part) => part.text.height)) + pad.y * 2;
  let x = pad.x;
  const placed = parts.map((part, index) => {
    const at = { ...part, dx: x, dy: roundCoordinate((height - part.text.height) / 2) };
    x += part.text.width + (index < parts.length - 1 ? pad.gap : 0);
    return at;
  });
  return { parts: placed, width: Math.ceil(x + pad.x), height };
}

export function layoutMonteCarloCubeGates(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { unit, markValue, label, periods, targetDate } = parameters;
  const total = periods.reduce((sum, period) => sum + period.count, 0);
  let running = 0;
  const cumulative = periods.map((period) => (running += period.count));
  const format = amountFormatter([...periods.map((period) => period.count), markValue], undefined, localize.language);
  const targetIndex = targetDate === undefined ? -1 : periods.findIndex((period) => period.date === targetDate);

  const dates = periods.map((period) => line(period.date, TYPE_SCALE.small, measureText));
  const shares = cumulative.map((runs) => line(countShareText(runs, total, localize.language), TYPE_SCALE.small, measureText));
  const cell = Math.max(CELL.min, evenCeil(Math.max(...dates.map((text) => text.width), ...shares.map((text) => text.width)) + CELL.textGap));
  const project = obliqueProjection(cell);
  const plinthHeight = (TYPE_SCALE.small.lineSpacing + PLINTH.padY * 2) / cell;
  const front = 1 + PLINTH.front, count = periods.length;

  const plinthAt = [-PLINTH.side, -PLINTH.back, -plinthHeight], plinthSize = [count + PLINTH.side * 2, front + PLINTH.back, plinthHeight];
  const plinthFootprint = [[plinthAt[0], plinthAt[1]], [plinthAt[0] + plinthSize[0], plinthAt[1]], [plinthAt[0] + plinthSize[0], front], [plinthAt[0], front]];
  const plinth = { faces: boxFaces(project, plinthAt, plinthSize), shadow: contactShadow(project, plinthFootprint, -plinthHeight, PLINTH.floorShadow) };

  const columns = periods.map((period, index) => {
    const cubes = period.count / markValue;
    const footprint = [[index + CUBE.inset, CUBE.inset], [index + 1 - CUBE.inset, CUBE.inset], [index + 1 - CUBE.inset, 1 - CUBE.inset], [index + CUBE.inset, 1 - CUBE.inset]];
    return {
      cubes, late: targetIndex >= 0 && index > targetIndex,
      shadow: cubes ? contactShadow(project, footprint, 0, SHADOW.contact) : null,
      span: { left: project([index, 1, 0])[0], right: project([index + 1, 0, 0])[0], top: project([index, 0, cubes])[1] },
    };
  });

  const obstacles = columns.map((column) => column.span);
  const postHalf = (GATE.thickness * cell) / 2;
  const gates = confidenceGates(cumulative, total).map(({ period, levels }) => {
    const boundary = period + 1;
    const [postX, baseY] = project([boundary, front - PLINTH.front + GATE.front, 0]);
    const flag = measureRowParts([
      { text: line(levels.map((level) => localize.decimal(`${level}%`)).join(", "), style.title, measureText), role: "share" },
      { text: line(periods[period].date, TYPE_SCALE.body, measureText), role: "date" },
    ], { x: FLAG.padX, y: FLAG.padY, gap: FLAG.gap });
    const flagSpan = { left: postX - postHalf - flag.width, right: postX - postHalf };
    const bottom = Math.min(baseY, ...obstacles.filter((obstacle) => overlaps(flagSpan, obstacle)).map((obstacle) => obstacle.top)) - FLAG.clear;
    const flagTop = roundCoordinate(bottom - flag.height);
    const height = (baseY - flagTop) / cell;
    const box = { at: [boundary - GATE.thickness / 2, -GATE.back, 0], size: [GATE.thickness, 1 + GATE.front + GATE.back, height] };
    const faces = boxFaces(project, box.at, box.size);
    obstacles.push({ ...flagSpan, top: flagTop }, { ...spanOf(faces.right), left: postX - postHalf });
    return { kind: "gate", ...box, faces, flag: { ...flag, x: roundCoordinate(flagSpan.left), y: flagTop } };
  });

  const cubeBoxes = columns.flatMap((column, index) => Array.from({ length: column.cubes }, (_, level) => ({
    kind: "cube", late: column.late, at: [index + CUBE.inset, CUBE.inset, level + CUBE.inset], size: [CUBE_EDGE, CUBE_EDGE, CUBE_EDGE],
  })));
  const origin = project([0, 0, 0]);
  const solids = isometricPaintOrder([...cubeBoxes, ...gates]).map((solid) => {
    if (solid.kind === "gate") return solid;
    const [x, y] = project(solid.at);
    return { ...solid, dx: roundCoordinate(x - origin[0]), dy: roundCoordinate(y - origin[1]) };
  });
  const prototype = boxFaces(project, [0, 0, 0], [CUBE_EDGE, CUBE_EDGE, CUBE_EDGE]);

  const [faceLeft, plinthTop] = project([plinthAt[0], front, 0]);
  const faceRight = project([plinthAt[0] + plinthSize[0], front, 0])[0];
  const plinthBottom = project([0, front, -plinthHeight])[1];
  const faceMiddle = (plinthTop + plinthBottom) / 2;
  const centers = periods.map((_, index) => project([index + 0.5, front, 0])[0]);
  const dateRow = dates.map((text, index) => ({ text, x: centers[index], y: roundCoordinate(faceMiddle - text.height / 2) }));
  const shareTop = plinthBottom + ROW.gap;
  const shareRow = shares.map((text, index) => ({ text, x: centers[index], y: roundCoordinate(shareTop) }));
  const rowsBottom = shareTop + Math.max(...shares.map((text) => text.height));

  const headerRight = faceLeft - ROW.headerGap;
  const wrapHeader = (text) => wrapLines(text, { style: TYPE_SCALE.small, maxWidth: ROW.headerWidth, measureText });
  const axisHeader = wrapHeader(label), shareHeader = wrapHeader(localize("Cumulative"));
  const headers = [
    { text: axisHeader, x: headerRight, y: roundCoordinate(faceMiddle - axisHeader.height / 2) },
    { text: shareHeader, x: headerRight, y: roundCoordinate(shareTop + (shares[0].height - shareHeader.height) / 2) },
  ];

  let target = null, contentBottom = rowsBottom;
  if (targetIndex >= 0) {
    const [x, y] = project([targetIndex + 1, front, 0]);
    const callout = measureRowParts([
      { text: line(parameters.targetLabel, style.title, measureText), role: "label" },
      { text: line(targetDate, TYPE_SCALE.body, measureText), role: "date" },
      { text: line(countShareText(cumulative[targetIndex], total, localize.language), style.title, measureText), role: "share" },
    ], { x: TARGET.padX, y: TARGET.padY, gap: TARGET.textGap });
    const top = rowsBottom + TARGET.gap;
    const left = Math.min(Math.max(x - callout.width / 2, faceLeft), faceRight - callout.width);
    target = { ...callout, x: roundCoordinate(left), y: roundCoordinate(top), lineX: x, lineTop: y };
    contentBottom = top + callout.height;
  }

  const swatchSpan = spanOf(facePoints(prototype));
  const swatchWidth = (swatchSpan.right - swatchSpan.left) * KEY.scale, swatchHeight = (swatchSpan.bottom - swatchSpan.top) * KEY.scale;
  const keyTexts = [{ late: false, text: `= ${format(markValue)} ${unit}` }, ...(targetIndex >= 0 ? [{ late: true, text: localize("Finish after {0}", [targetDate]) }] : [])];
  const keyTop = contentBottom + KEY.gap, keyRow = Math.max(swatchHeight, TYPE_SCALE.small.lineSpacing);
  let keyX = faceLeft;
  const keyEntries = keyTexts.map(({ late, text }) => {
    const lines = line(text, TYPE_SCALE.small, measureText);
    const entry = {
      late, lines,
      swatchX: roundCoordinate(keyX - swatchSpan.left * KEY.scale), swatchY: roundCoordinate(keyTop + (keyRow - swatchHeight) / 2 - swatchSpan.top * KEY.scale),
      x: roundCoordinate(keyX + swatchWidth + KEY.cubeGap), y: roundCoordinate(keyTop + (keyRow - lines.height) / 2),
    };
    keyX += swatchWidth + KEY.cubeGap + lines.width + KEY.itemGap;
    return entry;
  });

  const painted = [
    ...facePoints(plinth.faces), ...plinth.shadow, ...gates.flatMap((gate) => [...facePoints(gate.faces), [gate.flag.x, gate.flag.y]]),
    ...columns.map((column) => [column.span.right, column.span.top]),
  ];
  const span = spanOf(painted);
  const left = Math.min(span.left, headerRight - Math.max(axisHeader.width, shareHeader.width), target ? target.x : Infinity);
  const top = span.top, right = Math.max(span.right, target ? target.x + target.width : -Infinity, keyX - KEY.itemGap);
  const bottom = Math.max(span.bottom, keyTop + keyRow);
  const shift = [Math.ceil(padding - left), Math.ceil(padding - top)];
  return {
    width: evenCeil(right + shift[0] + padding), height: evenCeil(bottom + shift[1] + padding), shift,
    plinth, columns, solids, prototype, dateRow, shareRow, headers, target, keyEntries, gates,
  };
}

function RowParts({ row, colors: { share, label, date } }) {
  const color = { share, label, date };
  return row.parts.map((part, index) => <TextLines key={index} textLines={part.text} x={row.x + part.dx} y={row.y + part.dy} textColor={color[part.role]} />);
}

export function MonteCarloCubeGatesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent, shade = accentShade(accent, theme), tint = accentTint(accent, theme);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { prototype } = layout;
  const cubeColor = (late) => (late ? colors.line : accent);
  const cubeId = (late) => scopedId("forecast-cube", [cubeColor(late), ...prototype.top.flat()]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {[false, true].map((late) => <g key={String(late)} id={cubeId(late)}><StyleSolid faces={prototype} color={cubeColor(late)} treatment={paint} /></g>)}
    </defs>
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <SolidShadow points={layout.plinth.shadow} kind="contact" />
      <StyleSolid faces={layout.plinth.faces} color={colors.edge} treatment={paint} />
      {layout.dateRow.map((date, index) => <TextLines key={index} textLines={date.text} x={date.x} y={date.y} anchor="middle" textColor={colors.strong} />)}
      {layout.columns.map((column, index) => column.shadow && <SolidShadow key={index} points={column.shadow} kind="contact" />)}
      {layout.solids.map((solid, index) => (solid.kind === "cube"
        ? <use key={index} href={`#${cubeId(solid.late)}`} x={solid.dx} y={solid.dy} />
        : <g key={index}>
          <polygon points={solid.faces.right.map((point) => point.join(",")).join(" ")} fill={accent} fillOpacity={GATE.paneOpacity} stroke={accent} strokeOpacity={GATE.rimOpacity} strokeWidth={1} strokeLinejoin="round" />
          <polygon points={solid.faces.top.map((point) => point.join(",")).join(" ")} fill={accent} />
          <polygon points={solid.faces.left.map((point) => point.join(",")).join(" ")} fill={shade} />
        </g>))}
      {layout.gates.map((gate, index) => <g key={index}>
        <Surface x={gate.flag.x} y={gate.flag.y} width={gate.flag.width} height={gate.flag.height} fill={tint} />
        <RowParts row={gate.flag} colors={{ share: shade, date: colors.strong }} />
      </g>)}
      {layout.shareRow.map((share, index) => <TextLines key={index} textLines={share.text} x={share.x} y={share.y} anchor="middle" textColor={colors.muted} />)}
      {layout.headers.map((header, index) => <TextLines key={index} textLines={header.text} x={header.x} y={header.y} anchor="end" textColor={colors.muted} />)}
      {layout.target && <g>
        <Connector x1={layout.target.lineX} y1={layout.target.lineTop} x2={layout.target.lineX} y2={layout.target.y} color={shade} lineWidth={TARGET.lineWidth} />
        <Surface x={layout.target.x} y={layout.target.y} width={layout.target.width} height={layout.target.height} />
        <RowParts row={layout.target} colors={{ label: colors.strong, date: colors.body, share: shade }} />
      </g>}
      {layout.keyEntries.map((entry, index) => <g key={index}>
        <g transform={`translate(${entry.swatchX} ${entry.swatchY}) scale(${KEY.scale})`}><use href={`#${cubeId(entry.late)}`} /></g>
        <TextLines textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />
      </g>)}
    </g>
  </g>;
}
