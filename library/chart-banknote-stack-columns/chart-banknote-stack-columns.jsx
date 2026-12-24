import React from "react";
import {
  englishLabels,
  Pill, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, evenCeil, flatFaceTransform, isometricProjection, measureLines,
  measurePill, mixHex, prismFaceFills, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// One grid unit per pixel across the page and up; the stacks stand corner-on so both a long and a short side show.
const VIEW = Object.freeze({ unitX: 1, unitZ: 1 });
// A bundle is a banknote's length along u and width along v, one unit of the amount thick; its front shows the paper
// layers as edge lines, and a paper strap of strap width wraps it across the middle.
const BUNDLE = Object.freeze({ length: 96, depth: 42, thickness: 8, layers: 3, strap: 18 });
// How far each column color moves toward the card surface, how dark the paper edges are, and how much color the strap's
// front and top take.
const PAINT = Object.freeze({ pastel: 0.1, edgeLine: 0.26, strapFront: 0.24, strapTop: 0.1, seal: 0.45, keyNeutral: 0.4 });
// Each bundle in a stack sits a few grid units off the one below, cycling through these [u, v] shifts, so the stack reads
// as hand-piled cash; shifts never change a bundle's height.
const SHIFTS = Object.freeze([[0, 0], [3, -1], [-1, 2], [2, 2], [-2, 0], [1, -2], [-3, 1], [2, 0], [0, 2], [-2, -2], [3, 1], [-1, -1]]);
// Stack centers sit pitch px apart along the floor; their contact shadows spread this far past the footprint.
const STACK = Object.freeze({ pitch: 172, shadowSpread: 4 });
// The top bill's printed frame sits inset from its edges, broken by the strap, with a round seal in each half.
const BILL = Object.freeze({ inset: 5, strapGap: 4, sealAt: 0.2, sealRadius: 8, sealRing: 3.5, rule: 1 });
// Labels and descriptions start floorGap below the floor and wrap to width; the amount pill floats pillGap above its stack.
const LABEL = Object.freeze({ floorGap: 16, width: 150, wordCap: 350, pillGap: 10, descriptionGap: 4 });
// The key bundle sits above the chart, its value textGap to its right, rowGap above the tallest pill.
const KEY = Object.freeze({ textGap: 10, rowGap: 18 });

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

// The parts of one bundle of the given thickness at the origin: its three faces, the paper edge lines on its long front
// and short end, and the strap where it crosses the front and the top.
function bundleShape(project, thickness) {
  const { length, depth } = BUNDLE;
  const strapStart = (length - BUNDLE.strap) / 2, strapEnd = strapStart + BUNDLE.strap;
  const layerHeights = Array.from({ length: BUNDLE.layers - 1 }, (_, layer) => (layer + 1) * BUNDLE.thickness / BUNDLE.layers).filter((z) => z < thickness);
  const segment = (from, to) => `M${project(from).join(" ")}L${project(to).join(" ")}`;
  return {
    faces: boxFaces(project, [0, 0, 0], [length, depth, thickness]),
    frontLines: layerHeights.map((z) => segment([0, depth, z], [length, depth, z])).join(""),
    endLines: layerHeights.map((z) => segment([length, 0, z], [length, depth, z])).join(""),
    strapFront: [[strapStart, depth, 0], [strapEnd, depth, 0], [strapEnd, depth, thickness], [strapStart, depth, thickness]].map(project),
    strapTop: [[strapStart, 0, thickness], [strapEnd, 0, thickness], [strapEnd, depth, thickness], [strapStart, depth, thickness]].map(project),
  };
}

const bundleCorners = ({ origin: [u, v, z], thickness }) => [0, BUNDLE.length].flatMap((du) => [0, BUNDLE.depth].flatMap((dv) => [0, thickness].map((dz) => [u + du, v + dv, z + dz])));

export function layoutBanknoteStacks({ bars, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(bars.map((bar) => bar.value), { prefix, suffix }, localize.language);
  const draft = isometricProjection({ x: 0, y: 0, ...VIEW });
  const columnText = bars.map((bar) => ({
    pill: measurePill(format(bar.value), { measureText }),
    label: wrapLines(bar.label, { style: style.title, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText }),
    description: wrapLines(bar.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText }),
  }));
  const pitch = Math.max(STACK.pitch, ...columnText.map(({ pill, label, description }) => Math.max(pill.width, label.width, description.width) + LABEL.floorGap));
  const step = pitch / (2 * VIEW.unitX);

  const columns = bars.map((bar, index) => {
    const whole = Math.floor(bar.value), fraction = bar.value - whole;
    const base = [index * step, -index * step];
    const placed = (level, thickness) => {
      const [du, dv] = SHIFTS[(level + index * 5) % SHIFTS.length];
      return { origin: [base[0] + du, base[1] + dv, level * BUNDLE.thickness], thickness };
    };
    const bundles = Array.from({ length: whole }, (_, level) => placed(level, BUNDLE.thickness));
    if (fraction > 0) bundles.push(placed(whole, fraction * BUNDLE.thickness));
    const corners = bundles.flatMap(bundleCorners).map(draft);
    const [centerX] = draft([base[0] + BUNDLE.length / 2, base[1] + BUNDLE.depth / 2, 0]);
    const { pill, label, description } = columnText[index];
    const pillTop = Math.min(...corners.map(([, y]) => y)) - LABEL.pillGap - pill.height;
    const footprint = [[0, 0], [BUNDLE.length, 0], [BUNDLE.length, BUNDLE.depth], [0, BUNDLE.depth]].map(([u, v]) => [base[0] + u, base[1] + v]);
    const textHalf = Math.max(label.width, description.width, pill.width) / 2;
    return { index, bundles, corners, centerX, pill, pillTop, label, description, footprint, textHalf, fraction };
  });

  const shadowSpread = STACK.shadowSpread + Math.max(...SHIFTS.flat().map(Math.abs));
  const draftShadows = columns.map((column) => contactShadow(draft, column.footprint, 0, shadowSpread));
  const drawnX = columns.flatMap((column, index) => [...column.corners, ...draftShadows[index]].map(([x]) => x));
  const minX = Math.min(...drawnX, ...columns.map((column) => column.centerX - column.textHalf));
  const maxX = Math.max(...drawnX, ...columns.map((column) => column.centerX + column.textHalf));
  const minY = Math.min(...columns.map((column) => column.pillTop));
  const floorBottom = Math.max(...draftShadows.flat().map(([, y]) => y), ...columns.flatMap((column) => column.corners.map(([, y]) => y)));

  const keyHeight = roundCoordinate((BUNDLE.length + BUNDLE.depth) * draft([0, 1, 0])[1] + BUNDLE.thickness * VIEW.unitZ);
  const keyText = measureLines([`= ${format(1)}`], { style: TYPE_SCALE.bodyStrong, measureText });
  const keyAt = [roundCoordinate(padding + BUNDLE.depth * VIEW.unitX), roundCoordinate(padding + BUNDLE.thickness * VIEW.unitZ)];
  const keyTextX = roundCoordinate(padding + (BUNDLE.length + BUNDLE.depth) * VIEW.unitX + KEY.textGap);
  const keyTextY = roundCoordinate(padding + (keyHeight - keyText.height) / 2);

  const keyBillTransform = flatFaceTransform(isometricProjection({ x: keyAt[0], y: keyAt[1], ...VIEW }), [0, 0, BUNDLE.thickness]);
  const dx = padding - minX, dy = padding + keyHeight + KEY.rowGap - minY;
  const project = isometricProjection({ x: dx, y: dy, ...VIEW });
  const labelTop = roundCoordinate(dy + floorBottom + LABEL.floorGap);
  const stacks = columns.map((column) => {
    const top = column.bundles.at(-1);
    const centerX = roundCoordinate(dx + column.centerX);
    return {
      index: column.index,
      bundles: column.bundles.slice(0, column.bundles.length - (column.fraction > 0 ? 1 : 0)).map((bundle) => project(bundle.origin)),
      partial: column.fraction > 0 && { at: project(top.origin), shape: bundleShape(draft, top.thickness) },
      billTransform: flatFaceTransform(project, [top.origin[0], top.origin[1], top.origin[2] + top.thickness]),
      shadow: contactShadow(project, column.footprint, 0, shadowSpread),
      pill: column.pill, pillX: roundCoordinate(centerX - column.pill.width / 2), pillY: roundCoordinate(dy + column.pillTop),
      centerX, label: column.label, labelY: labelTop, description: column.description, descriptionY: labelTop + column.label.height + LABEL.descriptionGap,
    };
  });
  const bottom = Math.max(...stacks.map((stack) => stack.descriptionY + stack.description.height));
  return {
    width: evenCeil(Math.max(dx + maxX, keyTextX + keyText.width) + padding), height: evenCeil(bottom + padding),
    bundle: bundleShape(draft, BUNDLE.thickness), stacks,
    key: { at: keyAt, text: keyText, textX: keyTextX, textY: keyTextY, billTransform: keyBillTransform },
  };
}

function BundleParts({ shape, fill, treatment }) {
  const theme = useTheme(), { colors } = theme, faces = prismFaceFills(fill, theme);
  return <g>
    <StyleSolid faces={shape.faces} color={fill} treatment={treatment} />
    {shape.frontLines && <path d={shape.frontLines} fill="none" stroke={mixHex(faces.left, colors.strong, PAINT.edgeLine)} strokeWidth={1} />}
    {shape.endLines && <path d={shape.endLines} fill="none" stroke={mixHex(faces.right, colors.strong, PAINT.edgeLine)} strokeWidth={1} />}
    <polygon points={pointList(shape.strapFront)} fill={mixHex(colors.surface, fill, PAINT.strapFront)} />
    <polygon points={pointList(shape.strapTop)} fill={mixHex(colors.surface, fill, PAINT.strapTop)} />
  </g>;
}

// The printed face of a stack's top bill, laid flat on its top: a frame broken by the strap and a seal in each half.
function BillFace({ fill }) {
  const theme = useTheme(), { colors } = theme, ink = mixHex(prismFaceFills(fill, theme).top, colors.strong, PAINT.edgeLine);
  const { length, depth } = BUNDLE, strapStart = (length - BUNDLE.strap) / 2;
  const halfWidth = strapStart - BILL.inset - BILL.strapGap;
  const middle = depth / 2;
  return <g fill="none" stroke={ink} strokeWidth={BILL.rule}>
    {[BILL.inset, length - BILL.inset - halfWidth].map((x) => <rect key={x} x={x} y={BILL.inset} width={halfWidth} height={depth - BILL.inset * 2} rx={2} />)}
    {[length * BILL.sealAt, length * (1 - BILL.sealAt)].map((x) => <g key={x}>
      <circle cx={x} cy={middle} r={BILL.sealRadius} fill={mixHex(fill, colors.surface, PAINT.seal)} />
      <circle cx={x} cy={middle} r={BILL.sealRing} />
    </g>)}
  </g>;
}

export function BanknoteStacksBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accents = seriesColors(layout.stacks.length, { palette: options.palette || colors.palette, theme });
  const fills = accents.map((accent) => mixHex(accent, colors.surface, PAINT.pastel));
  const keyFill = mixHex(colors.muted, colors.surface, PAINT.keyNeutral);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const bundleId = (fill) => scopedId("banknote-bundle", [fill, BUNDLE.length, BUNDLE.depth, BUNDLE.thickness]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {[...new Set([...fills, keyFill])].map((fill) => <g key={fill} id={bundleId(fill)}><BundleParts shape={layout.bundle} fill={fill} treatment={treatment} /></g>)}
    </defs>
    <use href={`#${bundleId(keyFill)}`} x={layout.key.at[0]} y={layout.key.at[1]} />
    <g transform={layout.key.billTransform}><BillFace fill={keyFill} /></g>
    <TextLines textLines={layout.key.text} x={layout.key.textX} y={layout.key.textY} textColor={colors.strong} />
    {layout.stacks.map((stack) => <SolidShadow key={stack.index} kind="contact" points={stack.shadow} />)}
    {layout.stacks.map((stack) => {
      const fill = fills[stack.index];
      return <g key={stack.index}>
        {stack.bundles.map(([x, y], level) => <use key={level} href={`#${bundleId(fill)}`} x={x} y={y} />)}
        {stack.partial && <g transform={`translate(${stack.partial.at[0]} ${stack.partial.at[1]})`}><BundleParts shape={stack.partial.shape} fill={fill} treatment={treatment} /></g>}
        <g transform={stack.billTransform}><BillFace fill={fill} /></g>
        <Pill pill={stack.pill} x={stack.pillX} y={stack.pillY} color={accents[stack.index]} />
        <TextLines textLines={stack.label} x={stack.centerX} y={stack.labelY} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={stack.description} x={stack.centerX} y={stack.descriptionY} anchor="middle" textColor={colors.muted} />
      </g>;
    })}
  </g>;
}
