import React from "react";
import {
  BADGE_SIZES, Badge, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, contactShadow, cylinderFaces, diagonalFloorPoint, evenCeil,
  isometricProjection, mixHex, prismFaceFills, prismFaces, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: the temple faces the page straight on, seen a little from above, so one depth unit rises depth px up the page
// and a round column's top reads as an ellipse depth times as tall as it is wide. Along and depth units are page pixels.
const VIEW = Object.freeze({ depth: 0.24 });
const LABEL = Object.freeze({ width: 152, wordCap: 320, gap: 26, top: 22, titleGap: 3 });
// A shaft tapers from radius to topRadius over its height (classical diminution); the icon badge sits badgeAt up it.
const SHAFT = Object.freeze({ radius: 25, topRadius: 21.5, height: 196, badge: "md", badgeAt: 0.56 });
// The column base: a square plinth half px wide, then a torus swelling to torus and easing to torusTop. Its contact
// shadow spreads contactSpread depth units over the stylobate.
const BASE = Object.freeze({ plinth: 31, plinthHeight: 8, torus: 30, torusTop: 27, torusHeight: 9, contactSpread: 3 });
// The capital: an echinus flaring from the shaft's top to echinus, under a square abacus half px wide.
const CAPITAL = Object.freeze({ echinus: 32, echinusHeight: 11, abacus: 36, abacusHeight: 9 });
// Flutes: count channels around the shaft, groove px wide where they face the viewer, stopping inset px short of each
// end; a groove's shaded floor and its lit far wall take these opacities of the theme's shade and light inks.
const FLUTES = Object.freeze({ count: 20, groove: 3.4, glint: 1.2, inset: 8, grooveOpacity: 0.16, glintOpacity: 0.45 });
// The entablature runs overhang px past the outer abaci and depth units back from the column axis: an architrave padded
// around the goal, a frieze of triglyphs (one over each column and each gap), and a cornice that overhangs everything.
const ENTABLATURE = Object.freeze({ overhang: 14, depth: 96, padX: 18, padY: 11, minHeight: 40, frieze: 24, triglyph: 16, groove: 2, soffit: 4, cornice: 12, corniceOverhang: 9 });
// The pediment rises pitch of its half width, framed by a raking cornice raking px thick around a recessed tympanum
// tinted tympanumShade toward the shade ink, its upper edge shadowed recess px deep.
const PEDIMENT = Object.freeze({ pitch: 0.24, raking: 13, recess: 5, tympanumShade: 0.12 });
// The cella wall stands back depth units behind the column axis, in the shade of the portico. The light from the upper
// left casts the entablature's shadow soffit px down it and each column's shadow shift px to the column's right.
const CELLA = Object.freeze({ back: 56, thickness: 20, shade: 0.18, soffit: 16, shift: 24 });
// A flight of steps across the front (top step, the stylobate, first), each tread depth units forward of the one above
// and height px tall, on a platform margin px wider and deeper than the entablature, its ends flush.
const STEPS = Object.freeze({ count: 3, height: 13, tread: 34, margin: 10 });
// The podium under the steps carries the foundation label, padded padX and padY on its front face.
const PODIUM = Object.freeze({ tread: 30, padX: 18, padY: 9, minHeight: 32, floorSpread: 3 });
// Marble: the theme's muted ink mixed this far toward its surface.
const STONE = Object.freeze({ tone: 0.62 });

const project = isometricProjection({ x: 0, y: 0, unitX: 1, unitY: VIEW.depth, unitZ: 1 });
const at = (x, depth, z) => project([...diagonalFloorPoint([x, depth]), z]);
const footprint = ({ half, front, back }, x = 0) => [[x - half, front], [x + half, front], [x + half, back], [x - half, back]].map(diagonalFloorPoint);
const slab = (box, z, height, x) => prismFaces(project, footprint(box, x), z, height);
const round = (x, z, radius, height, topRadius = radius) => cylinderFaces(project, [...diagonalFloorPoint([x, 0]), z], radius / Math.SQRT2, height, topRadius / Math.SQRT2);
const facePoints = (faces) => [faces.top, ...(faces.sides ?? []).map((side) => side.points)];
const pathOf = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;

// The flutes facing the viewer, as shaded grooves with a lit far wall, on a shaft standing at x = 0 from z to z + height.
function fluteShapes(z, height) {
  const visible = FLUTES.count / 2, bottom = z + FLUTES.inset, top = z + height - FLUTES.inset;
  return Array.from({ length: visible }, (_, index) => {
    const turn = ((index + 0.5) * Math.PI) / visible, facing = Math.sin(turn);
    const edge = (radius, level, offset) => at(-radius * Math.cos(turn) + offset * (radius / SHAFT.radius), radius * facing, level);
    const strip = (from, to) => [edge(SHAFT.radius, bottom, from), edge(SHAFT.radius, bottom, to), edge(SHAFT.topRadius, top, to), edge(SHAFT.topRadius, top, from)];
    const half = (FLUTES.groove * facing) / 2;
    return { groove: pathOf(strip(-half, half)), glint: pathOf(strip(half, half + FLUTES.glint * facing)) };
  });
}

export function layoutTemple({ roof, pillars, foundation }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const labelsFit = { maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText };
  const texts = pillars.map((pillar) => ({
    title: wrapLines(pillar.title, { ...labelsFit, style: style.title }),
    description: wrapLines(pillar.description, { ...labelsFit, style: TYPE_SCALE.small }),
  }));
  const labelWidth = Math.max(LABEL.width, ...texts.flatMap(({ title, description }) => [title.width, description.width]));
  const pitch = evenCeil(labelWidth) + LABEL.gap, span = ((pillars.length - 1) * pitch) / 2;
  const columnX = pillars.map((_, index) => index * pitch - span);

  const architrave = { half: span + CAPITAL.abacus + ENTABLATURE.overhang, front: CAPITAL.abacus, back: -ENTABLATURE.depth };
  const platform = { half: architrave.half + STEPS.margin, back: architrave.back - STEPS.margin };
  const steps = Array.from({ length: STEPS.count }, (_, index) => ({ ...platform, front: architrave.front + STEPS.margin + index * STEPS.tread }));
  const podiumBox = { ...platform, front: steps[STEPS.count - 1].front + PODIUM.tread };
  const foundationText = foundation && wrapLines(foundation.title, { style: TYPE_SCALE.bodyStrong, maxWidth: podiumBox.half * 2 - PODIUM.padX * 2, measureText });
  const podiumHeight = Math.max(PODIUM.minHeight, foundationText ? foundationText.height + PODIUM.padY * 2 : 0);

  const floor = podiumHeight + STEPS.count * STEPS.height;
  const shaftBase = floor + BASE.plinthHeight + BASE.torusHeight, shaftTop = shaftBase + SHAFT.height;
  const capitalTop = shaftTop + CAPITAL.echinusHeight + CAPITAL.abacusHeight;
  const goal = wrapLines(roof.title, { style: style.title, maxWidth: architrave.half * 2 - ENTABLATURE.padX * 2, measureText });
  const architraveHeight = Math.max(ENTABLATURE.minHeight, goal.height + ENTABLATURE.padY * 2);
  const friezeBase = capitalTop + architraveHeight, corniceBase = friezeBase + ENTABLATURE.frieze, pedimentBase = corniceBase + ENTABLATURE.cornice;
  const cornice = { half: architrave.half + ENTABLATURE.corniceOverhang, front: architrave.front + ENTABLATURE.corniceOverhang, back: architrave.back - ENTABLATURE.corniceOverhang };

  const columnBase = {
    shadow: contactShadow(project, footprint({ half: BASE.plinth, front: BASE.plinth, back: -BASE.plinth }), floor, BASE.contactSpread),
    solids: [slab({ half: BASE.plinth, front: BASE.plinth, back: -BASE.plinth }, floor, BASE.plinthHeight), round(0, floor + BASE.plinthHeight, BASE.torus, BASE.torusHeight, BASE.torusTop)],
  };
  const capital = [
    round(0, shaftTop, SHAFT.topRadius, CAPITAL.echinusHeight, CAPITAL.echinus),
    slab({ half: CAPITAL.abacus, front: CAPITAL.abacus, back: -CAPITAL.abacus }, shaftTop + CAPITAL.echinusHeight, CAPITAL.abacusHeight),
  ];
  const badgeSize = BADGE_SIZES[SHAFT.badge].badgeSize;
  const columns = pillars.map((pillar, index) => {
    const x = columnX[index], [badgeX, badgeY] = at(x, SHAFT.radius, shaftBase + SHAFT.height * SHAFT.badgeAt);
    return { x, shaft: round(x, shaftBase, SHAFT.radius, SHAFT.height, SHAFT.topRadius), badgeX: roundCoordinate(badgeX - badgeSize / 2), badgeY: roundCoordinate(badgeY - badgeSize / 2) };
  });

  const frontAt = (box, z) => at(0, box.front, z)[1];
  const architraveFaces = slab(architrave, capitalTop, architraveHeight);
  const friezeFaces = slab(architrave, friezeBase, ENTABLATURE.frieze);
  const friezeTop = frontAt(architrave, corniceBase), friezeBottom = frontAt(architrave, friezeBase);
  const triglyphs = Array.from({ length: pillars.length * 2 + 1 }, (_, step) => {
    const x = step === 0 ? -architrave.half + ENTABLATURE.triglyph / 2 : step === pillars.length * 2 ? architrave.half - ENTABLATURE.triglyph / 2 : columnX[0] + ((step - 1) * pitch) / 2;
    return roundCoordinate(x - ENTABLATURE.triglyph / 2);
  });

  const rise = cornice.half * PEDIMENT.pitch, slope = Math.hypot(1, PEDIMENT.pitch);
  const innerRise = rise - PEDIMENT.raking * slope, recessRise = innerRise - PEDIMENT.recess * slope;
  const gable = (height, depth = architrave.front) => [at(-height / PEDIMENT.pitch, depth, pedimentBase), at(0, depth, pedimentBase + height), at(height / PEDIMENT.pitch, depth, pedimentBase)];
  const [eaveLeft, apex, eaveRight] = gable(rise), [backLeft, backApex, backRight] = gable(rise, architrave.back);
  const tympanum = gable(innerRise), recess = gable(recessRise);
  const pediment = {
    roofLeft: [eaveLeft, apex, backApex, backLeft], roofRight: [apex, eaveRight, backRight, backApex], front: [eaveLeft, apex, eaveRight], tympanum,
    recess: [tympanum[0], tympanum[1], tympanum[2], recess[2], recess[1], recess[0]],
  };

  const podium = slab(podiumBox, 0, podiumHeight);
  const podiumFront = frontAt(podiumBox, 0);
  const floorShadow = contactShadow(project, footprint(podiumBox), 0, PODIUM.floorSpread);
  const labelTop = Math.max(...floorShadow.map(([, y]) => y)) + LABEL.top;
  const descriptionTop = labelTop + Math.max(...texts.map((text) => text.title.height)) + LABEL.titleGap;
  const labels = pillars.map((pillar, index) => {
    const { title, description } = texts[index];
    return { pillar, title, description, x: columnX[index], y: roundCoordinate(labelTop), descriptionY: roundCoordinate(descriptionTop), bottom: descriptionTop + description.height };
  });

  const cellaHalf = architrave.half - ENTABLATURE.overhang, wallTop = frontAt(architrave, capitalTop), wallBottom = at(0, -CELLA.back, floor)[1];
  const wallBand = (from, to, upper, lower) => [[from, upper], [to, upper], [to, lower], [from, lower]].map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);
  const wallShadows = [
    wallBand(-cellaHalf, cellaHalf, at(0, -CELLA.back, capitalTop)[1], wallTop + CELLA.soffit),
    ...columnX.map((x) => wallBand(Math.max(-cellaHalf, x + CELLA.shift - SHAFT.radius), Math.min(cellaHalf, x + CELLA.shift + SHAFT.radius), wallTop + CELLA.soffit, wallBottom)),
  ];
  const solid = {
    cella: slab({ half: cellaHalf, front: -CELLA.back, back: -CELLA.back - CELLA.thickness }, floor, capitalTop - floor),
    steps: steps.map((box, index) => slab(box, podiumHeight + (STEPS.count - 1 - index) * STEPS.height, STEPS.height)).reverse(),
    architrave: architraveFaces, frieze: friezeFaces, cornice: slab(cornice, corniceBase, ENTABLATURE.cornice), podium,
  };
  const prototypePoints = [columnBase.shadow, ...columnBase.solids.flatMap(facePoints), ...capital.flatMap(facePoints)];
  const painted = [
    floorShadow, ...Object.values(solid).flatMap((faces) => (Array.isArray(faces) ? faces.flatMap(facePoints) : facePoints(faces))),
    ...columns.flatMap((column) => [...facePoints(column.shaft), ...prototypePoints.map((points) => points.map(([x, y]) => [x + column.x, y]))]),
    pediment.roofLeft, pediment.roofRight,
  ].flat();
  const labelEdges = labels.flatMap((label) => [label.x - Math.max(label.title.width, label.description.width) / 2, label.x + Math.max(label.title.width, label.description.width) / 2]);
  const left = Math.min(...painted.map(([x]) => x), ...labelEdges), right = Math.max(...painted.map(([x]) => x), ...labelEdges);
  const top = Math.min(...painted.map(([, y]) => y)), bottom = Math.max(...painted.map(([, y]) => y), ...labels.map((label) => label.bottom));

  return {
    width: evenCeil(right - left + padding * 2), height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding - left), shiftY: roundCoordinate(padding - top),
    floorShadow, wallShadows, solid, shaftBase, columnBase, capital, flutes: fluteShapes(shaftBase, SHAFT.height), columns, pediment, labels,
    goal: { lines: goal, y: roundCoordinate(frontAt(architrave, capitalTop) - (architraveHeight + goal.height) / 2) },
    foundation: foundationText && { lines: foundationText, y: roundCoordinate(podiumFront - (podiumHeight + foundationText.height) / 2) },
    frieze: { triglyphs, top: friezeTop, height: roundCoordinate(friezeBottom - friezeTop), left: roundCoordinate(-architrave.half), width: architrave.half * 2 },
  };
}

