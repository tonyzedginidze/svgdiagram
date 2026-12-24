import React from "react";
import {
  englishLabels,
  LegendItem, SolidShadow, StyleSolid, Surface, TitleBlock, accentShade, anyBoxesOverlap, castShadow, cylinderFaces, evenCeil, floorCirclePoint, isometricProjection,
  measureLegendItem, mixHex, placeRadialLabel, ringSectorFaces, roundCoordinate, seriesColors, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A gently tilted view: a floor circle of radius R spans R page px either side and SQUASH × R above and below.
const SQUASH = 0.6;
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * SQUASH, unitZ: 1 });
// Ring cells run from the hub's radius to outer, in grid units; ringGap separates ghost rings, and seam is the gap
// between sectors at the band's middle radius (equal angles, so it widens toward the rim like a wheel's spokes).
const WHEEL = Object.freeze({ hub: 34, outer: 176, ringGap: 3, seam: 8 });
// How tall a sector's scored block stands above the disc, and how far its color moves toward the theme's surface.
const TILE = Object.freeze({ height: 10, pastel: 0.08 });
// The grooves between scored cells: a shaded cut and a lit lip just outside it, offset by lip grid units.
const GROOVE = Object.freeze({ width: 1.5, opacity: 0.45, lip: 1.4, lipOpacity: 0.7 });
// The thick disc under the cells: its thickness and its margin past the outermost ring.
const DISC = Object.freeze({ height: 18, margin: 10 });
// The hub's raised cap: inset from the first ring and standing this much taller than a scored cell.
const HUB = Object.freeze({ inset: 6, rise: 6 });
// The stroke of a target cell's outline, and how finely cell outlines follow their arcs (degrees per point).
const TARGET = Object.freeze({ width: 2.5 });
const ARC_STEP = 4;
// Wrap width of a sector's label and value line, how far one long word may widen it, and the label push step.
const LABEL = Object.freeze({ maxWidth: 120, pushStep: 4, maxPush: 240 });
// Key items below the wheel: wrap width of each and the gap above the row.
const KEY = Object.freeze({ maxWidth: 200 });
const SCALE_NOTE = (max, localize) => localize("One ring per point, 0 at the hub to {0} at the rim", [max]);
// Page y times this maps the disc's projected ellipses back to circles, where radial label placement works.
const ROUND = 1 / SQUASH;
// Spacing of the stacked discs that stand in for the wheel's silhouette in that circular space.
const DISC_STEP = 3;

const degrees = (radians) => (radians * 180) / Math.PI;

// A cell's floor outline: its outer arc then its inner arc back.
const cellOutline = (inner, outer, startAngle, endAngle) => [...floorArc(outer, startAngle, endAngle), ...floorArc(inner, startAngle, endAngle).reverse()];

// Every sector's angles and its rings' radii: one raised block over the scored rings (one solid per sector keeps the
// markup within budget; grooves mark each cell), flat ghost cells beyond the score, and the target cell's ring.
function wheelSectors(segments, scoreMax) {
  const span = 360 / segments.length, pitch = (WHEEL.outer - WHEEL.hub) / scoreMax;
  const trim = degrees(WHEEL.seam / 2 / ((WHEEL.hub + WHEEL.outer) / 2));
  const ring = (index) => ({ inner: WHEEL.hub + index * pitch + WHEEL.ringGap / 2, outer: WHEEL.hub + (index + 1) * pitch - WHEEL.ringGap / 2 });
  return segments.map((segment, index) => {
    const startAngle = index * span - span / 2 + trim, endAngle = (index + 1) * span - span / 2 - trim, middle = index * span;
    const block = segment.value > 0 ? { inner: ring(0).inner, outer: ring(segment.value - 1).outer } : null;
    return {
      index, startAngle, endAngle, block,
      nearness: -Math.cos((middle * Math.PI) / 180),
      grooves: Array.from({ length: Math.max(0, segment.value - 1) }, (_, at) => WHEEL.hub + (at + 1) * pitch),
      ghosts: Array.from({ length: scoreMax - segment.value }, (_, at) => ({ ring: segment.value + at, ...ring(segment.value + at) })),
      target: segment.target === undefined ? null : { scored: segment.target <= segment.value, ...ring(segment.target - 1) },
    };
  });
}

// An arc of floor points at radius from startAngle to endAngle, sampled every ARC_STEP degrees.
function floorArc(radius, startAngle, endAngle) {
  const steps = Math.max(2, Math.ceil((endAngle - startAngle) / ARC_STEP));
  return Array.from({ length: steps + 1 }, (_, index) => floorCirclePoint([0, 0], radius, startAngle + ((endAngle - startAngle) * index) / steps));
}

