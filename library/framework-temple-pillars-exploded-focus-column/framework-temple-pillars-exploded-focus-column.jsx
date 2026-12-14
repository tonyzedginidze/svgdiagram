import React from "react";
import {
  Connector, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, contactShadow, cylinderFaces, diagonalFloorPoint, evenCeil, isometricProjection,
  mixHex, prismFaceFills, prismFaces, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: straight on from a little above, so one depth unit rises depth px up the page and a round column's top reads
// as an ellipse depth times as tall as it is wide. Along and depth units are page pixels.
const VIEW = Object.freeze({ depth: 0.24 });
// Pillar names under the temple: a column of width px (widening to wordCap for one long word), gap px between columns,
// top px below the floor shadow.
const LABEL = Object.freeze({ width: 96, gap: 14, top: 18 });
// A temple shaft tapers from radius to topRadius over its height.
const SHAFT = Object.freeze({ radius: 19, topRadius: 16.5, height: 168 });
// A temple column's base: a square plinth half px wide, then a torus from torus to torusTop.
const BASE = Object.freeze({ plinth: 24, plinthHeight: 7, torus: 23, torusTop: 21, torusHeight: 7, contactSpread: 2 });
// A temple column's capital: an echinus flaring to echinus under a square abacus half px wide.
const CAPITAL = Object.freeze({ echinus: 25, echinusHeight: 9, abacus: 28, abacusHeight: 8 });
// Flutes: count channels around a shaft, groove px wide (scaled with the shaft's radius) where they face the viewer,
// inset px short of each end; the groove and its lit far wall take these opacities of the shade and light inks.
const FLUTES = Object.freeze({ count: 16, groove: 2.8, glint: 1, inset: 6, grooveOpacity: 0.16, glintOpacity: 0.45 });
// The entablature runs overhang px past the outer abaci and depth units back: an architrave padded around the goal, a
// frieze band, and a cornice overhanging everything.
const ENTABLATURE = Object.freeze({ overhang: 12, depth: 80, padX: 16, padY: 10, minHeight: 36, frieze: 16, cornice: 10, corniceOverhang: 8 });
// The pediment rises pitch of its half width, framed by a raking cornice around a recessed tympanum.
const PEDIMENT = Object.freeze({ pitch: 0.24, raking: 11, recess: 4, tympanumShade: 0.12 });
// The cella wall stands back depth units behind the columns, shaded; the entablature's shadow falls soffit px down it and
// each column's shift px to its right.
const CELLA = Object.freeze({ back: 46, thickness: 16, shade: 0.18, soffit: 14, shift: 20 });
// Steps across the front, top step first, each tread depth units forward and height px tall, margin wider than the
// entablature; the floor shadow spreads floorSpread units.
const STEPS = Object.freeze({ count: 3, height: 11, tread: 26, margin: 8, floorSpread: 3 });
// The exploded column: gap px of floor between the temple and its plinth; drums taper from radius to topRadius over the
// The exploded column: gap px of floor between the temple and its plinth; equal drums of radius px, each at least
// minHeight px tall and floating drift px above the part below it, with flutes groove px wide.
const EXPLODED = Object.freeze({ gap: 52, radius: 42, minHeight: 46, drift: 14, groove: 5, glint: 1.6, inset: 5 });
const EXPLODED_BASE = Object.freeze({ plinth: 58, plinthHeight: 12, torus: 54, torusTop: 50, torusHeight: 11, contactSpread: 3 });
const EXPLODED_CAPITAL = Object.freeze({ echinus: 52, echinusHeight: 13, abacus: 60, abacusHeight: 12 });
// Component labels: leaders reach from a drum's silhouette to reach px past the abacus, then the text column, width px
// wide (wordCap for one long word), starts textGap px on; the description sits titleGap px under its title.
const COMPONENT = Object.freeze({ reach: 18, textGap: 8, width: 196, titleGap: 2 });
// The projection band carrying the focus column out to its exploded copy, as an opacity of the accent.
const BAND = Object.freeze({ opacity: 0.13 });
// Marble: the theme's muted ink mixed this far toward its surface.
const STONE = Object.freeze({ tone: 0.62 });
// Samples around a drum's footprint for the shadow a floating drum casts on the face below it, shrunk to shadowShrink.
const DRUM_SHADOW = Object.freeze({ samples: 48, shrink: 0.94 });

const project = isometricProjection({ x: 0, y: 0, unitX: 1, unitY: VIEW.depth, unitZ: 1 });
const at = (x, depth, z) => project([...diagonalFloorPoint([x, depth]), z]);
const footprint = ({ half, front, back }, x = 0) => [[x - half, front], [x + half, front], [x + half, back], [x - half, back]].map(diagonalFloorPoint);
const square = (half) => ({ half, front: half, back: -half });
const slab = (box, z, height, x) => prismFaces(project, footprint(box, x), z, height);
const round = (x, z, radius, height, topRadius = radius) => cylinderFaces(project, [...diagonalFloorPoint([x, 0]), z], radius / Math.SQRT2, height, topRadius / Math.SQRT2);
const facePoints = (faces) => [faces.top, ...(faces.sides ?? []).map((side) => side.points)];
const pathOf = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
const ellipseAt = (x, z, radius) => Array.from({ length: DRUM_SHADOW.samples }, (_, index) => {
  const turn = (index * 2 * Math.PI) / DRUM_SHADOW.samples;
  return at(x + radius * Math.cos(turn), radius * Math.sin(turn), z);
});

// The flutes facing the viewer, as shaded grooves with a lit far wall, on a frustum standing at x from z to z + height.
function fluteShapes({ x, z, height, radius, topRadius, groove, glint, inset }) {
  const visible = FLUTES.count / 2, bottom = z + inset, top = z + height - inset;
  return Array.from({ length: visible }, (_, index) => {
    const turn = ((index + 0.5) * Math.PI) / visible, facing = Math.sin(turn);
    const edge = (r, level, offset) => at(x - r * Math.cos(turn) + offset * (r / radius), r * facing, level);
    const strip = (from, to) => [edge(radius, bottom, from), edge(radius, bottom, to), edge(topRadius, top, to), edge(topRadius, top, from)];
    const half = (groove * facing) / 2;
    return { groove: pathOf(strip(-half, half)), glint: pathOf(strip(half, half + glint * facing)) };
  });
}

function layoutTemple({ roof, pillars, focus }, measureText, style) {
  const names = pillars.map((pillar) => wrapLines(pillar.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }));
  const pitch = evenCeil(Math.max(LABEL.width, ...names.map((name) => name.width))) + LABEL.gap, span = ((pillars.length - 1) * pitch) / 2;
  const columnX = pillars.map((_, index) => index * pitch - span);

  const architrave = { half: span + CAPITAL.abacus + ENTABLATURE.overhang, front: CAPITAL.abacus, back: -ENTABLATURE.depth };
  const platform = { half: architrave.half + STEPS.margin, back: architrave.back - STEPS.margin };
  const steps = Array.from({ length: STEPS.count }, (_, index) => ({ ...platform, front: architrave.front + STEPS.margin + index * STEPS.tread }));

  const floor = STEPS.count * STEPS.height;
  const shaftBase = floor + BASE.plinthHeight + BASE.torusHeight, shaftTop = shaftBase + SHAFT.height;
  const capitalTop = shaftTop + CAPITAL.echinusHeight + CAPITAL.abacusHeight;
  const goal = wrapLines(roof.title, { style: style.title, maxWidth: architrave.half * 2 - ENTABLATURE.padX * 2, measureText });
  const architraveHeight = Math.max(ENTABLATURE.minHeight, goal.height + ENTABLATURE.padY * 2);
  const friezeBase = capitalTop + architraveHeight, corniceBase = friezeBase + ENTABLATURE.frieze, pedimentBase = corniceBase + ENTABLATURE.cornice;
  const cornice = { half: architrave.half + ENTABLATURE.corniceOverhang, front: architrave.front + ENTABLATURE.corniceOverhang, back: architrave.back - ENTABLATURE.corniceOverhang };

  // One column drawn at x = 0, instanced at every column position.
  const prototype = {
    shadow: contactShadow(project, footprint(square(BASE.plinth)), floor, BASE.contactSpread),
    base: [slab(square(BASE.plinth), floor, BASE.plinthHeight), round(0, floor + BASE.plinthHeight, BASE.torus, BASE.torusHeight, BASE.torusTop)],
    shaft: round(0, shaftBase, SHAFT.radius, SHAFT.height, SHAFT.topRadius),
    flutes: fluteShapes({ x: 0, z: shaftBase, height: SHAFT.height, radius: SHAFT.radius, topRadius: SHAFT.topRadius, groove: FLUTES.groove, glint: FLUTES.glint, inset: FLUTES.inset }),
    capital: [round(0, shaftTop, SHAFT.topRadius, CAPITAL.echinusHeight, CAPITAL.echinus), slab(square(CAPITAL.abacus), shaftTop + CAPITAL.echinusHeight, CAPITAL.abacusHeight)],
  };
  const columns = columnX.map((x, index) => ({ x: roundCoordinate(x), focus: pillars[index].title === focus }));
  const prototypePoints = [prototype.shadow, ...[...prototype.base, prototype.shaft, ...prototype.capital].flatMap(facePoints)];

  const frontAt = (box, z) => at(0, box.front, z)[1];
  const rise = cornice.half * PEDIMENT.pitch, slope = Math.hypot(1, PEDIMENT.pitch);
  const innerRise = rise - PEDIMENT.raking * slope, recessRise = innerRise - PEDIMENT.recess * slope;
  const gable = (height, depth = architrave.front) => [at(-height / PEDIMENT.pitch, depth, pedimentBase), at(0, depth, pedimentBase + height), at(height / PEDIMENT.pitch, depth, pedimentBase)];
  const [eaveLeft, apex, eaveRight] = gable(rise), [backLeft, backApex, backRight] = gable(rise, architrave.back);
  const tympanum = gable(innerRise), recess = gable(recessRise);
  const pediment = {
    roofLeft: [eaveLeft, apex, backApex, backLeft], roofRight: [apex, eaveRight, backRight, backApex], front: [eaveLeft, apex, eaveRight], tympanum,
    recess: [tympanum[0], tympanum[1], tympanum[2], recess[2], recess[1], recess[0]],
  };

  const cellaHalf = architrave.half - ENTABLATURE.overhang, wallTop = frontAt(architrave, capitalTop), wallBottom = at(0, -CELLA.back, floor)[1];
  const wallBand = (from, to, upper, lower) => [[from, upper], [to, upper], [to, lower], [from, lower]].map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);
  const wallShadows = [
    wallBand(-cellaHalf, cellaHalf, at(0, -CELLA.back, capitalTop)[1], wallTop + CELLA.soffit),
    ...columnX.map((x) => wallBand(Math.max(-cellaHalf, x + CELLA.shift - SHAFT.radius), Math.min(cellaHalf, x + CELLA.shift + SHAFT.radius), wallTop + CELLA.soffit, wallBottom)),
  ];
  const solid = {
    steps: steps.map((box, index) => slab(box, (STEPS.count - 1 - index) * STEPS.height, STEPS.height)).reverse(),
    cella: slab({ half: cellaHalf, front: -CELLA.back, back: -CELLA.back - CELLA.thickness }, floor, capitalTop - floor),
    architrave: slab(architrave, capitalTop, architraveHeight),
    frieze: slab({ ...architrave, half: architrave.half - ENTABLATURE.corniceOverhang / 2 }, friezeBase, ENTABLATURE.frieze),
    cornice: slab(cornice, corniceBase, ENTABLATURE.cornice),
  };
  const floorShadow = contactShadow(project, footprint(steps[STEPS.count - 1]), 0, STEPS.floorSpread);
  const labelTop = roundCoordinate(Math.max(...floorShadow.map(([, y]) => y)) + LABEL.top);
  const labels = names.map((lines, index) => ({ lines, x: columnX[index], y: labelTop, bottom: labelTop + lines.height }));
  const focusColumn = columns.find((column) => column.focus);

  return {
    platform, floorShadow, wallShadows, solid, prototype, columns, pediment, labels, shaftBase,
    goal: { lines: goal, y: roundCoordinate(frontAt(architrave, capitalTop) - (architraveHeight + goal.height) / 2) },
    focusX: focusColumn.x, focusTop: at(focusColumn.x, 0, shaftTop)[1], focusBottom: at(focusColumn.x, 0, shaftBase)[1],
    side: columns.indexOf(focusColumn) < (columns.length - 1) / 2 ? -1 : 1,
    painted: [
      floorShadow, ...Object.values(solid).flatMap((faces) => (Array.isArray(faces) ? faces.flatMap(facePoints) : facePoints(faces))), pediment.roofLeft, pediment.roofRight,
      ...columns.flatMap((column) => prototypePoints.map((points) => points.map(([px, py]) => [px + column.x, py]))),
    ].flat(),
  };
}

