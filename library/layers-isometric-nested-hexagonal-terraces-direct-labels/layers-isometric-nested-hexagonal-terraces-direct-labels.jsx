import React from "react";
import { TYPE_SCALE, styleText, TitleBlock, StyleSolid, prismFaces, diagonalFloorPoint, isometricProjection, wrapTitleBlock, styleGeometry, useTheme, rampColors, mixHex, evenCeil } from "svgdiagram-ai/kit";

const TERRACE = Object.freeze({ innerRadius: 100, inset: 14, margin: 10, textWidth: 176 });
const hexagon = (radius) => [[-radius / 2, -radius / 2], [radius / 2, -radius / 2], [radius, 0], [radius / 2, radius / 2], [-radius / 2, radius / 2], [-radius, 0]];
const ground = ([x, y]) => diagonalFloorPoint([x, y * Math.sqrt(3)]);

export function layoutHexTerraces(parameters, measureText, options = {}) {
  const layers = parameters.layers.map((layer) => wrapTitleBlock(layer, { maxWidth: TERRACE.textWidth, wordCap: Infinity, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.body, gap: 6 } }));
  const thickness = evenCeil(Math.max(...layers.map(block => block.height)) + TERRACE.inset * 2);
  const radii = layers.map((block, index) => evenCeil(Math.max(TERRACE.innerRadius, ...layers.map(item => item.width + TERRACE.inset * 2)) + index * 48));
  const radius = radii.at(-1), topHeight = (layers.length - 1) * thickness + 28;
  const originY = radius / 2 + topHeight + TERRACE.margin;
  const project = isometricProjection({ x: radius + TERRACE.margin, y: originY, unitX: 1, unitZ: 1 });
  return { layers: layers.map((block, index) => {
    const z = (layers.length - index - 1) * thickness;
    const rise = index === 0 ? 28 : thickness;
    const center = [radius + TERRACE.margin, index === 0 ? originY - z - rise : originY + radii[index] / 2 - z - rise / 2];
    return { block, index, faces: prismFaces(project, hexagon(radii[index]).map(ground), z, rise), center };
  }).toReversed(), width: radius * 2 + TERRACE.margin * 2, height: radius + topHeight + TERRACE.margin * 2 };
}

export function HexTerracesBody({ layout }) {
  const theme = useTheme(), colors = rampColors(theme.colors.accent, layout.layers.length, { faintest: 0.25, theme });
  const treatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>{layout.layers.map((layer) => <StyleSolid key={layer.index} faces={layer.faces} color={mixHex(colors[layout.layers.length - layer.index - 1], theme.colors.surface, 0.26)} treatment={treatment} labels={{ [layer.index === 0 ? "top" : "left"]: <TitleBlock titleBlock={layer.block} x={layer.center[0]} y={layer.center[1] - layer.block.height / 2} anchor="middle" /> }} />)}</g>;
}
