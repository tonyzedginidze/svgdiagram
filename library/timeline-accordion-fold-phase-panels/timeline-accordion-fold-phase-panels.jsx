import React from "react";
import {
  TextLines, TYPE_SCALE, evenCeil, itemColors, mixHex, roundCoordinate, scopedId, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The fold: how far a far crease sits above a near one, which sets the slant of every panel.
const FOLD = Object.freeze({ rise: 30 });
// A panel's text column, its insets, and the colored band across its top.
const PANEL = Object.freeze({ minText: 132, maxText: 152, wordCap: 190, paddingX: 20, paddingY: 16, band: 30, gap: 6 });
// The shadow the folded strip casts on the floor, and the floor panel's own inset and radius.
const SHADOW = Object.freeze({ x: 20, y: 13 });
const FLOOR = Object.freeze({ inset: 30, radius: 14 });

export function layoutAccordion({ phases }, measureText) {
  const wrap = (text, style) => wrapLines(text, { style, maxWidth: PANEL.maxText, wordCap: PANEL.wordCap, measureText });
  const blocks = phases.map((phase, index) => ({
    number: wrapLines(String(index + 1), { style: TYPE_SCALE.title, maxWidth: 40, measureText }),
    date: phase.date === undefined ? null : wrapLines(phase.date, { style: TYPE_SCALE.smallStrong, maxWidth: PANEL.maxText, wordCap: PANEL.wordCap, maxLines: 1, measureText }),
    name: wrap(phase.name, TYPE_SCALE.title),
    description: wrap(phase.description, TYPE_SCALE.small),
  }));
  const textWidth = Math.max(PANEL.minText, ...blocks.flatMap((block) => [block.name.width, block.description.width, block.number.width + 14 + (block.date?.width ?? 0)]));
  const panelWidth = evenCeil(textWidth + 2 * PANEL.paddingX);
  const contentHeight = Math.max(...blocks.map((block) => block.name.height + PANEL.gap + block.description.height));
  const panelHeight = evenCeil(PANEL.band + 2 * PANEL.paddingY + contentHeight);

  // Creases alternate near (low on the page) and far (raised), so neighboring panels slant opposite ways.
  const left = FLOOR.inset, top = FLOOR.inset + FOLD.rise;
  const creases = Array.from({ length: phases.length + 1 }, (_, index) => ({ x: left + index * panelWidth, y: top - (index % 2 ? FOLD.rise : 0), near: index % 2 === 0 }));
  const panels = blocks.map((block, index) => {
    const from = creases[index], to = creases[index + 1];
    return { ...block, index, from, to, lit: from.near, slope: (to.y - from.y) / panelWidth };
  });
  const last = creases[creases.length - 1];

  return {
    width: evenCeil(last.x + SHADOW.x + FLOOR.inset),
    height: evenCeil(top + panelHeight + SHADOW.y + FLOOR.inset),
    panelWidth, panelHeight, textWidth, creases, panels,
  };
}

const polygon = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");

export function AccordionBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { panelWidth, panelHeight, creases, panels } = layout;
  const bands = itemColors(panels.length, { ...options, accent, palette: options.palette || colors.palette });

  // Paper turned to the light, and paper turned away: each face darkens toward its far crease.
  const faces = {
    lit: [colors.surface, mixHex(colors.surface, colors.line, 0.2)],
    shade: [mixHex(colors.surface, colors.line, 0.62), mixHex(colors.surface, colors.line, 0.3)],
  };
  const faceGradient = (lit) => scopedId("accordion-face", lit ? faces.lit : faces.shade);
  const bottom = creases.map((crease) => [crease.x, crease.y + panelHeight]);
  const shadow = [...bottom, ...bottom.slice().reverse().map(([x, y]) => [x + SHADOW.x, y + SHADOW.y])];

  return <g>
    <rect x={0} y={0} width={layout.width} height={layout.height} rx={FLOOR.radius} fill={colors.soft} />
    <defs>
      {[true, false].map((lit) => <linearGradient key={String(lit)} id={faceGradient(lit)} x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor={(lit ? faces.lit : faces.shade)[0]} /><stop offset={1} stopColor={(lit ? faces.lit : faces.shade)[1]} />
      </linearGradient>)}
    </defs>

    {theme.mode === "dark" ? null : <polygon points={polygon(shadow)} fill={dark} opacity={0.09} />}

    {panels.map((panel) => {
      const { from, to } = panel;
      const corners = [[from.x, from.y], [to.x, to.y], [to.x, to.y + panelHeight], [from.x, from.y + panelHeight]];
      const band = panel.lit ? bands[panel.index] : mixHex(bands[panel.index], dark, 0.16);
      const ink = textOn(band);
      return <g key={panel.index}>
        <polygon points={polygon(corners)} fill={`url(#${faceGradient(panel.lit)})`} />
        <g transform={`matrix(1 ${roundCoordinate(panel.slope * 10000) / 10000} 0 1 ${from.x} ${from.y})`}>
          <rect x={0} y={0} width={panelWidth} height={PANEL.band} fill={band} />
          <rect x={0} y={0} width={panelWidth} height={1.5} fill={light} opacity={0.45} />
          <TextLines textLines={panel.number} x={PANEL.paddingX} y={roundCoordinate((PANEL.band - panel.number.height) / 2)} textColor={ink} />
          {panel.date ? <TextLines textLines={panel.date} x={panelWidth - PANEL.paddingX} y={roundCoordinate((PANEL.band - panel.date.height) / 2)} anchor="end" textColor={ink} /> : null}
          <TextLines textLines={panel.name} x={PANEL.paddingX} y={PANEL.band + PANEL.paddingY} textColor={colors.strong} />
          <TextLines textLines={panel.description} x={PANEL.paddingX} y={PANEL.band + PANEL.paddingY + panel.name.height + PANEL.gap} textColor={colors.body} />
        </g>
      </g>;
    })}

    {creases.slice(1, -1).map((crease) => <rect key={crease.x} x={crease.x - (crease.near ? 0.75 : 0.5)} y={crease.y} width={crease.near ? 1.5 : 1} height={panelHeight} fill={crease.near ? light : dark} opacity={crease.near ? 0.9 : 0.22} />)}
    <polygon points={polygon([...creases.map((crease) => [crease.x, crease.y]), ...bottom.slice().reverse()])} fill="none" stroke={colors.line} strokeWidth={1} strokeLinejoin="round" />
  </g>;
}
