import React from "react";
import {
  englishLabels,
  Connector, Pill, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, arcPath, boxFaces, contactShadow, evenCeil, measureLines, measurePill,
  mixHex, prismFaceFills, roundCoordinate, scopedId, sectorPath, seriesColors, styleGeometry, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A front-on oblique view: length runs straight across, height straight up, and depth recedes up and right by these
// shares of itself, so the plank's front face stays square on and its right end and top show.
const VIEW = Object.freeze({ depthX: 0.42, depthY: 0.34 });
// The plank reaches half grid units either side of the pivot on its underside and tilts at most maxTilt degrees, when one
// side holds nothing; otherwise by maxTilt times the difference as a share of the heavier side. A hub marks the pivot.
const PLANK = Object.freeze({ half: 300, thickness: 16, depth: 60, maxTilt: 14, hub: 5, hubCore: 2, shadowSpread: 3 });
// The fulcrum is a wedge inset from the plank's front and back, as tall as a fully tilted plank's end drops, so that end
// rests on the ground. Its left slope stays hidden while (baseHalf - topHalf) / height < depthX / depthY.
const FULCRUM = Object.freeze({ baseHalf: 56, topHalf: 8, inset: 10, shadowSpread: 6 });
// Blocks are cubes in rows of perRow from each plank end inward, at most rows high; seams show as a hairline.
const BLOCK = Object.freeze({ size: 34, gap: 3, perRow: 4, rows: 3, endInset: 12, pastel: 0.06, seam: 1 });
// The angle mark: a dashed level line from the pivot toward the raised end and an arc up to the plank's underside.
const ANGLE = Object.freeze({ radius: 132, reach: 18, start: 24, labelGap: 6 });
const SIDE = Object.freeze({ width: 220, wordCap: 240, lineGap: 6, gap: 28 });
const NOTE = Object.freeze({ width: 232, wordCap: 250 });
const TEXT_GAP = 26;

export const SEESAW_LIMITS = Object.freeze({ value: BLOCK.perRow * BLOCK.rows });

const obliqueProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u + (PLANK.depth - v) * VIEW.depthX), roundCoordinate(y + (v - PLANK.depth) * VIEW.depthY - z)];

// Places plank-local points [along, depth, up] (origin at the pivot on the underside) into the tilted grid.
const plankFrame = (radians, pivotHeight) => ([along, v, up]) => [along * Math.cos(radians) - up * Math.sin(radians), v, pivotHeight + along * Math.sin(radians) + up * Math.cos(radians)];

const blockOrigins = (count, side) => Array.from({ length: count }, (_, index) => {
  const row = Math.floor(index / BLOCK.perRow), column = index % BLOCK.perRow, offset = BLOCK.endInset + column * (BLOCK.size + BLOCK.gap);
  return { row, along: side < 0 ? -PLANK.half + offset : PLANK.half - offset - BLOCK.size };
}).sort((first, second) => first.row - second.row || first.along - second.along).map(({ row, along }) => [along, (PLANK.depth - BLOCK.size) / 2, PLANK.thickness + row * BLOCK.size]);