export function layoutWheelRingCells({ segments, scoreMax, currentLabel, targetLabel }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), text = styleText(options), pad = geometry.padding, gap = geometry.gap;
  const hasTargets = segments.some((segment) => segment.target !== undefined);
  const blocks = segments.map((segment) => wrapTitleBlock({
    title: segment.label,
    description: `${segment.value}/${scoreMax}${hasTargets ? ` · ${targetLabel} ${segment.target}` : ""}`,
  }, { maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: Infinity, measureText, style: text }));
  const keys = [
    { kind: "current", item: measureLegendItem({ label: currentLabel }, { maxWidth: KEY.maxWidth, wordCap: Infinity, measureText }) },
    ...(hasTargets ? [{ kind: "target", item: measureLegendItem({ label: targetLabel }, { shape: "line", maxWidth: KEY.maxWidth, wordCap: Infinity, measureText }) }] : []),
    { kind: "scale", item: measureLegendItem({ label: SCALE_NOTE(scoreMax, localize) }, { maxWidth: KEY.maxWidth * 1.6, measureText }) },
  ];
  const sectors = wheelSectors(segments, scoreMax);
  const discRadius = WHEEL.outer + DISC.margin;

  // The wheel's parts and its labels under one projection, the labels pushed out together until none touch.
  function arrange(project) {
    const [cx, cy] = project([0, 0, 0]);
    const rise = TILE.height + HUB.rise;
    const discs = Array.from({ length: Math.ceil(((DISC.height + rise) * ROUND) / DISC_STEP) + 1 }, (_, index) => ({
      x: cx, y: Math.min(cy + DISC.height, cy - rise + (index * DISC_STEP) / ROUND) * ROUND, radius: discRadius + gap / 2,
    }));
    let placed;
    for (let push = 0; ; push += LABEL.pushStep) {
      if (push > LABEL.maxPush) throw new Error("Wheel labels could not be spread apart");
      placed = segments.map((_, index) => {
        const middle = index * (360 / segments.length), block = blocks[index];
        const [x, y] = project([...floorCirclePoint([0, 0], discRadius + push, middle), 0]);
        const box = placeRadialLabel({ x, y: y * ROUND, angle: middle, offset: 0, width: block.width, height: block.height * ROUND, discs });
        return { anchor: box.anchor, textX: box.textX, left: box.left, right: box.right, top: roundCoordinate(box.top / ROUND), bottom: roundCoordinate(box.top / ROUND + block.height) };
      });
      if (!anyBoxesOverlap(placed, gap / 2)) break;
    }
    const disc = cylinderFaces(project, [0, 0, -DISC.height], discRadius, DISC.height);
    const points = [...disc.top, ...disc.sides.flatMap((side) => side.points), project([0, 0, rise])];
    return {
      disc, labels: placed,
      bounds: {
        left: Math.min(...points.map(([x]) => x), ...placed.map((box) => box.left)),
        right: Math.max(...points.map(([x]) => x), ...placed.map((box) => box.right)),
        top: Math.min(...points.map(([, y]) => y), ...placed.map((box) => box.top)),
        bottom: Math.max(...points.map(([, y]) => y), ...placed.map((box) => box.bottom)),
      },
    };
  }

  const sketch = arrange(isometricProjection({ x: 0, y: 0, ...VIEW }));
  const keyWidth = keys.reduce((sum, key) => sum + key.item.width, 0) + gap * 2 * (keys.length - 1);
  const keyHeight = Math.max(...keys.map((key) => key.item.height));
  const wheelWidth = sketch.bounds.right - sketch.bounds.left;
  const width = evenCeil(Math.max(wheelWidth, keyWidth) + pad * 2);
  // Whole-pixel offsets move every projected point exactly, so the arrangement found in the sketch holds in place.
  const project = isometricProjection({ x: Math.ceil((width - wheelWidth) / 2 - sketch.bounds.left), y: Math.ceil(pad - sketch.bounds.top), ...VIEW });
  const scene = arrange(project);
  const keyTop = roundCoordinate(scene.bounds.bottom + gap * 1.5);
  let keyX = roundCoordinate((width - keyWidth) / 2);
  const keyItems = keys.map((key) => {
    const placedKey = { ...key, x: keyX, y: keyTop };
    keyX = roundCoordinate(keyX + key.item.width + gap * 2);
    return placedKey;
  });

  const floor = (points, z) => points.map(([u, v]) => project([u, v, z]));
  const samepoint = (a, b) => a[0] === b[0] && a[1] === b[1];
  return {
    width, height: evenCeil(keyTop + keyHeight + pad),
    disc: scene.disc,
    hub: cylinderFaces(project, [0, 0, 0], WHEEL.hub - HUB.inset, TILE.height + HUB.rise),
    ghosts: sectors.flatMap((sector) => sector.ghosts.map((ghost) => ({ sector: sector.index, points: floor(cellOutline(ghost.inner, ghost.outer, sector.startAngle, sector.endAngle), 0) }))),
    ghostTargets: sectors.filter((sector) => sector.target && !sector.target.scored).map((sector) => ({ sector: sector.index, points: floor(cellOutline(sector.target.inner, sector.target.outer, sector.startAngle, sector.endAngle), 0) })),
    shadows: sectors.filter((sector) => sector.block).map((sector) => castShadow(project, cellOutline(sector.block.inner, sector.block.outer, sector.startAngle, sector.endAngle), 0, TILE.height)),
    blocks: [...sectors].filter((sector) => sector.block).sort((a, b) => a.nearness - b.nearness).map((sector) => {
      const faces = ringSectorFaces(project, [0, 0, 0], sector.block.inner, sector.block.outer, sector.startAngle, sector.endAngle, TILE.height);
      // Each groove continues down every radial end the viewer sees.
      const cuts = [sector.startAngle, sector.endAngle].filter((angle) => {
        const foot = project([...floorCirclePoint([0, 0], sector.block.inner, angle), 0]);
        return faces.sides.some((side) => samepoint(side.points[0], foot));
      });
      return {
        sector: sector.index, behindHub: sector.nearness < 0, faces,
        grooves: sector.grooves.map((radius) => ({
          cut: floor(floorArc(radius, sector.startAngle, sector.endAngle), TILE.height),
          lip: floor(floorArc(radius + GROOVE.lip, sector.startAngle, sector.endAngle), TILE.height),
          ends: cuts.map((angle) => [0, TILE.height].map((z) => project([...floorCirclePoint([0, 0], radius, angle), z]))),
        })),
        target: sector.target && sector.target.scored ? floor(cellOutline(sector.target.inner, sector.target.outer, sector.startAngle, sector.endAngle), TILE.height) : null,
      };
    }),
    labels: scene.labels.map((box, index) => ({ ...box, titleBlock: blocks[index] })),
    keys: keyItems,
  };
}

