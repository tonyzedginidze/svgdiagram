import React from "react";
import {
  Badge, BADGE_SIZES, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil, measureBadgeLabel,
  mixHex, prismFaceFills, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, textOn, uprightFaceTransform, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A front-on oblique view: length runs straight across, height straight up, and depth recedes up and right by these
// shares of itself, so front faces stay square on and the staircase climbs to the right.
const VIEW = Object.freeze({ depthX: 0.42, depthY: 0.34, ringSteps: 32 });
// A brick is length long (grid units), depth deep and height tall; each next brick rests on the last one's right half.
// Studs stand in rows across the depth, studsPerRow along the length.
const BRICK = Object.freeze({ length: 440, depth: 90, height: 62, studRows: 2, studsPerRow: 5, studRadius: 15, studHeight: 12, pastel: 0.06, shadowSpread: 8 });
// Face labels pad padX in from the brick's left edge; descriptions sit gap below the overhanging half.
const FACE = Object.freeze({ padX: 18, badge: "sm", textGap: 12 });
// A note starts inset past the right face of the brick below and fits under its brick's overhang, so it never reaches
// the next brick's note.
const NOTE = Object.freeze({ gap: 14, width: 160, inset: 12 });

const obliqueProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u + (BRICK.depth - v) * VIEW.depthX), roundCoordinate(y + (v - BRICK.depth) * VIEW.depthY - z)];

// A stud's visible parts at the origin: its top ring and the round side between the ring's leftmost and rightmost
// points, along the half nearer the viewer.
function studShape(project) {
  const ring = (z) => Array.from({ length: VIEW.ringSteps }, (_, step) => {
    const angle = 2 * Math.PI * step / VIEW.ringSteps;
    return project([BRICK.studRadius * Math.cos(angle), BRICK.depth + BRICK.studRadius * Math.sin(angle), z]);
  });
  const top = ring(BRICK.studHeight), base = ring(0);
  const leftIndex = top.reduce((best, point, index) => (point[0] < top[best][0] ? index : best), 0);
  const rightIndex = top.reduce((best, point, index) => (point[0] > top[best][0] ? index : best), 0);
  const arc = (points, from, to, step) => {
    const run = [];
    for (let index = from; ; index = (index + step + points.length) % points.length) {
      run.push(points[index]);
      if (index === to) return run;
    }
  };
  const forward = arc(base, leftIndex, rightIndex, 1), backward = arc(base, leftIndex, rightIndex, -1);
  const front = forward.reduce((sum, point) => sum + point[1], 0) / forward.length > backward.reduce((sum, point) => sum + point[1], 0) / backward.length ? 1 : -1;
  const lowerBase = arc(base, leftIndex, rightIndex, front), lowerTop = arc(top, leftIndex, rightIndex, front);
  const path = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;
  return { top: path(top), side: path([...lowerBase, ...lowerTop.reverse()]) };
}

