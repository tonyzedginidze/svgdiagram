import React from "react";
import { visibleParts, TextFitError, StyleShape, StyleSolid, TextLines, TYPE_SCALE, styleText, frontFacingFootprint, isometricProjection, mixHex, rampColors, roundedPolygonPath, styleGeometry, useTheme, wrapLines } from "svgdiagram-ai/kit";

const TAPER = Object.freeze({ inset: 16, textWidth: 176, narrowWidth: 262, widthStep: 46, topDepth: 48, depthStep: 6, minPitch: 82 });
const TREATMENT = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", typography: "balanced" });

export function layoutFunnel({ stages }, measureText, options = {}) {
  const measured = stages.map((stage, index) => ({
    title: wrapLines(stage.title, { style: styleText(options).title, maxWidth: TAPER.textWidth, wordCap: Infinity, measureText }),
    description: wrapLines(stage.description, { style: TYPE_SCALE.body, maxWidth: TAPER.textWidth, wordCap: Infinity, measureText }),
    number: wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.smallStrong, maxWidth: 24, wordCap: Infinity, measureText }),
  }));
  const pitch = Math.max(TAPER.minPitch, ...measured.map(stage => stage.title.height + stage.description.height + 41));
  const narrowWidth = Math.max(TAPER.narrowWidth, ...measured.flatMap(stage => [stage.title.width, stage.description.width]).map(width => width + 82));
  const widthAt = index => narrowWidth + (measured.length-index) * TAPER.widthStep;
  const depthAt = index => TAPER.topDepth - index * TAPER.depthStep;
  const project = isometricProjection({ x: widthAt(0)/2+TAPER.inset, y: measured.length*pitch+TAPER.topDepth/Math.sqrt(3)+TAPER.inset, unitX: 1, unitZ: 1 });
  const footprint = (index, z) => frontFacingFootprint(-widthAt(index)/2, widthAt(index)/2, depthAt(index)).map(([u,v]) => project([u,v,z]));
  const tiers = measured.map((stage, index) => {
    const zTop = (measured.length-index)*pitch, zBottom = zTop-pitch;
    const upper = footprint(index,zTop), lower = footprint(index+1,zBottom);
    const textY = upper[0][1]+(pitch-stage.title.height-stage.description.height-5)/2, center = widthAt(0)/2+TAPER.inset+8;
    const width = Math.max(stage.title.width,stage.description.width), bottom = textY+stage.title.height+stage.description.height+5;
    const front = [upper[0],upper[1],lower[1],lower[0]];
    const caption = [[center-width/2-4,textY-4],[center+width/2+4,textY-4],[center+width/2+4,bottom+4],[center-width/2-4,bottom+4]];
    if (visibleParts(caption,[front]).length) throw new TextFitError("A complete funnel caption must fit its tapered front face");
    return { ...stage, index, left: upper[0][0], textY, faces: { top: upper, left: front, right: [upper[1],upper[2],lower[2],lower[1]] } };
  });
  const mouth = frontFacingFootprint(-widthAt(0)/2+12,widthAt(0)/2-12,TAPER.topDepth-18).map(([u,v])=>project([u,v-9,measured.length*pitch]));
  return { width: widthAt(0)+TAPER.topDepth+2*TAPER.inset, height: measured.length*pitch+TAPER.topDepth/Math.sqrt(3)+2*TAPER.inset, tiers, mouth, center: widthAt(0)/2+TAPER.inset };
}

function pencilContour(points, pass = 0) {
  return points.reduce((path, point, index) => {
    const next = points[(index + 1) % points.length];
    const dx = next[0] - point[0], dy = next[1] - point[1], length = Math.hypot(dx, dy);
    const bend = (index % 2 ? -1 : 1) * (pass ? 2.1 : 3.6);
    const nx = -dy / length * bend, ny = dx / length * bend;
    return path + ` C ${point[0]+dx/3+nx} ${point[1]+dy/3+ny} ${point[0]+dx*2/3+nx} ${point[1]+dy*2/3+ny} ${next[0]} ${next[1]}`;
  }, `M ${points[0][0]} ${points[0][1]}`) + " Z";
}

function DrawingBody({ layout, drawing }) {
  const theme = useTheme(), sketch = drawing === "sketch";
  const contour = points => sketch ? pencilContour(points) : roundedPolygonPath(points, 1);
  return <g strokeLinejoin="round" strokeLinecap="round">
    {[...layout.tiers].reverse().map(tier => <g key={tier.index}>
      <path d={contour(tier.faces.right)} fill={mixHex(theme.colors.accent, theme.colors.surface, 0.92)} stroke={theme.colors.muted} strokeWidth={sketch ? 1.2 : 1} />
      {tier.index === 0 && <path d={contour(tier.faces.top)} fill={theme.colors.surface} stroke={theme.colors.muted} strokeWidth={1.2} />}
      <path d={contour(tier.faces.left)} fill={mixHex(theme.colors.accent, theme.colors.surface, 0.98-tier.index*0.035)} stroke={theme.colors.strong} strokeWidth={sketch ? 1.45 : 1.25} />
      {sketch && <path d={pencilContour(tier.faces.left, 1)} fill="none" stroke={theme.colors.muted} strokeWidth={0.65} strokeOpacity={0.55} transform="translate(0.65 -0.35)" />}
      <TextLines textLines={tier.number} x={tier.left+34} y={tier.textY+1} textColor={theme.colors.muted} />
      <TextLines textLines={tier.title} x={layout.center+8} y={tier.textY} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={tier.description} x={layout.center+8} y={tier.textY+tier.title.height+5} anchor="middle" />
    </g>)}
    <path d={contour(layout.mouth)} fill={mixHex(theme.colors.accent, theme.colors.surface, 0.94)} stroke={theme.colors.strong} strokeWidth={sketch ? 1.35 : 1} />
  </g>;
}

export function FunnelBody({ layout, drawing = "solid" }) {
  const theme = useTheme();
  if (!["solid", "outline", "sketch"].includes(drawing)) throw new RangeError(`Unsupported funnel drawing treatment: ${drawing}`);
  if (drawing !== "solid") return <DrawingBody layout={layout} drawing={drawing} />;
  const colors = rampColors(theme.colors.accent,layout.tiers.length,{faintest:0.72,deepest:0.04,theme});
  return <g>
    {[...layout.tiers].reverse().map(tier => <StyleSolid key={tier.index} faces={tier.faces} color={colors[tier.index]} treatment={TREATMENT} labels={{ left: <g>
      <TextLines textLines={tier.number} x={tier.left+34} y={tier.textY+1} />
      <TextLines textLines={tier.title} x={layout.center+8} y={tier.textY} anchor="middle" />
      <TextLines textLines={tier.description} x={layout.center+8} y={tier.textY+tier.title.height+5} anchor="middle" />
    </g> }} />)}
    <StyleShape points={layout.mouth} color={mixHex(theme.colors.accent,theme.colors.strong,0.48)} treatment={TREATMENT} radius={2} light="upright" />
  </g>;
}
