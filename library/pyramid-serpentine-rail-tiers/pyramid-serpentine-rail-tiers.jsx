import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, evenCeil, markerExtent,
  mixHex, rampColors, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Serpentine pyramid geometry centered on x = 0 with tier 0 (widest base) at y = 0 and ascending upward (-y).
// Every hairpin U-turn of the switchback rail shares its exact center with that tier's semicircular capsule end,
// preserving an exact uniform radial clearance (pitchY / 2 - tierH / 2 = 10px) around every curve and straight run.
const PYRAMID = Object.freeze({
  tierH: 36,
  pitchY: 56,
  topMinW: 164,
  stepW: 48,
  bevel: 3.5,
  extrudeY: 4.5,
  railWidth: 5,
  railHighlightWidth: 1.5,
  railShadowDrop: 2,
  summitBadge: "lg",
  summitClearance: 10,
  summitTail: 42,
  arrowSize: 7,
  textPaddingX: 28,
  outlineWidth: 1,
});

// Flanking description columns anchored to each tier's unobstructed open end (opposite its switchback turn).
const CALLOUT = Object.freeze({
  gap: 38,
  textWidth: 196,
  wordCap: 224,
  marker: "sm",
  textGap: 10,
  goalGap: 12,
});

// Directional upper-left shading for the sculpted 3D beveled capsule tiers and tubular serpentine rail.
const SHADE = Object.freeze({
  bevelLit: 0.4,
  bevelMid: 0.1,
  bevelDark: 0.22,
  pillowLit: 0.24,
  pillowDark: 0.12,
  skirtDark: 0.36,
  crestOpacity: 0.5,
  recessOpacity: 0.16,
  outlineDark: 0.24,
  darkRimLift: 0.16,
  darkSkirtMix: 0.44,
  rampFaintest: 0.68,
  shadowGap: 14,
  shadowRy: 6,
  shadowOpacity: 0.055,
});

const NOTE = Object.freeze({ text: "Schematic shape", gap: 14 });

// Build the single continuous SVG path for the switchback serpentine rail: starts at base-right, winds left under
// tier 0, sweeps 180 deg around tier 0's left end, runs right between tier 0 and 1, sweeps around tier 1's right end,
// alternates all the way up, then cradles the summit badge in a concentric 180 deg semicircle and exits toward the goal.
function buildSerpentineRail(tiers, summit) {
  const turnR = PYRAMID.pitchY / 2;
  const rCap = PYRAMID.tierH / 2;
  const first = tiers[0];
  const baseY = roundCoordinate(first.cy + turnR);
  const startX = roundCoordinate(first.w / 2);

  const commands = [`M${startX} ${baseY}`];
  tiers.forEach((tier, index) => {
    const turnLeft = index % 2 === 0;
    const endCx = roundCoordinate(turnLeft ? -(tier.w / 2 - rCap) : tier.w / 2 - rCap);
    const nextY = roundCoordinate(tier.cy - turnR);
    // sweepFlag = 1 (clockwise) wraps around a left end going upward; 0 (counter-clockwise) wraps around a right end.
    const sweep = turnLeft ? 1 : 0;
    commands.push(`H${endCx}`);
    commands.push(`A${turnR} ${turnR} 0 0 ${sweep} ${endCx} ${nextY}`);
  });

  // Summit cradle: continues horizontally to x = 0, sweeps 180 deg concentrically around the summit badge, exits toward goal.
  const summitTurnLeft = tiers.length % 2 === 0;
  const summitSweep = summitTurnLeft ? 1 : 0;
  const summitTopY = roundCoordinate(summit.cy - summit.railR);
  const arrowDir = summitTurnLeft ? 1 : -1;
  const arrowTipX = roundCoordinate(arrowDir * PYRAMID.summitTail);
  commands.push("H0");
  commands.push(`A${summit.railR} ${summit.railR} 0 0 ${summitSweep} 0 ${summitTopY}`);
  commands.push(`H${arrowTipX}`);

  const a = PYRAMID.arrowSize;
  const arrowHead = `M${roundCoordinate(arrowTipX - arrowDir * a)} ${roundCoordinate(summitTopY - a * 0.72)}L${arrowTipX} ${summitTopY}L${roundCoordinate(arrowTipX - arrowDir * a)} ${roundCoordinate(summitTopY + a * 0.72)}`;

  return {
    path: commands.join(""),
    arrowHead,
    start: { x: startX, y: baseY },
    tip: { x: arrowTipX, y: summitTopY, dir: arrowDir },
  };
}