// The focus column beside the temple, taken apart: plinth and torus on the floor, one floating drum per component, the
// capital floating over the top drum, each drum led out to its component's label on the outer side.
function layoutExplodedColumn(components, temple, measureText, style) {
  const { side } = temple;
  const texts = components.map((component) => {
    const fit = { maxWidth: COMPONENT.width, wordCap: Infinity, measureText };
    const title = wrapLines(component.title, { ...fit, style: style.title }), description = wrapLines(component.description, { ...fit, style: TYPE_SCALE.small });
    return { title, description, height: title.height + COMPONENT.titleGap + description.height, width: Math.max(title.width, description.width) };
  });
  const drumHeight = evenCeil(Math.max(EXPLODED.minHeight, ...texts.map((text) => text.height)));
  const x = side * (temple.platform.half + EXPLODED.gap + EXPLODED_BASE.plinth);
  const baseTop = EXPLODED_BASE.plinthHeight + EXPLODED_BASE.torusHeight;
  const labelEdge = x + side * (EXPLODED_CAPITAL.abacus + COMPONENT.reach);
  const anchor = side < 0 ? "end" : "start", textX = roundCoordinate(labelEdge + side * COMPONENT.textGap);

  // One drum, standing at z = 0 with the shadow it casts on the face drift px below, instanced up the stack: a unit of
  // height rises one px up the page.
  const drum = {
    shadow: ellipseAt(x, -EXPLODED.drift, EXPLODED.radius * DRUM_SHADOW.shrink), faces: round(x, 0, EXPLODED.radius, drumHeight),
    flutes: fluteShapes({ x, z: 0, height: drumHeight, radius: EXPLODED.radius, topRadius: EXPLODED.radius, groove: EXPLODED.groove, glint: EXPLODED.glint, inset: EXPLODED.inset }),
  };
  const drums = components.map((_, index) => {
    const z = baseTop + EXPLODED.drift + index * (drumHeight + EXPLODED.drift);
    const [edgeX, leaderY] = at(x + side * EXPLODED.radius, 0, z + drumHeight / 2);
    const text = texts[index], top = roundCoordinate(leaderY - text.height / 2);
    return {
      shiftY: -z,
      leader: { x1: roundCoordinate(edgeX), x2: roundCoordinate(labelEdge), y: roundCoordinate(leaderY) },
      label: { ...text, x: textX, y: top, descriptionY: roundCoordinate(top + text.title.height + COMPONENT.titleGap) },
    };
  });
  const capitalBase = baseTop + EXPLODED.drift + components.length * (drumHeight + EXPLODED.drift);
  const capitalTop = capitalBase + EXPLODED_CAPITAL.echinusHeight + EXPLODED_CAPITAL.abacusHeight;
  const column = {
    x, drum, drums, drumHeight,
    floorShadow: contactShadow(project, footprint(square(EXPLODED_BASE.plinth), x), 0, EXPLODED_BASE.contactSpread),
    base: [slab(square(EXPLODED_BASE.plinth), 0, EXPLODED_BASE.plinthHeight, x), round(x, EXPLODED_BASE.plinthHeight, EXPLODED_BASE.torus, EXPLODED_BASE.torusHeight, EXPLODED_BASE.torusTop)],
    capitalShadow: ellipseAt(x, capitalBase - EXPLODED.drift, EXPLODED.radius * DRUM_SHADOW.shrink),
    capital: [round(x, capitalBase, EXPLODED.radius, EXPLODED_CAPITAL.echinusHeight, EXPLODED_CAPITAL.echinus), slab(square(EXPLODED_CAPITAL.abacus), capitalBase + EXPLODED_CAPITAL.echinusHeight, EXPLODED_CAPITAL.abacusHeight, x)],
  };
  const band = [[temple.focusX, temple.focusTop], [x, at(x, 0, capitalTop)[1]], [x, at(x, 0, 0)[1]], [temple.focusX, temple.focusBottom]].map(([px, py]) => [roundCoordinate(px), roundCoordinate(py)]);
  const drumPoints = facePoints(drum.faces).flat();
  const painted = [
    column.floorShadow, ...[...column.base, ...column.capital].flatMap(facePoints), band,
    ...drums.map((placed) => drumPoints.map(([px, py]) => [px, py + placed.shiftY])),
  ].flat();
  return { column, band, painted, labels: drums.map((drum) => drum.label), anchor };
}

