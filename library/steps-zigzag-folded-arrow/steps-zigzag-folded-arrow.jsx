import React from "react";
import {
  SOLID_FACE_RADIUS, StyleShape, TYPE_SCALE, TextFitError, TextLines, TitleBlock, accentShade, boxesOverlap, evenCeil, itemColors, measureLines, mixHex,
  rampColors, roundCoordinate, roundedPolygonPath, scopedId, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// One paper strip of width px folded along level creases into a zigzag: every rising panel climbs at angle degrees from
// level for rise px, folds back over a mountain crease and drops fall px at the same angle (a fold mirrors the strip
// across its crease), then folds forward over a valley crease into the next rising panel. Each fold therefore sits
// rise - fall px above the one before, so the climb is real while the strip keeps one width.
const FOLD = Object.freeze({ angle: 58, width: 50, rise: 132, fall: 80 });
// The last rising panel climbs shaft of a rise before turning into an arrowhead whose barbs stand flare widths beyond
// each edge and whose tip lies length widths ahead of its base.
const ARROW = Object.freeze({ shaft: 0.84, flare: 0.42, length: 0.95 });
// The folded-back panels face away from the shared light from the upper left: their fill is shaded fold toward the dark
// role, darkened a further crease at the mountain crease and fading toward the valley. Each rising panel casts a shadow
// cast px wide onto the panel folded behind it, and shades valley px of its own foot where the paper turns into the fold.
const SHADE = Object.freeze({ fold: 0.34, crease: 0.2, cast: 10, castOpacity: 0.16, valley: 12, valleyOpacity: 0.14, faintest: 0.5 });
// The lit rim along each mountain crease.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
// The two-digit step number above each fold peak (and above the arrow's tip), gap px clear of it.
const NUMBER = Object.freeze({ style: TYPE_SCALE.display, gap: 6 });
// The optional date set along the rising panel, pad px clear of the panel's full-width run and its edges.
const DATE = Object.freeze({ style: TYPE_SCALE.smallStrong, pad: 8 });
// Each step's title and description wrapped to width px, gap px above its number or below its valley crease, kept
// clearance px from the paper, numbers and other blocks; a blocked block slides step px at a time, at most slide pitches.
const BLOCK = Object.freeze({ width: 176, gap: 10, clearance: 10, step: 2, slide: 2 });
// Ink clearance at the body's outer edges.
const EDGE = 2;

const RADIANS = FOLD.angle * Math.PI / 180;
const SIN = Math.sin(RADIANS), COS = Math.cos(RADIANS), TAN = Math.tan(RADIANS);
// Along the strip (up and right) and across it (right and down).
const ALONG = [COS, -SIN], ACROSS = [SIN, COS];
// The level length of a crease: the width cut obliquely.
const CREASE = FOLD.width / SIN;

const add = ([x, y], [dx, dy], scale = 1) => [x + dx * scale, y + dy * scale];
const rounded = (points) => points.map((point) => point.map(roundCoordinate));
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const numberText = (index) => String(index + 1).padStart(2, "0");

function projectRange(points, axis) {
  const values = points.map(([x, y]) => x * axis[0] + y * axis[1]);
  return [Math.min(...values), Math.max(...values)];
}

// Whether a convex polygon comes within gap px of a box, by separating axes.
function convexNearBox(points, box, gap) {
  const corners = [[box.left - gap, box.top - gap], [box.right + gap, box.top - gap], [box.right + gap, box.bottom + gap], [box.left - gap, box.bottom + gap]];
  const axes = [[1, 0], [0, 1], ...points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    return [next[1] - point[1], point[0] - next[0]];
  })];
  return axes.every((axis) => {
    const [polyMin, polyMax] = projectRange(points, axis), [boxMin, boxMax] = projectRange(corners, axis);
    return polyMin < boxMax && boxMin < polyMax;
  });
}

