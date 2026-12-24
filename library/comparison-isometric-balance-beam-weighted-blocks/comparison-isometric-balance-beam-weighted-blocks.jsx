import React from "react";
import {
  englishLabels,
  SolidShadow,
  StyleSolid,
  TextLines,
  amountFormatter,
  boxFaces,
  castShadow,
  contactShadow,
  evenCeil,
  isometricProjection,
  itemColors,
  mixHex,
  roundCoordinate,
  styleGeometry,
  styleText,
  sumAmounts,
  uprightFaceTransform,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The heavier side drops by a fixed angle per point of total weight difference, capped so a lopsided case still reads
// as a balance; equal totals keep the beam level.
export const BALANCE_TILT = Object.freeze({ degreesPerPoint: 2, maxDegrees: 12 });

// Each trait is a block on its side's platform: its label on the front face, its weight on the end face, its height
// exactly its weight times one shared unit.
const BLOCK = Object.freeze({
  // Widest a trait label or side name wraps to on a front face, and how far one long word may widen it.
  labelWidth: 132,
  labelCap: 180,
  // Narrowest end face, so a one-digit weight still sits on a visible block side.
  minDepth: 40,
  // How far each block's palette color moves toward the theme's surface; neighbors alternate so stacked blocks part.
  tints: [0.38, 0.56],
});
// The platform each stack stands on: how far it overhangs the blocks on every side, and its tint toward the surface.
const PLATFORM = Object.freeze({ rim: 8, tint: 0.78 });
// The beam: its thickness, its depth across the page, and how far it runs past the posts at each end.
const BEAM = Object.freeze({ thickness: 14, depth: 22, endPast: 8 });
// The vertical post carrying each platform on its beam end (square footprint).
const POST = Object.freeze({ size: 12, height: 44 });
// The square fulcrum pillar, never shorter than minHeight; it rises until the lower platform clears the plinth.
const PILLAR = Object.freeze({ size: 30, minHeight: 72 });
// The plinth under the pillar: its depth and shortest length.
const PLINTH = Object.freeze({ depth: 56, minLength: 96 });
// Page clearance between a platform and the pillar beside it or the plinth below it.
const CLEARANCE = 12;
// How far a contact shadow reaches past the footprint of what stands on a floor, plinth or platform.
const CONTACT = 3;
// Isometric slope of a face edge along u or v.
const SLOPE = 1 / Math.sqrt(3);
// Room around the balance for the lit rims on its silhouette.
const MARGIN = 2;

const radians = (degrees) => (degrees * Math.PI) / 180;

// The beam's tilt in degrees, positive when the left side is heavier and its end drops.
function beamTilt(difference) {
  return Math.sign(difference) * Math.min(BALANCE_TILT.maxDegrees, Math.abs(difference) * BALANCE_TILT.degreesPerPoint);
}

export function layoutBalance(p, measureText, options, localize = englishLabels) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    padX = evenCeil(geometry.padding * 0.5),
    padY = evenCeil(geometry.padding * 0.25),
    wrap = (value, style) => wrapLines(value, { style, maxWidth: BLOCK.labelWidth, wordCap: BLOCK.labelCap, measureText }),
    totals = [p.left, p.right].map((side) => sumAmounts(side.traits.map((trait) => trait.value))),
    format = amountFormatter([...totals, ...[p.left, p.right].flatMap((side) => side.traits.map((trait) => trait.value))], undefined, localize.language),
    difference = sumAmounts([totals[0], -totals[1]]),
    verdict = difference === 0
      ? [wrap(localize("Evenly balanced"), text.title), wrap(localize("{0} points each", [format(totals[0])]), text.description)]
      : [wrap(difference > 0 ? p.left.name : p.right.name, text.title), wrap(localize(Math.abs(difference) === 1 ? "Heavier by {0} point" : "Heavier by {0} points", [format(Math.abs(difference))]), text.description)],
    sides = [p.left, p.right].map((side, index) => ({
      name: [wrap(side.name, text.title)],
      total: [wrap(format(totals[index]), text.title)],
      traits: side.traits.map((trait) => ({ value: trait.value, label: [wrap(trait.label, text.description)], weight: [wrap(format(trait.value), text.title)] })),
    })),
    stackHeight = (lines) => lines.reduce((sum, textLines) => sum + textLines.height, 0) + text.gap * (lines.length - 1),
    stackWidth = (lines) => Math.max(...lines.map((textLines) => textLines.width)),
    labels = sides.flatMap((side) => [side.name, ...side.traits.map((trait) => trait.label)]),
    figures = sides.flatMap((side) => [side.total, ...side.traits.map((trait) => trait.weight)]),
    length = evenCeil(Math.max(...labels.map(stackWidth)) + padX * 2),
    depth = evenCeil(Math.max(BLOCK.minDepth, ...figures.map((figure) => stackWidth(figure) + padX * 2))),
    unit = Math.max(...sides.flatMap((side) => side.traits.map((trait) => (Math.max(stackHeight(trait.label), stackHeight(trait.weight)) + padY * 2) / trait.value))),
    platformThickness = evenCeil(Math.max(...sides.flatMap((side) => [stackHeight(side.name), stackHeight(side.total)])) + padY * 2),
    plinthLength = evenCeil(Math.max(PLINTH.minLength, stackWidth(verdict) + padX * 2)),
    plinthThickness = evenCeil(stackHeight(verdict) + padY * 2),
    tilt = radians(beamTilt(difference)),
    // A platform spans its footprint's length plus depth across the page; the beam runs across the page, so its tilt
    // is an on-page angle, and each platform's inner page edge must clear the pillar's outer page edge.
    platformSpan = length + depth + PLATFORM.rim * 4,
    reach = PILLAR.size + CLEARANCE + platformSpan / 2,
    arm = evenCeil((reach + BEAM.thickness * Math.sin(Math.abs(tilt))) / Math.cos(tilt)),
    // The lower platform's front corner must still sit above the plinth's back corner on the page.
    pillarHeight = evenCeil(Math.max(
      PILLAR.minHeight,
      (platformSpan + plinthLength + PLINTH.depth) / 2 * SLOPE + arm * Math.sin(Math.abs(tilt)) - BEAM.thickness * Math.cos(tilt) - POST.height + CLEARANCE,
    )),
    model = { sides, verdict, gap: text.gap, stackHeight, length, depth, unit, platformThickness, plinthLength, plinthThickness, pillarHeight, tilt, arm },
    unitScale = { unitX: 1, unitY: SLOPE, unitZ: 1 },
    draft = placeBalance(model, isometricProjection({ x: 0, y: 0, ...unitScale })),
    points = draft.parts.flatMap((part) => (part.shadow ? part.shadow.points : [part.faces.top, ...(part.faces.sides ?? [part.faces.left, part.faces.right]).map((side) => side.points ?? side)].flat())),
    minX = Math.min(...points.map(([x]) => x)),
    minY = Math.min(...points.map(([, y]) => y)),
    maxX = Math.max(...points.map(([x]) => x)),
    maxY = Math.max(...points.map(([, y]) => y));
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    ...placeBalance(model, isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unitScale })),
  };
}

