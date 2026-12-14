import React from "react";
import {
  SolidShadow,
  StyleSolid,
  Surface,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  contactShadow,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  mixHex,
  prismFaces,
  styleGeometry,
  useTheme,
  wrapLines,
  wrapTitleBlock,
  styleText,
} from "svgdiagram-ai/kit";

// The supports share one measured pitch and physically meet both the roof and the common base.
const HOUSE = Object.freeze({ pillarInner: 128, pillarGap: 24, inset: 16, depth: 54, overhang: 18, margin: 8 });
const ROOF = Object.freeze({ minHeight: 76, labelInset: 14 });
const PILLAR_STYLE = Object.freeze({ title: TYPE_SCALE.title, description: TYPE_SCALE.body, gap: 8 });
const PROJECTION = Object.freeze({ unitX: 1, unitZ: 1 });

const footprint = (left, right, back, front) => [[left, back], [right, back], [right, front], [left, front]].map(diagonalFloorPoint);

export function layoutStrategyHouse(parameters, measureText, options) {
  const textStyle = styleText(options);
  const wrap = (value, style, maxWidth) => wrapLines(value, { style, maxWidth, wordCap: Infinity, measureText });
  const roof = wrap(parameters.roof.title, textStyle.title, 264);
  const foundation = wrap(parameters.foundation.title, TYPE_SCALE.bodyStrong, 460);
  const pillars = parameters.pillars.map(pillar => ({
    ...pillar,
    block: wrapTitleBlock(pillar, { maxWidth: HOUSE.pillarInner, wordCap: Infinity, measureText, style: { ...PILLAR_STYLE, title: textStyle.title } }),
  }));
  const pillarWidth = evenCeil(Math.max(HOUSE.pillarInner, ...pillars.map(pillar => pillar.block.width)) + HOUSE.inset * 2);
  const pillarHeight = evenCeil(Math.max(96, ...pillars.map(pillar => pillar.block.height + HOUSE.inset * 2)));
  const foundationHeight = evenCeil(foundation.height + HOUSE.inset * 2);
  const roofHeight = evenCeil(Math.max(ROOF.minHeight, roof.height * 3 + ROOF.labelInset * 2));
  const supportWidth = pillars.length * pillarWidth + (pillars.length - 1) * HOUSE.pillarGap;
  const roofWidth = evenCeil(Math.max(
    supportWidth + HOUSE.overhang * 2,
    (roof.width + ROOF.labelInset * 2) / (1 - (roof.height + ROOF.labelInset * 2) / roofHeight),
    foundation.width + HOUSE.inset * 2,
  ));
  const supportLeft = (roofWidth - supportWidth) / 2;
  const roofBottom = foundationHeight + pillarHeight;
  const baseFoot = footprint(0, roofWidth, -HOUSE.overhang, HOUSE.depth + HOUSE.overhang);

  const place = project => {
    const front = (along, z, depth = HOUSE.depth) => project([...diagonalFloorPoint([along, depth]), z]);
    const leftFront = front(0, roofBottom), rightFront = front(roofWidth, roofBottom), ridgeFront = front(roofWidth / 2, roofBottom + roofHeight);
    const leftBack = front(0, roofBottom, 0), rightBack = front(roofWidth, roofBottom, 0), ridgeBack = front(roofWidth / 2, roofBottom + roofHeight, 0);
    const roofFaces = {
      top: [leftFront, leftBack, ridgeBack, ridgeFront],
      left: [leftFront, rightFront, ridgeFront],
      right: [rightFront, rightBack, ridgeBack, ridgeFront],
    };
    const [roofX, roofBaseline] = front(roofWidth / 2, roofBottom);
    const [baseX, baseTop] = front(roofWidth / 2, foundationHeight, HOUSE.depth + HOUSE.overhang);
    return {
      roof: { faces: roofFaces, label: { x: roofX, y: roofBaseline - roof.height - ROOF.labelInset } },
      base: { faces: prismFaces(project, baseFoot, 0, foundationHeight), label: { x: baseX, y: baseTop + HOUSE.inset } },
      pillars: pillars.map((pillar, index) => {
        const left = supportLeft + index * (pillarWidth + HOUSE.pillarGap);
        const [x, y] = front(left + pillarWidth / 2, roofBottom);
        return { ...pillar, faces: prismFaces(project, footprint(left, left + pillarWidth, 0, HOUSE.depth), foundationHeight, pillarHeight), label: { x, y: y + (pillarHeight - pillar.block.height) / 2 } };
      }),
      contact: contactShadow(project, baseFoot, 0, 4),
    };
  };

  const initial = place(isometricProjection({ x: 0, y: 0, ...PROJECTION }));
  const points = [
    ...Object.values(initial.roof.faces).flat(),
    ...initial.base.faces.top,
    ...initial.base.faces.sides.flatMap(side => side.points),
    ...initial.contact,
  ];
  const minX = Math.min(...points.map(([x]) => x)), maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y)), maxY = Math.max(...points.map(([, y]) => y));
  return {
    ...place(isometricProjection({ x: HOUSE.margin - minX, y: HOUSE.margin - minY, ...PROJECTION })),
    roofBlock: roof,
    foundationBlock: foundation,
    width: evenCeil(maxX - minX + HOUSE.margin * 2),
    height: evenCeil(maxY - minY + HOUSE.margin * 2),
  };
}

export function StrategyHouseBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const treatment = { ...styleGeometry({}), options: { cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <SolidShadow kind="contact" points={layout.contact} />
    <StyleSolid faces={layout.base.faces} color={mixHex(accent, theme.colors.surface, 0.2)} treatment={treatment} labels={{
      left: <TextLines textLines={layout.foundationBlock} x={layout.base.label.x} y={layout.base.label.y} anchor="middle" />,
    }} />
    {layout.pillars.map((pillar, index) => <StyleSolid key={index} faces={pillar.faces} color={mixHex(accent, theme.colors.surface, 0.35 + index * 0.05)} treatment={treatment} labels={{
      left: <TitleBlock titleBlock={pillar.block} x={pillar.label.x} y={pillar.label.y} anchor="middle" />,
    }} />)}
    <StyleSolid faces={layout.roof.faces} color={mixHex(accent, theme.colors.surface, 0.54)} treatment={treatment} labels={{
      left: <TextLines textLines={layout.roofBlock} x={layout.roof.label.x} y={layout.roof.label.y} anchor="middle" />,
    }} />
  </g>;
}
