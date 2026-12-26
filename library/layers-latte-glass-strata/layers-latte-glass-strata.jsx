import React from "react";
import {
  englishLabels,
  Callout, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, contactShadow, cylinderFaces, evenAngles, evenCeil, floorCirclePoint,
  isometricProjection, measureCallout, mixHex, roundCoordinate, seriesColors, shareTexts, sharesOf, spreadLabels, styleGeometry, styleText,
  sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every layer is at least this share of the whole, so it stays a visible band where the glass is widest.
export const LAYER_PERCENT = Object.freeze({ min: 4 });
// The view: a circle of radius r spans r px on each side of its center and tilt r px above and below it, a glass seen
// from a little above its rim.
const VIEW = Object.freeze({ tilt: 0.26 });
// The glass: a cone frustum height tall, baseRadius wide at its foot and rimRadius at its rim, with walls wall thick and
// a solid floor floor tall. The liquid fills fill of the space above the floor. Its inside shows through at inside
// opacity, and a sheen of the surface at sheen opacity glazes the front.
const GLASS = Object.freeze({ height: 320, baseRadius: 64, rimRadius: 96, wall: 5, floor: 16, fill: 0.84, inside: 0.6, sheen: 0.14, line: 2, floorTone: 0.55 });
// A vertical highlight on the glass's lit flank, between outer and inner fractions of the radius left of center, inset
// from the floor and the rim, sampled at steps heights.
const HIGHLIGHT = Object.freeze({ outer: 0.78, inner: 0.66, bottomInset: 14, topInset: 24, opacity: 0.5, steps: 12 });
// The handle: a glass loop from top to bottom (fractions of the glass's height) on the right flank, reaching reach px
// out, drawn width wide with a core width clear center, sampled at steps points.
const HANDLE = Object.freeze({ top: 0.8, bottom: 0.3, reach: 50, width: 13, core: 6, steps: 24 });
// The saucer: a flared disc radius wide at its foot and topRadius at its top, height tall, in a quiet neutral (tone toward
// the surface); a well ring sits well px outside the glass's foot. Spreads size the shadows of saucer and glass.
const SAUCER = Object.freeze({ radius: 100, topRadius: 136, height: 10, tone: 0.5, well: 12, wellShade: 0.14, floorSpread: 6, glassSpread: 3 });
// Callouts stand gap px outside the saucer's rim, between px apart; leaders start anchorGap px beside the glass.
const LABEL = Object.freeze({ gap: 36, between: 8, maxWidth: 190, wordCap: 340, anchorGap: 6 });
// The note on exactness sits gap px below the saucer's floor shadow.
const NOTE = Object.freeze({ gap: 16, width: 240 });

const circle = (radius, count = 48) => evenAngles(count).map((angle) => floorCirclePoint([0, 0], radius, angle));
const outerRadius = (height) => GLASS.baseRadius + ((GLASS.rimRadius - GLASS.baseRadius) * height) / GLASS.height;
const innerRadius = (height) => outerRadius(height) - GLASS.wall;
const pagePoint = (x, y) => [roundCoordinate(x), roundCoordinate(y)];

// The height above the glass's foot at which the liquid from the floor up holds share of the liquid's whole volume. In a
// frustum whose inner radius grows by slope per unit of height, the volume below radius r is pi (r^3 - floor^3) / (3 slope),
// so the level follows exactly from the cube root.
function liquidLevel(share) {
  const slope = (GLASS.rimRadius - GLASS.baseRadius) / GLASS.height;
  const bottom = GLASS.floor, top = GLASS.floor + GLASS.fill * (GLASS.height - GLASS.floor);
  const from = innerRadius(bottom) ** 3, to = innerRadius(top) ** 3;
  return share >= 1 ? top : bottom + (Math.cbrt(from + share * (to - from)) - innerRadius(bottom)) / slope;
}

export function layoutLatteGlass({ segments, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = segments.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language), shares = shareTexts(values, localize.language);
  const project = isometricProjection({ x: 0, y: 0, unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * VIEW.tilt, unitZ: 1 });
  const stand = SAUCER.height;

  const saucer = {
    floorShadow: contactShadow(project, circle(SAUCER.radius), 0, SAUCER.floorSpread),
    faces: cylinderFaces(project, [0, 0, 0], SAUCER.radius, SAUCER.height, SAUCER.topRadius),
    well: circle(GLASS.baseRadius + SAUCER.well).map(([u, v]) => project([u, v, stand])),
    glassShadow: contactShadow(project, circle(GLASS.baseRadius), stand, SAUCER.glassSpread),
  };

  const cumulative = sharesOf(values).reduce((sums, share) => [...sums, sums.at(-1) + share], [0]);
  const levels = cumulative.map((share, index) => liquidLevel(index === values.length ? 1 : share));
  const layers = segments.map((segment, index) => {
    const bottom = levels[index], top = levels[index + 1], middle = (bottom + top) / 2;
    return {
      index,
      faces: cylinderFaces(project, [0, 0, stand + bottom], innerRadius(bottom), top - bottom, innerRadius(top)),
      anchor: pagePoint(-outerRadius(middle) - LABEL.anchorGap, -(stand + middle)),
    };
  });

  const glass = cylinderFaces(project, [0, 0, stand], GLASS.baseRadius, GLASS.height, GLASS.rimRadius);
  const glassFloor = cylinderFaces(project, [0, 0, stand], GLASS.baseRadius, GLASS.floor, outerRadius(GLASS.floor));
  const rim = { outer: circle(GLASS.rimRadius).map(([u, v]) => project([u, v, stand + GLASS.height])), inner: circle(innerRadius(GLASS.height)).map(([u, v]) => project([u, v, stand + GLASS.height])) };
  const flank = (fraction, height) => pagePoint(-fraction * outerRadius(height), -(stand + height) + VIEW.tilt * outerRadius(height) * Math.sqrt(1 - fraction ** 2));
  const highlightHeights = Array.from({ length: HIGHLIGHT.steps + 1 }, (_, step) => GLASS.floor + HIGHLIGHT.bottomInset + ((GLASS.height - GLASS.floor - HIGHLIGHT.bottomInset - HIGHLIGHT.topInset) * step) / HIGHLIGHT.steps);
  const highlight = [...highlightHeights.map((height) => flank(HIGHLIGHT.outer, height)), ...[...highlightHeights].reverse().map((height) => flank(HIGHLIGHT.inner, height))];

  const handleTop = GLASS.height * HANDLE.top, handleBottom = GLASS.height * HANDLE.bottom;
  const handle = Array.from({ length: HANDLE.steps + 1 }, (_, step) => {
    const turn = (Math.PI * step) / HANDLE.steps, along = (1 - Math.cos(turn)) / 2;
    const height = handleTop + (handleBottom - handleTop) * along;
    return pagePoint(outerRadius(height) - GLASS.wall / 2 + HANDLE.reach * Math.sin(turn), -(stand + height));
  });

  const solidPoints = [...saucer.floorShadow, ...saucer.faces.top, ...saucer.faces.sides[0].points, ...glass.sides[0].points, ...glass.top];
  const solid = {
    left: Math.min(...solidPoints.map(([x]) => x)),
    right: Math.max(...solidPoints.map(([x]) => x), ...handle.map(([x]) => x + HANDLE.width / 2)),
    top: Math.min(...solidPoints.map(([, y]) => y), ...handle.map(([, y]) => y - HANDLE.width / 2)),
    bottom: Math.max(...solidPoints.map(([, y]) => y)),
  };

  const column = roundCoordinate(solid.left - LABEL.gap);
  const callouts = layers.map((layer) => measureCallout(
    { title: segments[layer.index].label, description: suffix === "%" ? format(values[layer.index]) : `${format(values[layer.index])} · ${shares[layer.index]}` },
    { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText, style },
  ));
  const tops = spreadLabels(layers.map((layer, index) => ({ center: layer.anchor[1] - callouts[index].lineY + callouts[index].height / 2, height: callouts[index].height })), { top: solid.top, gap: LABEL.between });
  const labels = layers.map((layer, index) => ({ index, callout: callouts[index], x: column, y: tops[index], anchor: layer.anchor }));

  const exactness = localize("Each layer holds its exact share of the volume");
  const note = wrapLines(suffix === "%" ? exactness : localize("Total {0} · {1}", [format(total), exactness.toLocaleLowerCase(localize.language ?? "en")]), {
    measureText, style: TYPE_SCALE.small, maxWidth: NOTE.width,
  });
  const noteY = roundCoordinate(solid.bottom + NOTE.gap);
  const left = Math.min(-note.width / 2, ...labels.map((label) => label.x - label.callout.width));
  const right = Math.max(solid.right, note.width / 2);
  const top = Math.min(solid.top, ...labels.map((label) => label.y));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => label.y + label.callout.height));
  return {
    width: evenCeil(right - left + padding * 2), height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding - left), shiftY: roundCoordinate(padding - top),
    saucer, glass, glassFloor, rim, highlight, handle, layers, labels, note, noteY,
  };
}