function seesawPicture(project, { radians, pivotHeight, counts }) {
  const frame = plankFrame(radians, pivotHeight), tilted = (point) => project(frame(point));
  const front = PLANK.depth - FULCRUM.inset, back = FULCRUM.inset;
  const fulcrum = {
    top: [[-FULCRUM.topHalf, back, pivotHeight], [FULCRUM.topHalf, back, pivotHeight], [FULCRUM.topHalf, front, pivotHeight], [-FULCRUM.topHalf, front, pivotHeight]].map(project),
    left: [[-FULCRUM.baseHalf, front, 0], [FULCRUM.baseHalf, front, 0], [FULCRUM.topHalf, front, pivotHeight], [-FULCRUM.topHalf, front, pivotHeight]].map(project),
    right: [[FULCRUM.baseHalf, back, 0], [FULCRUM.baseHalf, front, 0], [FULCRUM.topHalf, front, pivotHeight], [FULCRUM.topHalf, back, pivotHeight]].map(project),
  };
  const plank = boxFaces(tilted, [-PLANK.half, 0, 0], [PLANK.half * 2, PLANK.depth, PLANK.thickness]);
  const prototypeOrigin = [0, (PLANK.depth - BLOCK.size) / 2, 0], blockSize = [BLOCK.size, BLOCK.size, BLOCK.size];
  const prototype = boxFaces(tilted, prototypeOrigin, blockSize), [baseX, baseY] = tilted(prototypeOrigin);
  const blocks = counts.map((count, index) => blockOrigins(count, index ? 1 : -1).map((origin) => {
    const [x, y] = tilted(origin);
    return { at: [roundCoordinate(x - baseX), roundCoordinate(y - baseY)], faces: boxFaces(tilted, origin, blockSize) };
  }));
  const reach = PLANK.half * Math.cos(radians) + PLANK.thickness * Math.abs(Math.sin(radians));
  const shadows = {
    plank: contactShadow(project, [[-reach, 0], [reach, 0], [reach, PLANK.depth], [-reach, PLANK.depth]], 0, PLANK.shadowSpread),
    fulcrum: contactShadow(project, [[-FULCRUM.baseHalf, back], [FULCRUM.baseHalf, back], [FULCRUM.baseHalf, front], [-FULCRUM.baseHalf, front]], 0, FULCRUM.shadowSpread),
  };
  const [pivotX, pivotY] = project([0, PLANK.depth, pivotHeight]);
  const raised = radians > 0 ? 1 : -1;
  const sweep = raised > 0 ? { start: 90 - radians * 180 / Math.PI, end: 90 } : { start: 270, end: 270 - radians * 180 / Math.PI };
  const angle = radians === 0 ? null : {
    level: { x1: roundCoordinate(pivotX + raised * ANGLE.start), x2: roundCoordinate(pivotX + raised * (ANGLE.radius + ANGLE.reach)), y: pivotY },
    arc: arcPath({ cx: pivotX, cy: pivotY, radius: ANGLE.radius, ...sweep }),
    wedge: sectorPath({ cx: pivotX, cy: pivotY, inner: ANGLE.start, outer: ANGLE.radius, ...sweep }),
    labelX: roundCoordinate(pivotX + raised * ANGLE.radius),
    arcTop: pivotY - ANGLE.radius * Math.abs(Math.sin(radians)),
  };
  return { fulcrum, plank, prototype, blocks, shadows, angle, hub: tilted([0, PLANK.depth, PLANK.thickness / 2]) };
}

const picturePoints = (picture) => [
  ...Object.values(picture.fulcrum).flat(), ...Object.values(picture.plank).flat(), ...picture.blocks.flat().flatMap((block) => Object.values(block.faces).flat()),
  ...picture.shadows.plank, ...picture.shadows.fulcrum,
  ...(picture.angle ? [[picture.angle.level.x1, picture.angle.level.y], [picture.angle.level.x2, picture.angle.level.y], [picture.angle.labelX, picture.angle.arcTop]] : []),
];

export function layoutSeesaw({ sides, unit }, measureText, styleOptions, localize = englishLabels) {
  const { padding } = styleGeometry(styleOptions);
  const counts = sides.map((side) => side.value), heavier = Math.max(...counts), difference = counts[0] - counts[1];
  const tilt = PLANK.maxTilt * difference / heavier, radians = tilt * Math.PI / 180;
  const pivotHeight = PLANK.half * Math.sin(PLANK.maxTilt * Math.PI / 180);
  const format = amountFormatter(counts, { suffix: unit }, localize.language);
  const tiltText = localize.decimal(`${Number(Math.abs(tilt).toFixed(1))}°`), rounded = Math.abs(tilt) * 10 !== Math.round(Math.abs(tilt) * 10);
  const angleLabel = measureLines([tiltText], { style: TYPE_SCALE.smallStrong, measureText });
  const note = wrapLines(
    localize("One block per unit. Tilt = {0}° × difference ÷ heavier side = {1}° × {2} ÷ {3} = {4}{5}. Plank and block sizes are schematic.", [PLANK.maxTilt, PLANK.maxTilt, Math.abs(difference), heavier, tiltText, rounded ? localize(" (rounded)") : ""]),
    { style: TYPE_SCALE.small, maxWidth: NOTE.width, wordCap: NOTE.wordCap, measureText },
  );
  const blocks = sides.map((side) => ({
    pill: measurePill(side.name, { size: "md", measureText }),
    value: measureLines([format(side.value)], { style: TYPE_SCALE.display, measureText }),
    description: wrapLines(side.description, { style: TYPE_SCALE.small, maxWidth: SIDE.width, wordCap: SIDE.wordCap, measureText }),
  }));
  const textWidth = Math.ceil(Math.max(...blocks.map((block) => Math.max(block.pill.width, block.value.width, block.description.width))));

  const geometry = { radians, pivotHeight, counts };
  const draftPoints = picturePoints(seesawPicture(obliqueProjection(0, 0), geometry));
  const minX = Math.min(...draftPoints.map(([x]) => x)), maxX = Math.max(...draftPoints.map(([x]) => x));
  const minY = Math.min(...draftPoints.map(([, y]) => y)), maxY = Math.max(...draftPoints.map(([, y]) => y));
  const contentWidth = Math.max(maxX - minX, textWidth * 2 + SIDE.gap * 2 + note.width);
  const picture = seesawPicture(obliqueProjection(padding + (contentWidth - (maxX - minX)) / 2 - minX, padding - minY), geometry);
  const labelBottom = picture.angle ? picture.angle.level.y + ANGLE.labelGap + angleLabel.height : 0;
  const textTop = Math.max(padding + maxY - minY, labelBottom) + TEXT_GAP;

  const right = padding + contentWidth;
  const panels = blocks.map((block, index) => {
    const valueY = textTop + block.pill.height + SIDE.lineGap, descriptionY = valueY + block.value.height + SIDE.lineGap;
    return {
      block, anchor: index ? "end" : "start", textX: index ? right : padding, pillX: index ? right - block.pill.width : padding, pillY: textTop, valueY, descriptionY,
      bottom: descriptionY + block.description.height,
    };
  });
  return {
    width: evenCeil(right + padding), height: evenCeil(Math.max(textTop + note.height, ...panels.map((panel) => panel.bottom)) + padding),
    picture, panels, note, noteX: roundCoordinate(padding + contentWidth / 2), noteY: textTop, angleLabel,
  };
}