export function layoutBrickStaircase({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = steps.length;
  const badgeSize = BADGE_SIZES[FACE.badge].badgeSize;
  const titleInsets = FACE.padX * 2 + badgeSize + FACE.textGap;
  const titles = steps.map((step) => wrapLines(step.title, { style: style.title, maxWidth: BRICK.length - titleInsets, wordCap: Infinity, measureText }));
  const notes = steps.map((step) => wrapLines(step.description, { style: TYPE_SCALE.body, maxWidth: NOTE.width, wordCap: Infinity, measureText }));
  const stride = Math.ceil(Math.max(BRICK.length / 2, ...notes.map((note) => note.width + NOTE.inset), ...titles.map((title) => (title.width + titleInsets) / 2)));
  const length = stride * 2;
  const height = evenCeil(Math.max(BRICK.height, ...titles.map((title) => title.height + FACE.padX)));

  const draft = obliqueProjection(0, 0);
  const bricks = steps.map((step, index) => ({ step, index, origin: [index * stride, 0, index * height] }));
  const extents = bricks.flatMap((brick) => [0, length].flatMap((u) => [0, BRICK.depth].flatMap((v) => [0, height + BRICK.studHeight].map((z) => [u, v, z]))).map(([u, v, z]) => draft([brick.origin[0] + u, v, brick.origin[2] + z])));
  const minX = Math.min(...extents.map(([x]) => x)), minY = Math.min(...extents.map(([, y]) => y));
  const project = obliqueProjection(padding - minX, padding - minY);

  const solids = bricks.map((brick) => {
    const [u0, , z0] = brick.origin, top = z0 + height, covered = brick.index < count - 1 ? u0 + stride : Infinity;
    const studs = [];
    for (let row = 0; row < BRICK.studRows; row++) {
      for (let column = 0; column < BRICK.studsPerRow; column++) {
        const u = u0 + length * (column + 0.5) / BRICK.studsPerRow, v = BRICK.depth * (row + 0.5) / BRICK.studRows;
        const [x, y] = project([u, v - BRICK.depth, top]), [baseX, baseY] = draft([0, 0, 0]);
        if (u < covered) studs.push({ order: v * length + u, at: [roundCoordinate(x - baseX), roundCoordinate(y - baseY)] });
      }
    }
    studs.sort((first, second) => first.order - second.order);
    const faceOrigin = [u0, BRICK.depth, z0 + height];
    const [noteX, noteY] = project([u0 + stride + BRICK.depth * VIEW.depthX + NOTE.inset, BRICK.depth, z0]);
    return {
      index: brick.index, faces: boxFaces(project, [u0, 0, z0], [length, BRICK.depth, height]), studs,
      faceTransform: uprightFaceTransform(project, faceOrigin, [1, 0]),
      title: titles[brick.index], number: measureBadgeLabel(String(brick.index + 1), { size: FACE.badge, measureText }),
      note: notes[brick.index], noteX: roundCoordinate(noteX), noteY: roundCoordinate(noteY + NOTE.gap),
    };
  });
  const stud = studShape(draft);
  const footprint = [[0, 0], [length, 0], [length, BRICK.depth], [0, BRICK.depth]];
  const shadow = contactShadow(project, footprint, 0, BRICK.shadowSpread);
  const right = Math.max(...extents.map(([x]) => x - minX + padding), ...solids.map((solid) => solid.noteX + solid.note.width));
  const bottom = Math.max(...extents.map(([, y]) => y - minY + padding), ...solids.map((solid) => solid.noteY + solid.note.height));
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + padding), solids, shadow, badgeSize, stud,
    faceHeight: height,
  };
}

export function BrickStaircaseBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.solids.length, { palette: options.palette || colors.palette, theme });
  const studId = (index) => scopedId("brick-stud", [fills[index], BRICK.studRadius, BRICK.studHeight, index]);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.solids.map((solid) => {
      const fill = mixHex(fills[solid.index], colors.surface, BRICK.pastel), ink = textOn(fill);
      const faceMiddle = layout.faceHeight / 2;
      return <g key={solid.index}>
        <StyleSolid faces={solid.faces} color={fill} treatment={paint} />
        <defs><g id={studId(solid.index)}><path d={layout.stud.side} fill={prismFaceFills(fill, theme).left} /><path d={layout.stud.top} fill={prismFaceFills(fill, theme).top} /></g></defs>
        {solid.studs.map((stud, index) => <use key={index} href={`#${studId(solid.index)}`} x={stud.at[0]} y={stud.at[1]} />)}
        <g transform={solid.faceTransform}>
          <Badge label={solid.number} size={FACE.badge} x={FACE.padX} y={roundCoordinate(faceMiddle - layout.badgeSize / 2)} radius="full" color={fills[solid.index]} variant="tint" />
          <TextLines textLines={solid.title} x={FACE.padX + layout.badgeSize + FACE.textGap} y={roundCoordinate(faceMiddle - solid.title.height / 2)} textColor={ink} />
        </g>
        <TextLines textLines={solid.note} x={solid.noteX} y={solid.noteY} textColor={colors.body} />
      </g>;
    })}
  </g>;
}
