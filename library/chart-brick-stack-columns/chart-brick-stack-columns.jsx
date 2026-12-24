import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil, measureLines, mixHex, roundCoordinate, scopedId, seriesColors,
  styleGeometry, styleText, textOn, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A front-on oblique view: length runs straight across, height straight up, and depth recedes up and right by these
// shares of itself, so every front face stays square on and a column's right side and top show their thickness.
// Studs are sampled on ringSteps points.
const VIEW = Object.freeze({ depthX: 0.4, depthY: 0.3, ringSteps: 32 });
// One toy brick, in grid units: length across, depth back, height up, with studs in rows across the depth and columns
// along the length, and the contact shadow's spread around a stack's footprint.
const BRICK = Object.freeze({ length: 120, depth: 60, height: 40, studColumns: 4, studRows: 2, studRadius: 9, studHeight: 8, shadowSpread: 6 });
// The clear space between neighboring stacks.
const COLUMN = Object.freeze({ gap: 40 });
// Labels stand gap above their stack's highest point, wrap to the stack's pitch less inset, and keep descriptionGap
// between label and description.
const LABEL = Object.freeze({ gap: 14, inset: 14, wordCap: 320, descriptionGap: 4 });
// The groove where one brick sits on the next: a line this wide, the brick color shaded this far toward the theme's ink.
const SEAM = Object.freeze({ width: 1, shade: 0.3 });
// The key's brick is drawn at scale, gap below the floor, with textGap before its text.
const KEY = Object.freeze({ scale: 0.5, gap: 22, textGap: 10 });

const obliqueProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u + (BRICK.depth - v) * VIEW.depthX), roundCoordinate(y + (v - BRICK.depth) * VIEW.depthY - z)];

// A stud standing on the origin: its top ring, and its round side as the outline of everything the cylinder covers
// (both rings and the wall between each pair of neighboring ring points), so the silhouette is exact in this view.
function studFaces(project) {
  const ring = (z) => Array.from({ length: VIEW.ringSteps }, (_, step) => {
    const angle = 2 * Math.PI * step / VIEW.ringSteps;
    return project([BRICK.studRadius * Math.cos(angle), BRICK.depth + BRICK.studRadius * Math.sin(angle), z]);
  });
  const base = ring(0), top = ring(BRICK.studHeight);
  const walls = base.map((point, index) => [point, base[(index + 1) % base.length], top[(index + 1) % top.length], top[index]]);
  const [[outline]] = unionParts([base, top, ...walls]);
  return { top, sides: [{ facing: "round", points: outline }] };
}

// One brick standing with its front bottom left corner on the origin: its faces, its studs back to front, the groove
// along its bottom edge, and its contact shadow.
function brickPrototype() {
  const project = obliqueProjection(0, 0);
  const studs = [];
  for (let row = 0; row < BRICK.studRows; row++) {
    for (let column = 0; column < BRICK.studColumns; column++) {
      studs.push(project([BRICK.length * (column + 0.5) / BRICK.studColumns, BRICK.depth * (row + 0.5) / BRICK.studRows, BRICK.height]));
    }
  }
  const footprint = [[0, 0], [BRICK.length, 0], [BRICK.length, BRICK.depth], [0, BRICK.depth]];
  const faces = boxFaces(project, [0, 0, 0], [BRICK.length, BRICK.depth, BRICK.height]);
  const stud = studFaces(project);
  const studTop = Math.min(...stud.top.map(([, y]) => y));
  return {
    faces, stud, studs,
    seam: [[0, BRICK.depth, 0], [BRICK.length, BRICK.depth, 0], [BRICK.length, 0, 0]].map(project),
    shadow: contactShadow(project, footprint, 0, BRICK.shadowSpread),
    top: Math.min(...faces.top.map(([, y]) => y), ...studs.map(([, y]) => y + studTop)),
    width: Math.max(...faces.right.map(([x]) => x)),
  };
}

