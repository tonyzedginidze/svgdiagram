import React from "react";
import {
  englishLabels,
  CALLOUT, Callout, SolidShadow, StyleShape, StyleSolid, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextLines, contactShadow, cylinderFaces, evenCeil, isometricProjection, measureCallout, mixHex,
  prismFaceFills, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view from slightly above: a floor circle of radius r reads as an ellipse r wide and r * tilt deep on the page.
const VIEW = Object.freeze({ tilt: 0.36 });
// Every hoop is the same tube section: outer radius, band from outer to inner wall, wall height, the least gap between
// stacked hoops (more when the labels on one side need it), and how far each palette color moves toward the surface.
const HOOP = Object.freeze({ radius: 150, band: 20, height: 22, gap: 16, pastel: 0.08, shadowSpread: 8 });
// Round walls are sampled on cylinderFaces' angles: 48 steps, the visible back half of the inner wall from step 18 to 42.
const ROUND = Object.freeze({ segments: 48, backFrom: 18, backTo: 42 });
// Each label's leader runs `reach` past the stack's silhouette to a marker on its hoop's outer wall, `inset` in from the
// silhouette; labels wrap to `text` and widen for longer single words.
const LABEL = Object.freeze({ reach: 30, inset: 16, text: 220, marker: "sm" });
const NOTE = Object.freeze({ gap: 10, text: "Ring sizes are schematic" });

const angle = (step) => (step * 2 * Math.PI) / ROUND.segments;
const ringPoints = (project, radius, z, steps) => steps.map((step) => project([radius * Math.cos(angle(step)), radius * Math.sin(angle(step)), z]));
const allSteps = Array.from({ length: ROUND.segments }, (_, step) => step);
const backSteps = Array.from({ length: ROUND.backTo - ROUND.backFrom + 1 }, (_, step) => ROUND.backFrom + step);
const pathOf = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), top: Math.min(...points.map(([, y]) => y)),
  right: Math.max(...points.map(([x]) => x)), bottom: Math.max(...points.map(([, y]) => y)),
});
// A clip that keeps everything in box but the opening, so a top or floor shadow keeps its hole.
const holeClip = (box, opening) => `M${box.left} ${box.top}H${box.right}V${box.bottom}H${box.left}Z${pathOf(opening)}`;

// One hollow hoop standing at z: the outer cylinder (its top and the front half of its outer wall) with the opening cut
// out of its top, and the back half of the inner wall, seen through that opening.
function hoopFaces(project, z) {
  const inner = HOOP.radius - HOOP.band;
  const outer = cylinderFaces(project, [0, 0, z], HOOP.radius, HOOP.height);
  const opening = ringPoints(project, inner, z + HOOP.height, allSteps);
  const innerWall = [...ringPoints(project, inner, z + HOOP.height, backSteps), ...ringPoints(project, inner, z, [...backSteps].reverse())];
  const box = boundsOf([...outer.top, ...outer.sides[0].points]);
  return { outer, opening, innerWall, clip: holeClip({ left: box.left - 1, top: box.top - 1, right: box.right + 1, bottom: box.bottom + 1 }, opening) };
}