// The paper: one rising panel per step, a folded-back panel between consecutive rising panels, and the last rising
// panel's shaft and arrowhead. Coordinates start at the first panel's foot and climb into negative y.
function foldPaper(count) {
  const run = (FOLD.rise + FOLD.fall) / TAN, climb = FOLD.rise - FOLD.fall;
  return Array.from({ length: count }, (_, index) => {
    const footLeft = [index * run, -index * climb], footRight = add(footLeft, [CREASE, 0]);
    const footCenter = add(footLeft, [CREASE / 2, 0]);
    // Along the strip, the full-width run starts where the oblique foot crease ends.
    const fullFrom = CREASE * COS / 2;
    if (index < count - 1) {
      const lift = [FOLD.rise / TAN, -FOLD.rise];
      const peakLeft = add(footLeft, lift), peakRight = add(footRight, lift);
      const drop = [FOLD.fall / TAN, FOLD.fall];
      return {
        rising: [footLeft, footRight, peakRight, peakLeft],
        folded: [peakLeft, peakRight, add(peakRight, drop), add(peakLeft, drop)],
        crease: [peakLeft, peakRight],
        foot: footLeft[1], peak: peakLeft[1],
        numberAt: [peakLeft[0] + CREASE / 2, peakLeft[1]],
        dateRun: [fullFrom, FOLD.rise / SIN - fullFrom],
        footCenter,
      };
    }
    const baseCenter = add(footCenter, ALONG, ARROW.shaft * FOLD.rise / SIN);
    const half = FOLD.width / 2, barb = half + ARROW.flare * FOLD.width;
    const baseLeft = add(baseCenter, ACROSS, -half), baseRight = add(baseCenter, ACROSS, half);
    const barbLeft = add(baseCenter, ACROSS, -barb), barbRight = add(baseCenter, ACROSS, barb);
    const tip = add(baseCenter, ALONG, ARROW.length * FOLD.width);
    return {
      rising: [footLeft, footRight, baseRight, barbRight, tip, barbLeft, baseLeft],
      parts: [[footLeft, footRight, baseRight, baseLeft], [barbLeft, barbRight, tip]],
      foot: footLeft[1],
      numberAt: tip,
      dateRun: [fullFrom, ARROW.shaft * FOLD.rise / SIN],
      footCenter,
    };
  });
}

function boxAt(left, top, width, height) {
  return { left, top, right: left + width, bottom: top + height };
}

export function layoutZigzagFoldedArrow(parameters, measureText, options = {}) {
  const { steps } = parameters;
  const geometry = styleGeometry(options), typography = styleText(options);
  const clearance = BLOCK.clearance + geometry.spacing * 3, gap = BLOCK.gap + geometry.spacing * 3;
  const panels = foldPaper(steps.length);
  const run = (FOLD.rise + FOLD.fall) / TAN;

  const numbers = panels.map((panel, index) => {
    const text = measureLines([numberText(index)], { style: NUMBER.style, measureText });
    const box = boxAt(panel.numberAt[0] - text.width / 2, panel.numberAt[1] - NUMBER.gap - text.height, text.width, text.height);
    return { text, box, center: panel.numberAt[0] };
  });

  const dates = steps.map((step, index) => {
    if (step.date === undefined) return null;
    const text = measureLines([step.date], { style: DATE.style, measureText });
    const [from, to] = panels[index].dateRun;
    if (text.width > to - from - DATE.pad * 2 || text.height > FOLD.width - DATE.pad) {
      throw new TextFitError(`steps[${index}].date "${step.date}" is too long to set along its panel; shorten it`);
    }
    return { text, at: add(panels[index].footCenter, ALONG, (from + to) / 2) };
  });

  // Paper obstacles: every panel's full outline, the arrowhead as its convex parts.
  const paper = panels.flatMap((panel) => panel.parts ?? [panel.rising, panel.folded]);
  const blocks = [];
  steps.forEach((step, index) => {
    const text = wrapTitleBlock({ title: step.label, description: step.description }, { maxWidth: BLOCK.width, measureText, style: { title: typography.title } });
    const last = index === steps.length - 1;
    const above = !last && index % 2 === 0;
    const center = above ? numbers[index].center : panels[index].footCenter[0];
    const top = above ? numbers[index].box.top - gap - text.height : panels[index].foot + gap;
    const direction = above ? -1 : 1;
    const limit = Math.ceil(BLOCK.slide * run / BLOCK.step);
    for (let shift = 0; shift <= limit; shift += 1) {
      const cx = center + direction * shift * BLOCK.step;
      const box = boxAt(cx - text.width / 2, top, text.width, text.height);
      const blocked = paper.some((points) => convexNearBox(points, box, clearance))
        || numbers.some((number) => boxesOverlap(number.box, box, clearance))
        || blocks.some((block) => boxesOverlap(block.box, box, clearance));
      if (!blocked) {
        blocks.push({ text, box, center: cx });
        return;
      }
    }
    throw new TextFitError(`steps[${index}] text does not fit beside its fold; shorten its label or description`);
  });

  const points = [...paper.flat(), ...[...numbers, ...blocks].flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]])];
  const [minX, maxX] = projectRange(points, [1, 0]), [minY, maxY] = projectRange(points, [0, 1]);
  const origin = [roundCoordinate(EDGE - minX), roundCoordinate(EDGE - minY)];

  return {
    width: evenCeil(maxX - minX + EDGE * 2),
    height: evenCeil(maxY - minY + EDGE * 2),
    origin,
    panels: panels.map((panel) => ({
      rising: rounded(panel.rising),
      folded: panel.folded && rounded(panel.folded),
      crease: panel.crease && rounded(panel.crease),
      foot: roundCoordinate(panel.foot),
      peak: panel.peak !== undefined ? roundCoordinate(panel.peak) : undefined,
    })),
    numbers: numbers.map((number) => ({ text: number.text, x: roundCoordinate(number.center), y: roundCoordinate(number.box.top) })),
    dates: dates.map((date) => date && { text: date.text, at: date.at.map(roundCoordinate) }),
    blocks: blocks.map((block) => ({ text: block.text, x: roundCoordinate(block.center), y: roundCoordinate(block.box.top) })),
  };
}