export function layoutSerpentinePyramid({ goal, levels }, measureText, options = {}, label) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = levels.length;
  const rCap = PYRAMID.tierH / 2;
  const turnR = PYRAMID.pitchY / 2;
  const markerReach = markerExtent(CALLOUT.marker);
  const scaledWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));

  // Size the top tier wide enough to hold its measured title cleanly, then step downward evenly to form a crisp pyramid.
  const titles = levels.map((level) => wrapLines(level.title, { style: style.title, maxWidth: 320, wordCap: 320, measureText }));
  const topWidth = Math.max(PYRAMID.topMinW, Math.ceil(titles.at(-1).width + PYRAMID.textPaddingX * 2));
  const widths = levels.map((_, index) => {
    const fromTop = count - 1 - index;
    return evenCeil(topWidth + fromTop * PYRAMID.stepW);
  });

  // Ensure every tier's title fits on one crisp line inside its capsule.
  levels.forEach((level, index) => {
    if (titles[index].lines.length > 1 || titles[index].width + PYRAMID.textPaddingX * 2 > widths[index] + 1) {
      throw new TextFitError(`Level ${index + 1} ("${level.title}") is too wide for its pyramid tier`);
    }
  });

  const maxHalfW = widths[0] / 2 + turnR - rCap;
  const columnEdge = roundCoordinate(maxHalfW + CALLOUT.gap + spacing * 4);

  const tiers = levels.map((level, index) => {
    const w = widths[index];
    const cy = roundCoordinate(-index * PYRAMID.pitchY);
    const turnLeft = index % 2 === 0;
    const openSide = turnLeft ? 1 : -1;
    const title = titles[index];
    const description = wrapLines(level.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.textWidth, wordCap: scaledWordCap, measureText });

    const markerX = roundCoordinate(openSide * (w / 2));
    const startX = roundCoordinate(markerX + openSide * markerReach);
    const textX = roundCoordinate(openSide * columnEdge);
    const endX = roundCoordinate(textX - openSide * CALLOUT.textGap);

    return {
      index,
      w,
      cy,
      x: roundCoordinate(-w / 2),
      y: roundCoordinate(cy - rCap),
      turnLeft,
      openSide,
      title,
      titleY: roundCoordinate(cy - title.height / 2),
      description,
      descY: roundCoordinate(cy - description.height / 2),
      textX,
      anchor: openSide > 0 ? "start" : "end",
      marker: { x: markerX, y: cy },
      leader: { x1: startX, y1: cy, x2: endX, y2: cy },
    };
  });

  const badgeSize = BADGE_SIZES[PYRAMID.summitBadge].badgeSize;
  const summitRailR = badgeSize / 2 + PYRAMID.summitClearance;
  const topTier = tiers.at(-1);
  const summitCy = roundCoordinate(topTier.cy - turnR - summitRailR);
  const summit = {
    cy: summitCy,
    railR: summitRailR,
    badge: { x: roundCoordinate(-badgeSize / 2), y: roundCoordinate(summitCy - badgeSize / 2) },
  };

  const rail = buildSerpentineRail(tiers, summit);
  const goalBlock = wrapLines(goal, { style: style.title, maxWidth: CALLOUT.textWidth, wordCap: scaledWordCap, measureText });
  const goalSide = rail.tip.dir;
  const goalX = roundCoordinate(rail.tip.x + goalSide * CALLOUT.goalGap);
  const goalY = roundCoordinate(rail.tip.y - goalBlock.height / 2);

  const shadowCy = roundCoordinate(rail.start.y + SHADE.shadowGap);
  const shadowBottom = shadowCy + SHADE.shadowRy;
  const note = wrapLines(label(NOTE.text), { style: TYPE_SCALE.small, maxWidth: Math.max(widths[0], 220), measureText });
  const noteY = roundCoordinate(shadowBottom + NOTE.gap);

  const leftColW = Math.max(0, ...tiers.filter((t) => t.openSide < 0).map((t) => t.description.width));
  const rightColW = Math.max(0, ...tiers.filter((t) => t.openSide > 0).map((t) => t.description.width));
  const goalLeft = goalSide < 0 ? Math.abs(goalX) + goalBlock.width : 0;
  const goalRight = goalSide > 0 ? goalX + goalBlock.width : 0;

  const left = Math.max(columnEdge + leftColW, maxHalfW + PYRAMID.railWidth, goalLeft, note.width / 2);
  const right = Math.max(columnEdge + rightColW, maxHalfW + PYRAMID.railWidth, goalRight, note.width / 2);
  const top = Math.min(rail.tip.y - PYRAMID.arrowSize - 2, goalY, ...tiers.map((t) => t.descY));
  const bottom = Math.max(noteY + note.height, ...tiers.map((t) => t.descY + t.description.height));

  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding - top),
    tiers,
    summit,
    rail,
    goal: { block: goalBlock, x: goalX, y: goalY, anchor: goalSide > 0 ? "start" : "end" },
    shadow: { cy: shadowCy, rx: roundCoordinate(widths[0] * 0.44), ry: SHADE.shadowRy },
    note,
    noteY,
  };
}