export function SeesawBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const { picture } = layout;
  const fills = seriesColors(2, { palette: options.palette || colors.palette, theme });
  const plankColor = mixHex(colors.strong, colors.surface, 0.12), fulcrumColor = mixHex(colors.muted, colors.surface, 0.2);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const blockId = (index) => scopedId("seesaw-block", [fills[index], BLOCK.size, ...picture.prototype.left.flat()]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="cast" points={picture.shadows.plank} />
    <SolidShadow kind="contact" points={picture.shadows.fulcrum} />
    <StyleSolid faces={picture.fulcrum} color={fulcrumColor} treatment={paint} />
    <StyleSolid faces={picture.plank} color={plankColor} treatment={paint} />
    <circle cx={picture.hub[0]} cy={picture.hub[1]} r={PLANK.hub} fill={colors.surface} />
    <circle cx={picture.hub[0]} cy={picture.hub[1]} r={PLANK.hubCore} fill={plankColor} />
    {picture.blocks.map((blocks, index) => {
      const fill = mixHex(fills[index], colors.surface, BLOCK.pastel);
      return <g key={index}>
        <defs>
          <g id={blockId(index)}>
            <StyleSolid faces={picture.prototype} color={fill} treatment={paint} />
            <polygon points={picture.prototype.left.map((point) => point.join(",")).join(" ")} fill="none" stroke={prismFaceFills(fill, theme).right} strokeWidth={BLOCK.seam} strokeLinejoin="round" />
          </g>
        </defs>
        {blocks.map((block, blockIndex) => <use key={blockIndex} href={`#${blockId(index)}`} x={block.at[0]} y={block.at[1]} />)}
      </g>;
    })}
    {picture.angle && <g>
      <Connector x1={picture.angle.level.x1} y1={picture.angle.level.y} x2={picture.angle.level.x2} y2={picture.angle.level.y} lineWidth={1.5} dash="dashed" />
      <path d={picture.angle.wedge} fill={colors.edge} />
      <path d={picture.angle.arc} fill="none" stroke={colors.muted} strokeWidth={1.5} strokeLinecap="round" />
      <TextLines textLines={layout.angleLabel} x={picture.angle.labelX} y={picture.angle.level.y + ANGLE.labelGap} anchor="middle" textColor={colors.body} />
    </g>}
    {layout.panels.map((panel, index) => <g key={index}>
      <Pill pill={panel.block.pill} x={panel.pillX} y={panel.pillY} color={fills[index]} variant="solid" />
      <TextLines textLines={panel.block.value} x={panel.textX} y={panel.valueY} anchor={panel.anchor} textColor={accentShade(fills[index], theme)} />
      <TextLines textLines={panel.block.description} x={panel.textX} y={panel.descriptionY} anchor={panel.anchor} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
  </g>;
}
