import React from "react";
import {
  Connector,
  Pill,
  SolidShadow,
  StyleSolid,
  Surface,
  TitleBlock,
  TYPE_SCALE,
  contactShadow,
  evenCeil,
  isometricProjection,
  measurePill,
  mixHex,
  prismFaces,
  styleGeometry,
  useTheme,
  wrapTitleBlock,
  styleText,
} from "svgdiagram-ai/kit";

// One continuous taper remains compact; measured note height determines the tier pitch.
const PYRAMID = Object.freeze({
  radius: 96,
  cap: 6,
  minPitch: 62,
  noteWidth: 190,
  noteGap: 24,
  leaderGap: 30,
  margin: 18,
});

// A shallow square plinth contains the whole base and its contact shadow.
const BASE = Object.freeze({ overhang: 10, thickness: 10, contact: 3 });
const PROJECTION = Object.freeze({ unitX: Math.sqrt(3) / 2, unitZ: 1 });
const NOTE_STYLE = Object.freeze({
  title: TYPE_SCALE.title,
  description: TYPE_SCALE.body,
  gap: 6,
});

function square(radius) {
  return [[-radius, -radius], [radius, -radius], [radius, radius], [-radius, radius]];
}

function taperedFaces(project, lowerRadius, upperRadius, bottom, top) {
  const lower = square(lowerRadius).map(([u, v]) => project([u, v, bottom]));
  const upper = square(upperRadius).map(([u, v]) => project([u, v, top]));
  return {
    top: upper,
    left: [lower[3], lower[2], upper[2], upper[3]],
    right: [lower[2], lower[1], upper[1], upper[2]],
  };
}

export function layoutTaperedPyramid({ levels }, measureText, options, label) {
  const textStyle = styleText(options);
  const blocks = levels.map(level => wrapTitleBlock(level, {
    maxWidth: PYRAMID.noteWidth,
    wordCap: Infinity,
    measureText,
    style: { ...NOTE_STYLE, title: textStyle.title },
  }));
  const pitch = evenCeil(Math.max(
    PYRAMID.minPitch,
    ...blocks.map(block => block.height + PYRAMID.noteGap),
  ));
  const height = levels.length * pitch;
  const radiusAt = z => PYRAMID.radius + (PYRAMID.cap - PYRAMID.radius) * z / height;
  const noteWidth = evenCeil(Math.max(...blocks.map(block => block.width)));
  const noteX = 2 * (PYRAMID.radius + BASE.overhang) * PROJECTION.unitX + PYRAMID.leaderGap;
  const note = measurePill(label("Schematic shape"), { measureText });
  const floorRadius = PYRAMID.radius + BASE.overhang;

  const place = project => {
    const tiers = levels.map((level, index) => {
      const top = height - index * pitch;
      const bottom = top - pitch;
      const centerZ = (top + bottom) / 2;
      const anchor = project([radiusAt(centerZ), -radiusAt(centerZ), centerZ]);
      return {
        index,
        title: level.title,
        block: blocks[index],
        faces: taperedFaces(project, radiusAt(bottom), radiusAt(top), bottom, top),
        anchor,
        noteY: anchor[1] - blocks[index].height / 2,
      };
    });
    return {
      tiers,
      base: prismFaces(project, square(floorRadius), -BASE.thickness, BASE.thickness),
      contact: contactShadow(project, square(PYRAMID.radius), 0, BASE.contact),
      floorContact: contactShadow(project, square(floorRadius), -BASE.thickness, BASE.contact),
    };
  };

  const initial = place(isometricProjection({ x: 0, y: 0, ...PROJECTION }));
  const points = [
    ...initial.tiers.flatMap(tier => Object.values(tier.faces).flat()),
    ...initial.base.top,
    ...initial.base.sides.flatMap(side => side.points),
    ...initial.floorContact,
  ];
  const minX = Math.min(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y), ...initial.tiers.map(tier => tier.noteY));
  const maxX = Math.max(...points.map(([x]) => x), noteX + noteWidth);
  const maxY = Math.max(...points.map(([, y]) => y), ...initial.tiers.map(tier => tier.noteY + tier.block.height));
  const offsetX = PYRAMID.margin - minX;
  const offsetY = PYRAMID.margin - minY;
  const noteY = evenCeil(maxY - minY + PYRAMID.margin + 14);

  return {
    ...place(isometricProjection({ x: offsetX, y: offsetY, ...PROJECTION })),
    noteX: noteX + offsetX,
    note,
    noteY,
    width: evenCeil(Math.max(maxX - minX + PYRAMID.margin * 2, note.width + PYRAMID.margin * 2)),
    height: evenCeil(noteY + note.height + PYRAMID.margin),
  };
}

export function TaperedPyramidBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const treatment = {
    ...styleGeometry({}),
    options: { cardFill: "solid", borderWeight: "none", shadow: "none" },
  };

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <SolidShadow kind="contact" points={layout.floorContact} />
    <StyleSolid faces={layout.base} color={theme.colors.edge} treatment={treatment} />
    <SolidShadow kind="contact" points={layout.contact} />
    {[...layout.tiers].reverse().map(tier => <StyleSolid
      key={tier.index}
      faces={tier.faces}
      color={mixHex(accent, theme.colors.surface, 0.54 - tier.index * 0.09)}
      treatment={treatment}
    />)}
    {layout.tiers.map(tier => <g key={tier.index} data-tier={tier.title}>
      <Connector
        x1={tier.anchor[0] + 3}
        y1={tier.anchor[1]}
        x2={layout.noteX - 10}
        y2={tier.anchor[1]}
      />
      <TitleBlock titleBlock={tier.block} x={layout.noteX} y={tier.noteY} />
    </g>)}
    <Pill pill={layout.note} x={PYRAMID.margin} y={layout.noteY} color={theme.colors.muted} variant="outline" />
  </g>;
}
