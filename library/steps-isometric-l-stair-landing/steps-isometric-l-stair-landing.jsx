import React from "react";
import {
  Connector, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, boxFaces, contactShadow, evenCeil, flatFaceTransform, isometricPaintOrder,
  isometricProjection, mixHex, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, textOn, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitZ: 1 });
// Every step is a solid block from the floor up to its tread: width across the stair, run deep along the climb, one rise
// taller than the step before. The corner landing is width deep both ways, so the second flight turns off its side.
const STAIR = Object.freeze({ width: 150, run: 58, rise: 34, pastel: 0.06, shadowSpread: 8 });
// Labels stand gap px beyond the stair's widest point, spread at least spread apart; a dot marks the tread corner each
// leader leaves from.
const LABEL = Object.freeze({ gap: 40, text: 200, titleGap: 2, spread: 14, dot: 2.5 });

// The block of each step in grid units: the first flight climbs toward -v, the landing turns it, the second climbs toward -u.
function stepBlocks(count, landing) {
  const { width, run, rise } = STAIR, landingBack = -(landing * run + width);
  return Array.from({ length: count }, (_, index) => {
    const height = (index + 1) * rise;
    if (index < landing) return { index, at: [0, -(index + 1) * run, 0], size: [width, run, height] };
    if (index === landing) return { index, at: [0, landingBack, 0], size: [width, width, height] };
    const climbed = index - landing;
    return { index, at: [-climbed * run, landingBack, 0], size: [run, width, height] };
  });
}

const corners = ({ at: [u, v, z], size: [du, dv, dz] }) => [0, du].flatMap((su) => [0, dv].flatMap((sv) => [0, dz].map((sz) => [u + su, v + sv, z + sz])));

function stairShadow(project, count, landing) {
  const { width, run } = STAIR, back = -(landing * run + width);
  const firstFlight = [[0, 0], [width, 0], [width, back], [0, back]];
  const secondFlight = [[-(count - 1 - landing) * run, back], [0, back], [0, back + width], [-(count - 1 - landing) * run, back + width]];
  const [[outline]] = unionParts([firstFlight, secondFlight].map((footprint) => contactShadow(project, footprint, 0, STAIR.shadowSpread)));
  return outline.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);
}

export function layoutLStair({ steps, landing }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const texts = steps.map((step) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return { title, description, height: title.height + LABEL.titleGap + description.height, width: Math.ceil(Math.max(title.width, description.width)) };
  });
  const numbers = steps.map((step, index) => wrapLines(String(index + 1), { style: TYPE_SCALE.display, maxWidth: STAIR.run, measureText }));
  const blocks = stepBlocks(steps.length, landing);
  const sideOf = (index) => (index < landing ? -1 : 1);
  const sideWidth = (side) => Math.max(...texts.filter((text, index) => sideOf(index) === side).map((text) => text.width)) + LABEL.gap;

  const draft = isometricProjection({ x: 0, y: 0, ...VIEW });
  const extent = [...blocks.flatMap(corners).map(draft), ...stairShadow(draft, steps.length, landing)];
  const minX = Math.min(...extent.map(([x]) => x)), maxX = Math.max(...extent.map(([x]) => x));
  const minY = Math.min(...extent.map(([, y]) => y)), maxY = Math.max(...extent.map(([, y]) => y));
  const originX = padding + sideWidth(-1) - minX, originY = padding - minY;
  const project = isometricProjection({ x: originX, y: originY, ...VIEW });
  const stairLeft = originX + minX, stairRight = originX + maxX;

  const solids = isometricPaintOrder(blocks).map((block) => {
    const faces = boxFaces(project, block.at, block.size);
    const [u, v] = block.at, [du, dv, height] = block.size;
    return {
      index: block.index, faces, landing: block.index === landing, number: numbers[block.index],
      numberTransform: flatFaceTransform(project, [u + du / 2, v + dv / 2, height], [0, -1], [1, 0]),
    };
  });
  const anchors = Object.fromEntries(solids.map((solid) => {
    const side = sideOf(solid.index);
    return [solid.index, solid.faces.top.reduce((best, point) => (point[0] * side > best[0] * side ? point : best))];
  }));
  const labels = [-1, 1].flatMap((side) => {
    const members = steps.map((step, index) => index).filter((index) => sideOf(index) === side);
    const tops = spreadLabels(members.map((index) => ({ center: anchors[index][1], height: texts[index].height })), { top: padding, gap: LABEL.spread });
    return members.map((index, order) => {
      const text = texts[index], top = tops[order];
      const edge = side < 0 ? stairLeft - LABEL.gap : stairRight + LABEL.gap;
      return {
        index, text, anchor: side < 0 ? "end" : "start", textX: roundCoordinate(edge), titleY: roundCoordinate(top), bottom: top + text.height,
        leader: { from: anchors[index], to: [roundCoordinate(edge - side * LABEL.gap / 4), roundCoordinate(top + text.title.height / 2)] },
      };
    });
  });
  const bottom = Math.max(originY + maxY, ...labels.map((label) => label.bottom));
  return {
    width: evenCeil(stairRight + sideWidth(1) + padding), height: evenCeil(bottom + padding),
    solids, labels, shadow: stairShadow(project, steps.length, landing),
  };
}

export function LStairBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.solids.map((solid) => {
      const fill = mixHex(tones[solid.index], colors.surface, STAIR.pastel);
      return <g key={solid.index}>
        <StyleSolid faces={solid.faces} color={fill} treatment={paint} />
        <g transform={solid.numberTransform}>
          <TextLines textLines={solid.number} x={0} y={roundCoordinate(-solid.number.height / 2)} anchor="middle" textColor={textOn(fill)} />
        </g>
      </g>;
    })}
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
      <circle cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={colors.muted} />
    </g>)}
    {layout.labels.map((label) => {
      const tone = tones[label.index];
      return <g key={label.index}>
        <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tone, theme)} />
        <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
      </g>;
    })}
  </g>;
}