export function layoutStackedHoops({ layers }, measureText, options, localize = englishLabels) {
  const { padding, gap } = styleGeometry(options), text = styleText(options);
  const style = { ...TITLE_BLOCK_STYLE, title: text.title };
  const callouts = layers.map((layer) => {
    const wordCap = Math.ceil(Math.max(
      LABEL.text,
      measureText(layer.title, style.title),
      measureText(layer.description, style.description),
    ));
    return measureCallout(layer, { maxWidth: LABEL.text, wordCap, measureText, style });
  });
  const count = layers.length;
  // Labels alternate sides, so each one needs only its same-side neighbor two hoops down to clear it.
  const pitch = Math.max(HOOP.height + HOOP.gap, ...callouts.slice(0, -2).map((callout) => Math.ceil((callout.height + gap) / 2)));
  const sideReach = (side) => Math.max(0, ...callouts.filter((_, index) => index % 2 === side).map((callout) => callout.width + LABEL.reach));
  const ry = HOOP.radius * VIEW.tilt;
  const stackHeight = (count - 1) * pitch + HOOP.height;
  const cx = Math.round(padding + sideReach(0) + HOOP.radius);
  const floorY = Math.round(padding + ry + stackHeight);
  const project = isometricProjection({ x: cx, y: floorY, unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * VIEW.tilt, unitZ: 1 });

  const hoops = layers.map((layer, index) => {
    const z = (count - 1 - index) * pitch, left = index % 2 === 0;
    const across = HOOP.radius - LABEL.inset;
    const anchorX = roundCoordinate(left ? cx - across : cx + across);
    const anchorY = roundCoordinate(floorY - z - HOOP.height + ry * Math.sqrt(1 - (across / HOOP.radius) ** 2) + HOOP.height / 2);
    const callout = callouts[index];
    const x = left ? cx - HOOP.radius - LABEL.reach : cx + HOOP.radius + LABEL.reach;
    const y = roundCoordinate(anchorY - callout.lineY);
    const textLeft = left ? x - callout.width : x + CALLOUT.gap;
    return { index, ...hoopFaces(project, z), callout, side: left ? "left" : "right", x, y, anchorX, anchorY, textLeft, textRight: textLeft + callout.text.width };
  });

  const footprint = Array.from({ length: 24 }, (_, step) => [HOOP.radius * Math.cos(step * Math.PI / 12), HOOP.radius * Math.sin(step * Math.PI / 12)]);
  const shadow = contactShadow(project, footprint, 0, HOOP.shadowSpread);
  const shadowBox = boundsOf(shadow);
  const shadowClip = holeClip({ left: shadowBox.left - 1, top: shadowBox.top - 1, right: shadowBox.right + 1, bottom: shadowBox.bottom + 1 }, ringPoints(project, HOOP.radius - HOOP.band - HOOP.shadowSpread, 0, allSteps));

  const note = wrapLines(localize(NOTE.text), { measureText, style: TYPE_SCALE.small, maxWidth: HOOP.radius * 2 });
  const noteY = roundCoordinate(shadowBox.bottom + NOTE.gap);
  const topEdge = Math.min(hoops[0].outer.top.reduce((top, [, y]) => Math.min(top, y), Infinity), ...hoops.map((hoop) => hoop.y));
  const shift = Math.max(0, padding - topEdge);
  const right = Math.max(cx + HOOP.radius + HOOP.shadowSpread, ...hoops.map((hoop) => hoop.textRight));
  const bottom = Math.max(noteY + note.height, ...hoops.map((hoop) => hoop.y + hoop.callout.height));
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + shift + padding), shift,
    hoops, shadow, shadowClip, note, noteX: cx, noteY, cx,
  };
}

export function StackedHoopsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accents = seriesColors(layout.hoops.length, { palette: options.palette || colors.palette, theme });
  const fills = accents.map((color) => mixHex(color, colors.surface, HOOP.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const shadowId = scopedId("hoop-shadow", [layout.cx, layout.shadow[0][0], layout.shadow[0][1]]);
  // A lower hoop is never in front of a higher one from above, so painting bottom to top settles every occlusion.
  const painted = [...layout.hoops].reverse();
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={layout.shift ? `translate(0 ${roundCoordinate(layout.shift)})` : undefined}>
      <defs><clipPath id={shadowId}><path d={layout.shadowClip} clipRule="evenodd" /></clipPath></defs>
      <g clipPath={`url(#${shadowId})`}><SolidShadow kind="contact" points={layout.shadow} /></g>
      {painted.map((hoop) => {
        const color = fills[hoop.index], clipId = scopedId("hoop-top", [layout.cx, hoop.opening[0][0], hoop.opening[0][1]]);
        const openingId = scopedId("hoop-opening", [layout.cx, hoop.opening[0][0], hoop.opening[0][1]]);
        return <g key={hoop.index}>
          <defs>
            <clipPath id={clipId}><path d={hoop.clip} clipRule="evenodd" /></clipPath>
            <clipPath id={openingId}><path d={pathOf(hoop.opening)} /></clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}><StyleSolid faces={hoop.outer} color={color} treatment={paint} /></g>
          {/* The concave inner wall catches the light on its far flank, so its round light runs mirrored across the axis. */}
          <g clipPath={`url(#${openingId})`}>
            <g transform={`matrix(-1 0 0 1 ${layout.cx * 2} 0)`}>
              <StyleShape points={hoop.innerWall.map(([x, y]) => [roundCoordinate(layout.cx * 2 - x), y])} color={prismFaceFills(color, theme).right} treatment={paint} radius={0} light="round" />
            </g>
          </g>
        </g>;
      })}
      {layout.hoops.map((hoop) => <Callout key={hoop.index} callout={hoop.callout} x={hoop.x} y={hoop.y} side={hoop.side} anchorX={hoop.anchorX} anchorY={hoop.anchorY} marker={{ size: LABEL.marker }} color={accents[hoop.index]} />)}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