export function SerpentinePyramidBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const accent = options.accent || colors.accent;
  const rCap = PYRAMID.tierH / 2;
  const innerH = PYRAMID.tierH - PYRAMID.bevel * 2;
  const innerR = innerH / 2;

  const tones = options.colors === "palette"
    ? seriesColors(layout.tiers.length, { palette: options.palette || colors.palette, theme })
    : rampColors(accent, layout.tiers.length, { faintest: SHADE.rampFaintest, deepest: 0, theme });

  const paints = layout.tiers.map((tier) => {
    const tone = tones[tier.index];
    const bevelStops = [
      [0, mixHex(tone, light, SHADE.bevelLit)],
      [0.48, mixHex(tone, light, SHADE.bevelMid)],
      [1, mixHex(tone, ink, SHADE.bevelDark)],
    ];
    const pillowStops = [
      [0, mixHex(tone, light, SHADE.pillowLit)],
      [0.54, tone],
      [1, mixHex(tone, ink, SHADE.pillowDark)],
    ];
    return {
      tone,
      titleInk: textOn(tone),
      outline: dark ? colors.edge : mixHex(tone, ink, SHADE.outlineDark),
      skirt: dark ? mixHex(tone, colors.surface, SHADE.darkSkirtMix) : mixHex(tone, ink, SHADE.skirtDark),
      darkRim: mixHex(tone, light, SHADE.darkRimLift),
      bevelGrad: { id: scopedId("spyr-bevel", bevelStops.map(([, c]) => c)), stops: bevelStops },
      pillowGrad: { id: scopedId("spyr-pillow", pillowStops.map(([, c]) => c)), stops: pillowStops },
    };
  });

  const uniqueGrads = [...new Map(paints.flatMap((p) => [p.bevelGrad, p.pillowGrad]).map((g) => [g.id, g])).values()];
  const railColor = dark ? colors.line : mixHex(colors.muted, colors.line, 0.35);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueGrads.map((grad) => (
          <linearGradient key={grad.id} id={grad.id} x1="0.1" y1="0" x2="0.9" y2="1">
            {grad.stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
          </linearGradient>
        ))}
      </defs>}

      {!dark && <ellipse cx={0} cy={layout.shadow.cy} rx={layout.shadow.rx} ry={layout.shadow.ry} fill={colors.strong} fillOpacity={SHADE.shadowOpacity} />}

      {/* Continuous tubular switchback serpentine rail */}
      <g>
        {!dark && <path d={layout.rail.path} transform={`translate(0 ${PYRAMID.railShadowDrop})`} fill="none" stroke={colors.strong} strokeOpacity={0.07} strokeWidth={PYRAMID.railWidth} strokeLinecap="round" strokeLinejoin="round" />}
        <path d={layout.rail.path} fill="none" stroke={railColor} strokeWidth={PYRAMID.railWidth} strokeLinecap="round" strokeLinejoin="round" />
        {!dark && <path d={layout.rail.path} transform="translate(0 -1.2)" fill="none" stroke={light} strokeOpacity={0.45} strokeWidth={PYRAMID.railHighlightWidth} strokeLinecap="round" strokeLinejoin="round" />}
        <path d={layout.rail.arrowHead} fill="none" stroke={railColor} strokeWidth={PYRAMID.railWidth} strokeLinecap="round" strokeLinejoin="round" />
        <Marker x={layout.rail.start.x} y={layout.rail.start.y} size="sm" color={accent} />
      </g>

      {/* Sculpted 3D beveled capsule tiers + open-end callout leaders */}
      {layout.tiers.map((tier) => {
        const paint = paints[tier.index];
        const markerColor = options.colors === "palette" ? paint.tone : accent;
        return <g key={tier.index}>
          <Connector {...tier.leader} cap="round" />
          <rect x={tier.x} y={tier.y + PYRAMID.extrudeY} width={tier.w} height={PYRAMID.tierH} rx={rCap} fill={paint.skirt} />
          <rect x={tier.x} y={tier.y} width={tier.w} height={PYRAMID.tierH} rx={rCap} fill={dark ? paint.darkRim : `url(#${paint.bevelGrad.id})`} stroke={paint.outline} strokeWidth={PYRAMID.outlineWidth} />
          <rect x={tier.x + PYRAMID.bevel} y={tier.y + PYRAMID.bevel} width={tier.w - PYRAMID.bevel * 2} height={innerH} rx={innerR} fill={dark ? paint.tone : `url(#${paint.pillowGrad.id})`} stroke={dark ? colors.edge : ink} strokeOpacity={dark ? 0.35 : SHADE.recessOpacity} strokeWidth={1} />
          <TextLines textLines={tier.title} x={0} y={tier.titleY} anchor="middle" textColor={paint.titleInk} />
          <Marker x={tier.marker.x} y={tier.marker.y} size={CALLOUT.marker} color={markerColor} backdrop={paint.tone} />
          <TextLines textLines={tier.description} x={tier.textX} y={tier.descY} anchor={tier.anchor} textColor={colors.muted} />
        </g>;
      })}

      {/* Summit goal medallion + goal title */}
      <Badge icon="tabler:trophy" size={PYRAMID.summitBadge} x={layout.summit.badge.x} y={layout.summit.badge.y} radius="full" color={accent} />
      <TextLines textLines={layout.goal.block} x={layout.goal.x} y={layout.goal.y} anchor={layout.goal.anchor} textColor={accentShade(accent, theme)} />

      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
