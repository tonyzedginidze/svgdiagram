import React from "react";
import {
  englishLabels,
  TYPE_SCALE, TextLines, amountFormatter, accentTint, evenCeil, insidePolygon, mixHex, prismFaceFills, roundCoordinate, roundedPolygonPath, scopedId, seriesColors,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// One school fish facing right, centered on its cell: a folded diamond body over a notched tail, a dot for its eye, and
// how far it reaches either side of its center and above or below it.
const FISH = Object.freeze({
  bodyUpper: [[-4, 0], [5, -9], [15, 0]],
  bodyLower: [[-4, 0], [15, 0], [5, 9]],
  tailUpper: [[0, 0], [-15, -9], [-10, 0]],
  tailLower: [[0, 0], [-10, 0], [-15, 9]],
  eye: { x: 8, y: -2, radius: 1.5 },
  reach: 16, halfHeight: 9,
});
// The cells fish sit in: a staggered lattice, rows pitchY apart, alternate rows shifted half of pitchX.
const LATTICE = Object.freeze({ pitchX: 34, pitchY: 20 });
// The big fish's schematic outline facing right, in half-lengths from its center: open jaw, belly, forked tail, back
// and dorsal fin. Its eye sits on the cell nearest eye, drawn as a ring of radius over a pupil.
const OUTLINE = Object.freeze([
  [1, -0.06], [0.8, 0.04], [0.94, 0.16], [0.7, 0.38], [0.36, 0.5], [0.02, 0.48], [-0.3, 0.32], [-0.52, 0.17], [-1, 0.6],
  [-0.8, 0], [-1, -0.6], [-0.52, -0.17], [-0.3, -0.34], [-0.12, -0.46], [0.02, -0.68], [0.36, -0.48], [0.64, -0.36], [0.86, -0.2],
]);
const EYE = Object.freeze({ at: [0.6, -0.12], radius: 5, pupil: 2, ring: 2 });
// The outline grows from startScale half-length px by growth per step until it holds the school, at most maxSteps times;
// its wash is the outline grown by a fish's reach, with corners rounded by radius.
const FORMATION = Object.freeze({ startScale: 40, growth: 1.01, maxSteps: 400, radius: 6 });
// The rival facing left with its snout on the origin: a diamond body folded into four facets at crease, a notched tail,
// and an eye. Its size is schematic and fixed, never a quantity.
const RIVAL = Object.freeze({
  upperFront: [[0, 0], [65, -58], [48, 0]],
  upperBack: [[65, -58], [125, 0], [48, 0]],
  lowerFront: [[0, 0], [48, 0], [65, 58]],
  lowerBack: [[48, 0], [125, 0], [65, 58]],
  tailUpper: [[110, 0], [185, -52], [165, 0]],
  tailLower: [[110, 0], [165, 0], [185, 52]],
  eye: { x: 28, y: -14, radius: 5 },
  width: 185, halfHeight: 58,
});
// The rival swims gap right of the school's column; text starts gap below the lowest fish and wraps to a column at least
// school or rival wide, with titleGap under a name; the key sits keyGap below the school's text, its mark markGap
// before its text.
const TEXT = Object.freeze({ gap: 18, rivalGap: 44, school: 230, rival: 180, titleGap: 4, keyGap: 12, markGap: 8 });
// How deep the eye ink is: the body shade mixed this far toward the theme's contrast role.
const INK = Object.freeze({ eye: 0.6 });

const scaled = (points, scale) => points.map(([x, y]) => [x * scale, y * scale]);
const moved = (points, [dx, dy]) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
const pointList = (points) => points.map((point) => point.join(",")).join(" ");

// The lattice cells whose center lies inside the outline at scale.
function admittedCells(scale) {
  const outline = [scaled(OUTLINE, scale)];
  const reachX = Math.ceil(scale / LATTICE.pitchX) + 1, reachY = Math.ceil(scale / LATTICE.pitchY) + 1;
  const cells = [];
  for (let row = -reachY; row <= reachY; row++) {
    for (let column = -reachX; column <= reachX; column++) {
      const cell = [column * LATTICE.pitchX + (Math.abs(row) % 2 ? LATTICE.pitchX / 2 : 0), row * LATTICE.pitchY];
      if (insidePolygon(cell, outline)) cells.push(cell);
    }
  }
  return cells;
}

// The smallest outline whose lattice holds count fish beside the cell left empty for its eye. When the last step
// admits more cells than needed, the cells that entered last, farthest from the center first, stay empty, so exactly
// count fish are drawn.
function schoolFormation(count) {
  const entered = new Map();
  let scale = FORMATION.startScale;
  for (let step = 0; step < FORMATION.maxSteps; step++, scale *= FORMATION.growth) {
    const cells = admittedCells(scale);
    for (const cell of cells) if (!entered.has(cell.join())) entered.set(cell.join(), step);
    if (cells.length - 1 < count) continue;
    const eyeAt = scaled([EYE.at], scale)[0];
    const distance = ([x, y], [cx, cy]) => Math.hypot(x - cx, y - cy);
    const eye = cells.reduce((nearest, cell) => (distance(cell, eyeAt) < distance(nearest, eyeAt) ? cell : nearest));
    const fish = cells.filter((cell) => cell !== eye)
      .sort((a, b) => entered.get(a.join()) - entered.get(b.join()) || distance(a, [0, 0]) - distance(b, [0, 0]))
      .slice(0, count)
      .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const wash = scaled(OUTLINE, scale + FISH.reach);
    const reached = [...wash, ...fish.flatMap(([x, y]) => [[x - FISH.reach, y - FISH.halfHeight], [x + FISH.reach, y + FISH.halfHeight]])];
    const [minX, maxX] = [Math.min(...reached.map(([x]) => x)), Math.max(...reached.map(([x]) => x))];
    const [minY, maxY] = [Math.min(...reached.map(([, y]) => y)), Math.max(...reached.map(([, y]) => y))];
    return { wash, fish, eye, minX, maxX, minY, maxY };
  }
  throw new Error(`A school of ${count} fish does not fit the outline's growth limit`);
}

export function layoutFishSchool({ left, right }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const fishCount = left.count / left.markValue;
  const formation = schoolFormation(fishCount);
  const formationWidth = formation.maxX - formation.minX;
  const block = ({ name, description }, maxWidth) => {
    const title = wrapLines(name, { style: style.title, maxWidth, wordCap: Infinity, measureText });
    const text = description === undefined ? undefined : wrapLines(description, { style: TYPE_SCALE.small, maxWidth, wordCap: Infinity, measureText });
    return { title, description: text, height: title.height + (text ? TEXT.titleGap + text.height : 0), width: Math.max(title.width, text?.width ?? 0) };
  };
  const baseSchoolWidth = Math.ceil(Math.max(formationWidth, TEXT.school));
  const school = block(left, baseSchoolWidth);
  const format = amountFormatter([left.count, left.markValue], undefined, localize.language);
  const keyInset = FISH.reach * 2 + TEXT.markGap;
  const keyWidth = baseSchoolWidth - keyInset;
  const keyValue = wrapLines(localize("Each fish = {0} of {1} {2}", [format(left.markValue), format(left.count), left.unit]), { style: TYPE_SCALE.smallStrong, maxWidth: keyWidth, wordCap: Infinity, measureText });
  const keyNote = wrapLines(localize("{0} fish · schematic outline and rival size", [fishCount]), { style: TYPE_SCALE.small, maxWidth: keyWidth, measureText });
  const schoolColumn = Math.ceil(Math.max(baseSchoolWidth, school.width, keyInset + Math.max(keyValue.width, keyNote.width)));
  const axisY = roundCoordinate(padding + Math.max(-formation.minY, RIVAL.halfHeight));
  const offset = [roundCoordinate(padding + schoolColumn - formation.maxX), axisY];
  const textTop = roundCoordinate(axisY + Math.max(formation.maxY, RIVAL.halfHeight) + TEXT.gap);
  const rivalLeft = padding + schoolColumn + TEXT.rivalGap;
  const rivalColumn = Math.max(RIVAL.width, TEXT.rival);
  const rival = block(right, rivalColumn);

  const keyTop = textTop + school.height + TEXT.keyGap;
  const keyTextX = padding + FISH.reach * 2 + TEXT.markGap;
  const bottom = Math.max(keyTop + keyValue.height + keyNote.height, textTop + rival.height);
  return {
    width: evenCeil(rivalLeft + Math.max(rivalColumn, rival.width) + padding),
    height: evenCeil(bottom + padding),
    wash: moved(formation.wash, offset),
    fish: moved(formation.fish, offset),
    eye: moved([formation.eye], offset)[0],
    rival: { at: [rivalLeft, axisY] },
    school: { text: school, x: padding, y: textTop },
    rivalText: { text: rival, x: rivalLeft, y: textTop },
    key: {
      mark: [padding + FISH.reach, roundCoordinate(keyTop + keyValue.style.lineSpacing / 2)],
      value: keyValue, note: keyNote, x: keyTextX, y: keyTop, noteY: keyTop + keyValue.height,
    },
  };
}

// The faceted tones of a fish in one hue: lightest and lit for the upper folds, the base, a shade and the deepest fold,
// and the eye's ink.
function fishTones(base, theme) {
  const faces = prismFaceFills(base, theme);
  const deep = prismFaceFills(faces.right, theme).right;
  return { lightest: faces.top, lit: mixHex(faces.top, base, 0.5), base, shade: faces.right, deep, eye: mixHex(deep, theme.colors.contrast, INK.eye) };
}

function Facet({ points, fill }) {
  return <polygon points={pointList(points)} fill={fill} />;
}

function TextBlock({ block, x, y, theme }) {
  return <g>
    <TextLines textLines={block.title} x={x} y={y} textColor={theme.colors.strong} />
    {block.description && <TextLines textLines={block.description} x={x} y={y + block.title.height + TEXT.titleGap} textColor={theme.colors.muted} />}
  </g>;
}

export function FishSchoolBody({ layout, options }) {
  const theme = useTheme();
  const [schoolColor, rivalColor] = seriesColors(2, { palette: options.palette || theme.colors.palette, theme });
  const school = fishTones(schoolColor, theme), rival = fishTones(rivalColor, theme);
  const fishId = scopedId("school-fish", [schoolColor, theme.mode]);
  const rivalAt = (points) => moved(points, layout.rival.at);
  const [eyeX, eyeY] = layout.eye;
  return <g>
    <defs>
      <g id={fishId}>
        <Facet points={FISH.tailUpper} fill={school.shade} />
        <Facet points={FISH.tailLower} fill={school.deep} />
        <Facet points={FISH.bodyUpper} fill={school.lightest} />
        <Facet points={FISH.bodyLower} fill={school.base} />
        <circle cx={FISH.eye.x} cy={FISH.eye.y} r={FISH.eye.radius} fill={school.eye} />
      </g>
    </defs>
    <path d={roundedPolygonPath(layout.wash, FORMATION.radius)} fill={accentTint(schoolColor, theme)} />
    {layout.fish.map(([x, y]) => <use key={`${x},${y}`} href={`#${fishId}`} x={x} y={y} />)}
    <circle cx={eyeX} cy={eyeY} r={EYE.radius} fill={theme.colors.surface} stroke={school.shade} strokeWidth={EYE.ring} />
    <circle cx={eyeX} cy={eyeY} r={EYE.pupil} fill={school.eye} />
    <g>
      <Facet points={rivalAt(RIVAL.tailUpper)} fill={rival.shade} />
      <Facet points={rivalAt(RIVAL.tailLower)} fill={rival.deep} />
      <Facet points={rivalAt(RIVAL.upperFront)} fill={rival.lightest} />
      <Facet points={rivalAt(RIVAL.upperBack)} fill={rival.lit} />
      <Facet points={rivalAt(RIVAL.lowerFront)} fill={rival.base} />
      <Facet points={rivalAt(RIVAL.lowerBack)} fill={rival.shade} />
      <circle cx={layout.rival.at[0] + RIVAL.eye.x} cy={layout.rival.at[1] + RIVAL.eye.y} r={RIVAL.eye.radius} fill={rival.eye} />
    </g>
    <TextBlock block={layout.school.text} x={layout.school.x} y={layout.school.y} theme={theme} />
    <TextBlock block={layout.rivalText.text} x={layout.rivalText.x} y={layout.rivalText.y} theme={theme} />
    <use href={`#${fishId}`} x={layout.key.mark[0]} y={layout.key.mark[1]} />
    <TextLines textLines={layout.key.value} x={layout.key.x} y={layout.key.y} textColor={theme.colors.strong} />
    <TextLines textLines={layout.key.note} x={layout.key.x} y={layout.key.noteY} textColor={theme.colors.muted} />
  </g>;
}