const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");
const ringPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

export function LatteGlassBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.layers.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const glassLine = mixHex(colors.edge, colors.muted, 0.3);
  const saucerColor = mixHex(colors.muted, colors.surface, SAUCER.tone);
  const [glassSide] = layout.glass.sides;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <SolidShadow kind="contact" points={layout.saucer.floorShadow} />
      <StyleSolid faces={layout.saucer.faces} color={saucerColor} treatment={paint} />
      <polygon points={pointsOf(layout.saucer.well)} fill="none" stroke={mixHex(saucerColor, colors.strong, SAUCER.wellShade)} strokeWidth={1.5} />
      <SolidShadow kind="contact" points={layout.saucer.glassShadow} />
      <polyline points={pointsOf(layout.handle)} fill="none" stroke={glassLine} strokeWidth={HANDLE.width} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={pointsOf(layout.handle)} fill="none" stroke={colors.surface} strokeOpacity={GLASS.inside} strokeWidth={HANDLE.core} strokeLinecap="round" strokeLinejoin="round" />
      <polygon points={pointsOf(glassSide.points)} fill={colors.surface} fillOpacity={GLASS.inside} />
      <polygon points={pointsOf(layout.glass.top)} fill={colors.surface} fillOpacity={GLASS.inside} />
      <StyleSolid faces={layout.glassFloor} color={mixHex(colors.edge, colors.surface, GLASS.floorTone)} treatment={paint} />
      {layout.layers.map((layer) => <StyleSolid key={layer.index} faces={layer.faces} color={fills[layer.index]} treatment={paint} />)}
      <polygon points={pointsOf(glassSide.points)} fill={colors.surface} fillOpacity={GLASS.sheen} stroke={glassLine} strokeWidth={GLASS.line} strokeLinejoin="round" />
      <polygon points={pointsOf(layout.highlight)} fill={colors.surface} fillOpacity={HIGHLIGHT.opacity} />
      <path d={`${ringPath(layout.rim.outer)}${ringPath(layout.rim.inner)}`} fillRule="evenodd" fill={colors.surface} stroke={glassLine} strokeWidth={GLASS.line} strokeLinejoin="round" />
      {layout.labels.map((label) => (
        <Callout key={label.index} callout={label.callout} x={label.x} y={label.y} side="left" anchorX={label.anchor[0]} anchorY={label.anchor[1]} route="elbow" />
      ))}
      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