export function layoutBrickColumns({ bars, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const brick = brickPrototype();
  const textWidth = brick.width + COLUMN.gap - LABEL.inset;
  const shadowLeft = -Math.min(...brick.shadow.map(([x]) => x)), shadowBelow = Math.max(...brick.shadow.map(([, y]) => y));

  const columns = bars.map((bar, index) => {
    const label = wrapLines(bar.label, { style: style.title, maxWidth: textWidth, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(bar.description, { style: TYPE_SCALE.small, maxWidth: textWidth, wordCap: LABEL.wordCap, measureText });
    const stackTop = brick.top - (bar.count - 1) * BRICK.height;
    const textTop = stackTop - LABEL.gap - description.height - LABEL.descriptionGap - label.height;
    return { index, count: bar.count, label, description, textTop, number: measureLines([String(bar.count)], { style: TYPE_SCALE.display, measureText }) };
  });
  const pitch = Math.max(brick.width + COLUMN.gap, ...columns.map(({ label, description }) => Math.max(label.width, description.width) + LABEL.inset));
  const left = padding + shadowLeft, floor = padding - Math.min(...columns.map((column) => column.textTop));
  const placed = columns.map((column) => {
    const x = left + column.index * pitch, labelY = roundCoordinate(floor + column.textTop);
    return { ...column, x, labelY, descriptionY: roundCoordinate(labelY + column.label.height + LABEL.descriptionGap), right: x + Math.max(brick.width, column.label.width, column.description.width) };
  });

  const keyText = measureLines([localize("One brick is {0}", [unit])], { style: TYPE_SCALE.small, measureText });
  const keyBrickHeight = -brick.top * KEY.scale, keyRow = Math.max(keyBrickHeight, keyText.height);
  const keyTop = floor + shadowBelow + KEY.gap;
  const key = {
    x: left, y: roundCoordinate(keyTop + (keyRow + keyBrickHeight) / 2), text: keyText,
    textX: roundCoordinate(left + brick.width * KEY.scale + KEY.textGap), textY: roundCoordinate(keyTop + (keyRow - keyText.height) / 2),
  };
  const right = Math.max(...placed.map((column) => column.right), key.textX + keyText.width);
  return { width: evenCeil(right + padding), height: evenCeil(keyTop + keyRow + padding), floor, brick, columns: placed, key };
}

// A stack of count bricks with its front bottom left corner on the origin, each brick and stud an instance of one
// prototype in color, grooves between the bricks, and studs on the top brick.
function BrickStack({ brick, count, color, treatment, idKey, children }) {
  const studId = scopedId("toy-brick-stud", [idKey, color, BRICK.studRadius, BRICK.studHeight]);
  const brickId = scopedId("toy-brick", [idKey, color, BRICK.length, BRICK.depth, BRICK.height]);
  const seamColor = mixHex(color, useTheme().colors.strong, SEAM.shade);
  const topY = -(count - 1) * BRICK.height;
  const seams = Array.from({ length: count - 1 }, (_, index) => `M${brick.seam.map(([x, y]) => `${x} ${roundCoordinate(y - (index + 1) * BRICK.height)}`).join("L")}`).join("");
  return <g>
    <SolidShadow kind="contact" points={brick.shadow} />
    <defs>
      <g id={brickId}><StyleSolid faces={brick.faces} color={color} treatment={treatment} /></g>
      <g id={studId}><StyleSolid faces={brick.stud} color={color} treatment={treatment} /></g>
    </defs>
    {Array.from({ length: count }, (_, index) => <use key={index} href={`#${brickId}`} y={-index * BRICK.height} />)}
    {seams && <path d={seams} fill="none" stroke={seamColor} strokeWidth={SEAM.width} strokeLinecap="round" strokeLinejoin="round" />}
    {brick.studs.map(([x, y], index) => <use key={index} href={`#${studId}`} x={x} y={roundCoordinate(topY + y)} />)}
    {children}
  </g>;
}

export function BrickColumnsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.columns.length, { palette: options.palette || colors.palette, theme });
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { brick, key } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.columns.map((column) => {
      const faceMiddle = -(column.count - 0.5) * BRICK.height;
      return <g key={column.index}>
        <TextLines textLines={column.label} x={column.x} y={column.labelY} textColor={colors.strong} />
        <TextLines textLines={column.description} x={column.x} y={column.descriptionY} textColor={colors.muted} />
        <g transform={`translate(${column.x} ${layout.floor})`}>
          <BrickStack brick={brick} count={column.count} color={fills[column.index]} treatment={treatment} idKey={column.index}>
            <TextLines textLines={column.number} x={BRICK.length / 2} y={roundCoordinate(faceMiddle - column.number.height / 2)} anchor="middle" textColor={textOn(fills[column.index])} />
          </BrickStack>
        </g>
      </g>;
    })}
    <g transform={`translate(${key.x} ${key.y}) scale(${KEY.scale})`}>
      <BrickStack brick={brick} count={1} color={colors.muted} treatment={treatment} idKey="key" />
    </g>
    <TextLines textLines={key.text} x={key.textX} y={key.textY} textColor={colors.body} />
  </g>;
}