function FaceText({ lines, y }) {
  const { colors } = useTheme();
  return <TextLines textLines={lines} x={0} y={y} anchor="middle" textColor={colors.strong} />;
}

function Frieze({ frieze, color, shade }) {
  const { soffit, triglyph, groove } = ENTABLATURE, third = triglyph / 3;
  return <g>
    {frieze.triglyphs.map((x) => <g key={x}>
      <rect x={x} y={frieze.top} width={triglyph} height={frieze.height} fill={mixHex(color, shade, 0.07)} />
      {[third, third * 2].map((offset) => <rect key={offset} x={roundCoordinate(x + offset - groove / 2)} y={frieze.top} width={groove} height={frieze.height} fill={shade} fillOpacity={FLUTES.grooveOpacity} />)}
    </g>)}
    <SolidShadow kind="contact" points={[[frieze.left, frieze.top], [frieze.left + frieze.width, frieze.top], [frieze.left + frieze.width, frieze.top + soffit], [frieze.left, frieze.top + soffit]]} />
  </g>;
}

export function TempleBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.columns.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const stone = mixHex(colors.muted, colors.surface, STONE.tone), stoneFaces = prismFaceFills(stone, theme);
  const [shade, light] = theme.mode === "dark" ? [colors.surface, colors.strong] : [colors.strong, colors.surface];
  const ids = Object.fromEntries(["base", "flutes", "capital"].map((part) => [part, scopedId(`temple-column-${part}`, [stone, shade, light, layout.shaftBase])]));
  const { solid, pediment } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <defs>
        <g id={ids.base}>
          <SolidShadow kind="contact" points={layout.columnBase.shadow} />
          {layout.columnBase.solids.map((faces, index) => <StyleSolid key={index} faces={faces} color={stone} treatment={paint} />)}
        </g>
        <g id={ids.flutes}>
          {layout.flutes.map((flute, index) => <g key={index}>
            <path d={flute.groove} fill={shade} fillOpacity={FLUTES.grooveOpacity} />
            <path d={flute.glint} fill={light} fillOpacity={FLUTES.glintOpacity} />
          </g>)}
        </g>
        <g id={ids.capital}>{layout.capital.map((faces, index) => <StyleSolid key={index} faces={faces} color={stone} treatment={paint} />)}</g>
      </defs>
      <SolidShadow kind="contact" points={layout.floorShadow} />
      <StyleSolid faces={solid.podium} color={stone} treatment={paint} labels={layout.foundation ? { left: <FaceText lines={layout.foundation.lines} y={layout.foundation.y} /> } : {}} />
      {solid.steps.map((faces, index) => <StyleSolid key={index} faces={faces} color={stone} treatment={paint} />)}
      <StyleSolid faces={solid.cella} color={mixHex(stone, shade, CELLA.shade)} treatment={paint} />
      {layout.wallShadows.map((points, index) => <SolidShadow key={index} kind="cast" points={points} />)}
      {layout.columns.map((column, index) => <g key={index}>
        <use href={`#${ids.base}`} x={column.x} y={0} />
        <StyleSolid faces={column.shaft} color={fills[index]} treatment={paint} />
        <use href={`#${ids.flutes}`} x={column.x} y={0} />
        <use href={`#${ids.capital}`} x={column.x} y={0} />
        <Badge icon={layout.labels[index].pillar.icon} size={SHAFT.badge} x={column.badgeX} y={column.badgeY} radius="full" color={fills[index]} />
      </g>)}
      <StyleSolid faces={solid.architrave} color={stone} treatment={paint} labels={{ left: <FaceText lines={layout.goal.lines} y={layout.goal.y} /> }} />
      <StyleSolid faces={solid.frieze} color={stone} treatment={paint} />
      <Frieze frieze={layout.frieze} color={stoneFaces.left} shade={shade} />
      <StyleSolid faces={solid.cornice} color={stone} treatment={paint} />
      <StyleShape points={pediment.roofLeft} color={stoneFaces.top} treatment={paint} radius={SOLID_FACE_RADIUS} />
      <StyleShape points={pediment.roofRight} color={mixHex(stoneFaces.top, stoneFaces.right, 0.5)} treatment={paint} radius={SOLID_FACE_RADIUS} />
      <StyleShape points={pediment.front} color={stoneFaces.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
      <StyleShape points={pediment.tympanum} color={mixHex(stoneFaces.left, shade, PEDIMENT.tympanumShade)} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
      <SolidShadow kind="contact" points={pediment.recess} />
      {layout.labels.map((label, index) => <g key={index}>
        <TextLines textLines={label.title} x={label.x} y={label.y} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={label.description} x={label.x} y={label.descriptionY} anchor="middle" textColor={colors.muted} />
      </g>)}
    </g>
  </g>;
}