const square = (u, v, du, dv) => [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];

// A page-level step of one pixel across the page (along) or one unit of depth into it (across), as [u, v] offsets.
const acrossPage = (along, across) => [(along + across) / 2, (across - along) / 2];

// Every solid and the shadow under it in paint order: plinth and pillar, the beam tilted in the page's plane about the
// pillar top, then each side's post, platform and blocks. The sides never cross the plinth or pillar on the page, and
// each part is painted after everything it rests on.
function placeBalance(m, project) {
  const cos = Math.cos(m.tilt),
    sin = Math.sin(m.tilt),
    t = BEAM.thickness,
    beamZ = m.plinthThickness + m.pillarHeight,
    beamPoint = (along, across, up) => project([...acrossPage(along * cos - up * sin, across), beamZ + along * sin + up * cos]),
    half = m.arm + POST.size / 2 + BEAM.endPast,
    [back, front] = [-BEAM.depth / 2, BEAM.depth / 2],
    corners = (across, up) => [[-half, across, up], [half, across, up]],
    // An axis-aligned box; its front face (facing +v) may carry text along u, its end face (facing +u) text along -v,
    // each a stack of wrapped lines centered on the face.
    box = ([u, v, z], [du, dv, dz], paint, front, end) => {
      const centered = (lines, span, start, direction) => lines && {
        transform: uprightFaceTransform(project, start, direction),
        x: roundCoordinate(span / 2),
        lines: lines.reduce((placed, textLines) => [...placed, { textLines, y: placed.length ? placed.at(-1).y + placed.at(-1).textLines.height + m.gap : roundCoordinate((dz - m.stackHeight(lines)) / 2) }], []),
      };
      return {
        paint,
        faces: boxFaces(project, [u, v, z], [du, dv, dz]),
        labels: { left: centered(front, du, [u, v + dv, z + dz], [1, 0]), right: centered(end, dv, [u + du, v + dv, z + dz], [0, -1]) },
      };
    },
    shadow = (kind, points) => ({ shadow: { kind, points } }),
    plinthFootprint = square(-m.plinthLength / 2, -PLINTH.depth / 2, m.plinthLength, PLINTH.depth),
    beam = {
      paint: { tone: "neutral" },
      faces: {
        top: [...corners(back, t), ...corners(front, t).reverse()].map((point) => beamPoint(...point)),
        sides: [{ facing: "left", points: [...corners(front, 0), ...corners(front, t).reverse()].map((point) => beamPoint(...point)) }],
      },
      labels: {},
    },
    sides = m.sides.map((side, index) => {
      const along = index === 0 ? -m.arm : m.arm,
        [postU, postV] = acrossPage(along * cos - t * sin, 0),
        postZ = beamZ + along * sin + t * cos,
        platformZ = postZ + POST.height,
        [blockU, blockV] = [postU - m.length / 2, postV - m.depth / 2],
        levels = side.traits.reduce((tops, trait) => [...tops, tops.at(-1) + trait.value * m.unit], [platformZ + m.platformThickness]);
      return [
        box([postU - POST.size / 2, postV - POST.size / 2, postZ], [POST.size, POST.size, POST.height], { tone: "neutral" }),
        box([blockU - PLATFORM.rim, blockV - PLATFORM.rim, platformZ], [m.length + PLATFORM.rim * 2, m.depth + PLATFORM.rim * 2, m.platformThickness], { side: index, tint: PLATFORM.tint }, side.name, side.total),
        shadow("contact", contactShadow(project, square(blockU, blockV, m.length, m.depth), levels[0], CONTACT)),
        ...side.traits.map((trait, level) =>
          box([blockU, blockV, levels[level]], [m.length, m.depth, trait.value * m.unit], { side: index, tint: BLOCK.tints[level % BLOCK.tints.length] }, trait.label, trait.weight),
        ),
      ];
    });
  return {
    parts: [
      shadow("cast", castShadow(project, plinthFootprint, 0, m.plinthThickness)),
      shadow("contact", contactShadow(project, plinthFootprint, 0, CONTACT)),
      box([-m.plinthLength / 2, -PLINTH.depth / 2, 0], [m.plinthLength, PLINTH.depth, m.plinthThickness], { tone: "neutral" }, m.verdict),
      shadow("contact", contactShadow(project, square(-PILLAR.size / 2, -PILLAR.size / 2, PILLAR.size, PILLAR.size), m.plinthThickness, CONTACT)),
      box([-PILLAR.size / 2, -PILLAR.size / 2, m.plinthThickness], [PILLAR.size, PILLAR.size, m.pillarHeight], { tone: "neutral" }),
      beam,
      ...sides.flat(),
    ],
  };
}

function FaceText({ text }) {
  return <g transform={text.transform}>
    {text.lines.map((line, index) => <TextLines key={index} textLines={line.textLines} x={text.x} y={line.y} anchor="middle" />)}
  </g>;
}

export function BalanceBody({ layout, options }) {
  const theme = useTheme(),
    colors = itemColors(2, { colors: "palette", palette: options.palette || theme.colors.palette }),
    treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } },
    base = (paint) => (paint.tone === "neutral" ? theme.colors.rule : mixHex(colors[paint.side], theme.colors.surface, paint.tint));
  return (
    <g>
      {layout.parts.map((part, index) => part.shadow
        ? <SolidShadow key={index} kind={part.shadow.kind} points={part.shadow.points} />
        : <StyleSolid
            key={index}
            faces={part.faces}
            color={base(part.paint)}
            treatment={treatment}
            labels={Object.fromEntries(Object.entries(part.labels).filter(([, text]) => text).map(([facing, text]) => [facing, <FaceText text={text} />]))}
          />)}
    </g>
  );
}
