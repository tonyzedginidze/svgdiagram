import React from "react";
import {
  Badge, BADGE_SIZES, Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, boxFaces, contactShadow, cylinderFaces, evenCeil, isometricProjection,
  measureBadgeLabel, mixHex, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: 1, unitZ: 1 });
// Every slab is thickness tall and set back ledge deep from the one below; its studs stand radius wide and height tall
// on one pitch along the ledge, the first margin in from the slab's left end. Colors keep all but pastel of the palette.
const SLAB = Object.freeze({ thickness: 34, ledge: 40, margin: 16, pitch: 30, pastel: 0.06, contactSpread: 3 });
const STUD = Object.freeze({ radius: 10, height: 7, contactSpread: 1.5 });
// Labels stand gap px left of the stack: a numbered badge, then the text textGap past it, wrapped to text px and spread
// at least spread apart; the leader meets each slab's front face anchor px in from its left end.
const LABEL = Object.freeze({ gap: 36, badge: "sm", textGap: 10, text: 220, titleGap: 2, spread: 12, anchor: 8, dot: 3, separator: " · " });

const studKey = (level, index) => `${level}-${index}`;

function stackSolids(project, layers, width) {
  const count = layers.length, base = [[0, 0], [width, 0], [width, count * SLAB.ledge], [0, count * SLAB.ledge]];
  const slabs = layers.map((layer, level) => {
    const front = (count - level) * SLAB.ledge, top = (level + 1) * SLAB.thickness;
    return {
      level,
      faces: boxFaces(project, [0, 0, level * SLAB.thickness], [width, front, SLAB.thickness]),
      anchor: project([LABEL.anchor, front, level * SLAB.thickness + SLAB.thickness / 2]),
      studs: layer.components.map((_, index) => {
        const u = SLAB.margin + STUD.radius + index * SLAB.pitch, v = front - SLAB.ledge / 2;
        const footprint = [[u - STUD.radius, v - STUD.radius], [u + STUD.radius, v - STUD.radius], [u + STUD.radius, v + STUD.radius], [u - STUD.radius, v + STUD.radius]];
        return { key: studKey(level, index), at: project([u, v, top]), shadow: contactShadow(project, footprint, top, STUD.contactSpread), faces: cylinderFaces(project, [u, v, top], STUD.radius, STUD.height) };
      }),
    };
  });
  return { slabs, contact: contactShadow(project, base, 0, SLAB.contactSpread) };
}

function stackBounds({ slabs, contact }) {
  const points = [
    ...contact,
    ...slabs.flatMap((slab) => [...Object.values(slab.faces).flat(), ...slab.studs.flatMap((stud) => [...stud.faces.top, ...stud.faces.sides.flatMap((side) => side.points)])]),
  ];
  return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
}

export function layoutStuddedLayerStack({ layers }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const texts = layers.map((layer, level) => {
    const title = wrapLines(layer.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const components = wrapLines(layer.components.join(LABEL.separator), { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return {
      title, components, width: Math.ceil(Math.max(title.width, components.width)),
      height: Math.max(badgeSize, title.height + LABEL.titleGap + components.height),
      number: measureBadgeLabel(String(level + 1).padStart(2, "0"), { size: LABEL.badge, measureText }),
    };
  });
  const most = Math.max(...layers.map((layer) => layer.components.length));
  const width = SLAB.margin * 2 + STUD.radius * 2 + (most - 1) * SLAB.pitch;
  const textWidth = Math.max(...texts.map((text) => text.width));
  const columnWidth = badgeSize + LABEL.textGap + textWidth;
  const draft = stackBounds(stackSolids(isometricProjection({ x: 0, y: 0, ...VIEW }), layers, width));
  const stackLeft = padding + columnWidth + LABEL.gap;
  const project = isometricProjection({ x: stackLeft - draft.minX, y: padding - draft.minY, ...VIEW });
  const stack = stackSolids(project, layers, width);
  const bounds = stackBounds(stack);
  const tops = spreadLabels(stack.slabs.map((slab) => ({ center: slab.anchor[1], height: texts[slab.level].height })), { top: padding, gap: LABEL.spread });
  const labels = stack.slabs.map((slab) => {
    const text = texts[slab.level], top = tops[slab.level], middle = top + text.height / 2;
    return {
      level: slab.level, text,
      badgeX: padding, badgeY: roundCoordinate(middle - badgeSize / 2), textX: padding + badgeSize + LABEL.textGap,
      titleY: roundCoordinate(middle - (text.title.height + LABEL.titleGap + text.components.height) / 2),
      leader: { from: [roundCoordinate(padding + badgeSize + LABEL.textGap * 2 + text.width), roundCoordinate(middle)], to: slab.anchor },
      bottom: top + text.height,
    };
  });
  return {
    width: evenCeil(bounds.maxX + padding), height: evenCeil(Math.max(bounds.maxY, ...labels.map((label) => label.bottom)) + padding),
    slabs: stack.slabs, contact: stack.contact, labels, studFaces: cylinderFaces(isometricProjection({ x: 0, y: 0, ...VIEW }), [0, 0, 0], STUD.radius, STUD.height),
  };
}

export function StuddedLayerStackBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.slabs.length, { palette: options.palette || theme.colors.palette, theme });
  const fills = tones.map((tone) => mixHex(tone, theme.colors.surface, SLAB.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const studId = (level) => scopedId("studded-layer-stud", [level, fills[level], STUD.radius, STUD.height]);
  const studs = [...layout.slabs].reverse().flatMap((slab) => slab.studs.map((stud) => ({ ...stud, level: slab.level })));
  return <g>
    <defs>
      {layout.slabs.map((slab) => <g key={slab.level} id={studId(slab.level)}><StyleSolid faces={layout.studFaces} color={fills[slab.level]} treatment={paint} /></g>)}
    </defs>
    <SolidShadow kind="contact" points={layout.contact} />
    {layout.slabs.map((slab) => <StyleSolid key={slab.level} faces={slab.faces} color={fills[slab.level]} treatment={paint} />)}
    {studs.map((stud) => <g key={stud.key}>
      <SolidShadow kind="contact" points={stud.shadow} />
      <use href={`#${studId(stud.level)}`} x={stud.at[0]} y={stud.at[1]} />
    </g>)}
    {layout.labels.map((label) => <Connector key={label.level} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.level} cx={label.leader.to[0]} cy={label.leader.to[1]} r={LABEL.dot} fill={theme.colors.muted} />)}
    {layout.labels.map((label) => {
      const tone = tones[label.level];
      return <g key={label.level}>
        <Badge label={label.text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={tone} variant="solid" />
        <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} textColor={accentShade(tone, theme)} />
        <TextLines textLines={label.text.components} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