export function layoutExplodedTemple({ roof, pillars, focus, components }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const temple = layoutTemple({ roof, pillars, focus }, measureText, style);
  const exploded = layoutExplodedColumn(components, temple, measureText, style);
  const textBoxes = [
    ...temple.labels.map((label) => [label.x - label.lines.width / 2, label.y, label.x + label.lines.width / 2, label.bottom]),
    ...exploded.labels.map((label) => {
      const from = exploded.anchor === "end" ? label.x - label.width : label.x;
      return [from, label.y, from + label.width, label.y + label.height];
    }),
  ];
  const painted = [...temple.painted, ...exploded.painted];
  const left = Math.min(...painted.map(([x]) => x), ...textBoxes.map(([x]) => x)), right = Math.max(...painted.map(([x]) => x), ...textBoxes.map((box) => box[2]));
  const top = Math.min(...painted.map(([, y]) => y), ...textBoxes.map((box) => box[1])), bottom = Math.max(...painted.map(([, y]) => y), ...textBoxes.map((box) => box[3]));
  return {
    width: evenCeil(right - left + padding * 2), height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding - left), shiftY: roundCoordinate(padding - top), temple, exploded,
  };
}

function Flutes({ flutes, shade, light }) {
  return <g>
    {flutes.map((flute, index) => <g key={index}>
      <path d={flute.groove} fill={shade} fillOpacity={FLUTES.grooveOpacity} />
      <path d={flute.glint} fill={light} fillOpacity={FLUTES.glintOpacity} />
    </g>)}
  </g>;
}