export function WheelRingCellsBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.labels.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const outline = (points, sector) => <polygon points={points.join(" ")} fill="none" stroke={accentShade(tones[sector], theme)} strokeWidth={TARGET.width} strokeLinejoin="round" />;
  const line = (points, color, width, opacity) => <polyline points={points.join(" ")} fill="none" stroke={color} strokeWidth={width} strokeOpacity={opacity} strokeLinecap="round" />;
  const blockOf = (block) => <g key={block.sector}>
    <StyleSolid faces={block.faces} color={mixHex(tones[block.sector], theme.colors.surface, TILE.pastel)} treatment={paint} />
    {block.grooves.map((groove, index) => <g key={index}>
      {line(groove.lip, theme.colors.surface, GROOVE.width, GROOVE.lipOpacity)}
      {line(groove.cut, accentShade(tones[block.sector], theme), GROOVE.width, GROOVE.opacity)}
      {groove.ends.map((end, at) => <g key={at}>{line(end, accentShade(tones[block.sector], theme), GROOVE.width, GROOVE.opacity)}</g>)}
    </g>)}
    {block.target && outline(block.target, block.sector)}
  </g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.disc} color={theme.colors.edge} treatment={paint} />
    {layout.ghosts.map((ghost, index) => <polygon key={index} points={ghost.points.join(" ")} fill={theme.colors.surface} stroke={theme.colors.line} strokeWidth={1} strokeLinejoin="round" />)}
    {layout.ghostTargets.map((ghost) => <g key={ghost.sector}>{outline(ghost.points, ghost.sector)}</g>)}
    {layout.shadows.map((points, index) => <SolidShadow key={index} kind="cast" points={points} />)}
    {layout.blocks.filter((block) => block.behindHub).map(blockOf)}
    <StyleSolid faces={layout.hub} color={theme.colors.surface} treatment={paint} />
    {layout.blocks.filter((block) => !block.behindHub).map(blockOf)}
    {layout.labels.map((label, index) => <TitleBlock key={index} titleBlock={label.titleBlock} x={label.textX} y={label.top} anchor={label.anchor} />)}
    {layout.keys.map((key) => <LegendItem key={key.kind} legendItem={key.item} x={key.x} y={key.y}
      color={key.kind === "scale" ? theme.colors.surface : key.kind === "target" ? theme.colors.strong : theme.colors.muted} swatchBorder={key.kind === "scale"} />)}
  </g>;
}