// The rising panel's foot, where the paper turns out of the valley fold: a shade fading up from the crease. Shades take
// the page's ink, since inside a face the theme's text roles turn to the face's own contrast ink.
function ValleyShade({ panel, index, ink }) {
  const id = scopedId("zigzag-valley", [index, panel.foot, ink]);
  const xs = panel.rising.map((point) => point[0]);
  return <g>
    <defs>
      <linearGradient id={id} x1="0" y1={panel.foot} x2="0" y2={roundCoordinate(panel.foot - SHADE.valley)} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={ink} stopOpacity={SHADE.valleyOpacity} />
        <stop offset="1" stopColor={ink} stopOpacity="0" />
      </linearGradient>
    </defs>
    <rect x={Math.min(...xs)} y={roundCoordinate(panel.foot - SHADE.valley)} width={roundCoordinate(Math.max(...xs) - Math.min(...xs))} height={SHADE.valley} fill={`url(#${id})`} />
  </g>;
}

// The folded-back panel: deepest at the mountain crease, where it turns away under the rising panel, with that panel's
// cast shadow along its edge.
function FoldShade({ panel, index, ink }) {
  const [peakLeft, peakRight, dropRight, dropLeft] = panel.folded;
  const id = scopedId("zigzag-fold", [index, panel.peak, dropLeft[1], ink]);
  const footRight = panel.rising[1];
  const cast = rounded([peakRight, add(peakRight, [SHADE.cast, 0]), add(footRight, [SHADE.cast, 0]), footRight]);
  return <g>
    <defs>
      <linearGradient id={id} x1="0" y1={panel.peak} x2="0" y2={dropLeft[1]} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={ink} stopOpacity={SHADE.crease} />
        <stop offset="1" stopColor={ink} stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d={roundedPolygonPath([peakLeft, peakRight, dropRight, dropLeft], SOLID_FACE_RADIUS)} fill={`url(#${id})`} />
    <polygon points={toPoints(cast)} fill={ink} fillOpacity={SHADE.castOpacity} />
  </g>;
}

function DateText({ date }) {
  const { colors } = useTheme();
  const [x, y] = date.at;
  return <g transform={`rotate(${-FOLD.angle} ${x} ${y})`}>
    <TextLines textLines={date.text} x={x} y={roundCoordinate(y - date.text.height / 2)} anchor="middle" textColor={colors.strong} />
  </g>;
}

export function ZigzagFoldedArrowBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent, count = layout.panels.length;
  const palette = options.colors === "palette";
  const hues = itemColors(count, { accent, colors: options.colors, palette: options.palette || colors.palette });
  const bases = palette ? hues : rampColors(accent, count, { faintest: SHADE.faintest, theme });
  const dark = theme.mode === "dark" ? colors.surface : colors.strong;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  return <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
    {layout.panels.map((panel, index) => panel.folded && (
      <StyleShape key={`fold-${index}`} points={panel.folded} color={mixHex(bases[index], dark, SHADE.fold)} treatment={paint} radius={SOLID_FACE_RADIUS}>
        {lit && <FoldShade panel={panel} index={index} ink={colors.strong} />}
      </StyleShape>
    ))}
    {layout.panels.map((panel, index) => (
      <g key={`rise-${index}`}>
        <StyleShape points={panel.rising} color={bases[index]} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
          {lit && index > 0 && <ValleyShade panel={panel} index={index} ink={colors.strong} />}
          {layout.dates[index] && <DateText date={layout.dates[index]} />}
        </StyleShape>
        {lit && panel.crease && (
          <polyline points={toPoints(panel.crease)} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" />
        )}
      </g>
    ))}
    {layout.numbers.map((number, index) => (
      <TextLines key={`number-${index}`} textLines={number.text} x={number.x} y={number.y} anchor="middle" textColor={accentShade(hues[index], theme)} />
    ))}
    {layout.blocks.map((block, index) => (
      <TitleBlock key={`block-${index}`} titleBlock={block.text} x={block.x} y={block.y} anchor="middle" />
    ))}
  </g>;
}