function Temple({ temple, accent, stone, shade, light, paint }) {
  const { colors } = useTheme(), theme = useTheme();
  const stoneFaces = prismFaceFills(stone, theme), { solid, pediment, prototype } = temple;
  const ids = Object.fromEntries(["base", "shaft", "top"].map((part) => [part, scopedId(`temple-column-${part}`, [stone, shade, accent, temple.shaftBase])]));
  return <g>
    <SolidShadow kind="contact" points={temple.floorShadow} />
    {solid.steps.map((faces, index) => <StyleSolid key={index} faces={faces} color={stone} treatment={paint} />)}
    <StyleSolid faces={solid.cella} color={mixHex(stone, shade, CELLA.shade)} treatment={paint} />
    {temple.wallShadows.map((points, index) => <SolidShadow key={index} kind="cast" points={points} />)}
    <polygon points={temple.band.map((point) => point.join(",")).join(" ")} fill={accent} fillOpacity={BAND.opacity} />
    <defs>
      <g id={ids.base}>
        <SolidShadow kind="contact" points={prototype.shadow} />
        {prototype.base.map((faces, part) => <StyleSolid key={part} faces={faces} color={stone} treatment={paint} />)}
      </g>
      <g id={ids.top}>
        <Flutes flutes={prototype.flutes} shade={shade} light={light} />
        {prototype.capital.map((faces, part) => <StyleSolid key={part} faces={faces} color={stone} treatment={paint} />)}
      </g>
      <g id={ids.shaft}><StyleSolid faces={prototype.shaft} color={stone} treatment={paint} /></g>
    </defs>
    {temple.columns.map((column, index) => <g key={index}>
      <use href={`#${ids.base}`} x={column.x} y={0} />
      {column.focus
        ? <g transform={`translate(${column.x} 0)`}><StyleSolid faces={prototype.shaft} color={accent} treatment={paint} /></g>
        : <use href={`#${ids.shaft}`} x={column.x} y={0} />}
      <use href={`#${ids.top}`} x={column.x} y={0} />
    </g>)}
    <StyleSolid faces={solid.architrave} color={stone} treatment={paint} labels={{ left: <TextLines textLines={temple.goal.lines} x={0} y={temple.goal.y} anchor="middle" textColor={colors.strong} /> }} />
    <StyleSolid faces={solid.frieze} color={mixHex(stone, shade, CELLA.shade / 2)} treatment={paint} />
    <StyleSolid faces={solid.cornice} color={stone} treatment={paint} />
    <StyleShape points={pediment.roofLeft} color={stoneFaces.top} treatment={paint} radius={SOLID_FACE_RADIUS} />
    <StyleShape points={pediment.roofRight} color={mixHex(stoneFaces.top, stoneFaces.right, 0.5)} treatment={paint} radius={SOLID_FACE_RADIUS} />
    <StyleShape points={pediment.front} color={stoneFaces.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
    <StyleShape points={pediment.tympanum} color={mixHex(stoneFaces.left, shade, PEDIMENT.tympanumShade)} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
    <SolidShadow kind="contact" points={pediment.recess} />
    {temple.labels.map((label, index) => <TextLines key={index} textLines={label.lines} x={label.x} y={label.y} anchor="middle" textColor={colors.strong} />)}
  </g>;
}

function ExplodedColumn({ exploded, accent, stone, shade, light, paint }) {
  const { colors } = useTheme(), { column } = exploded;
  const drumId = scopedId("temple-exploded-drum", [accent, shade, column.x, column.drumHeight]);
  return <g>
    <SolidShadow kind="contact" points={column.floorShadow} />
    {column.base.map((faces, part) => <StyleSolid key={part} faces={faces} color={stone} treatment={paint} />)}
    <defs>
      <g id={drumId}>
        <SolidShadow kind="contact" points={column.drum.shadow} />
        <StyleSolid faces={column.drum.faces} color={accent} treatment={paint} />
        <Flutes flutes={column.drum.flutes} shade={shade} light={light} />
      </g>
    </defs>
    {column.drums.map((drum, index) => <g key={index}>
      <use href={`#${drumId}`} x={0} y={drum.shiftY} />
      <Connector x1={drum.leader.x1} y1={drum.leader.y} x2={drum.leader.x2} y2={drum.leader.y} cap="round" />
      <TextLines textLines={drum.label.title} x={drum.label.x} y={drum.label.y} anchor={exploded.anchor} textColor={colors.strong} />
      <TextLines textLines={drum.label.description} x={drum.label.x} y={drum.label.descriptionY} anchor={exploded.anchor} textColor={colors.muted} />
    </g>)}
    <SolidShadow kind="contact" points={column.capitalShadow} />
    {column.capital.map((faces, part) => <StyleSolid key={part} faces={faces} color={stone} treatment={paint} />)}
  </g>;
}

export function ExplodedTempleBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const stone = mixHex(colors.muted, colors.surface, STONE.tone);
  const [shade, light] = theme.mode === "dark" ? [colors.surface, colors.strong] : [colors.strong, colors.surface];
  const tones = { accent, stone, shade, light, paint };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <Temple temple={{ ...layout.temple, band: layout.exploded.band }} {...tones} />
      <ExplodedColumn exploded={layout.exploded} {...tones} />
    </g>
  </g>;
}
