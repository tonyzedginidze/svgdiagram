import React from "react";
import {
  Icon, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, mixHex, roundCoordinate, seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Hollow four-ribbon cross geometry: half-width of the central cross channel, ribbon band width, outer cap depth,
// outer arm corner radius, inner hollow corner bend radius, uniform perpendicular seam gap, and half-span reach.
const CROSS = Object.freeze({
  channelHalf: 24,
  bandWidth: 46,
  capDepth: 40,
  outerRadius: 34,
  innerRadius: 30,
  seam: 4,
  reach: 174,
  iconSize: 24,
  logoPad: 5,
  capCenterX: 26,
  iconCenterY: -80,
});

// Subtle ground shadow beneath the interwoven cross on light themes (omitted on dark themes).
const SHADOW = Object.freeze({ x: 2, y: 4, opacity: 0.08 });

// Tonal mix weights for each ribbon's light outer cap and deep shaded tail against theme surface/strong roles.
const TONE = Object.freeze({
  lightCap: 0.56,
  lightTail: 0.34,
  darkCap: 0.36,
  darkTail: 0.4,
});

// Outer-quadrant callout blocks: wrap width, title-to-description gap, horizontal gutter from the vertical cross arm,
// vertical clearance from the horizontal cross arm, and outer edge inset for vertical centering.
const CALLOUT = Object.freeze({
  textWidth: 214,
  titleGap: 6,
  gutter: 26,
  armGap: 18,
  outerInset: 10,
});

const DEG_TO_RAD = Math.PI / 180;

function rotatePoint([x, y], degrees) {
  const rad = degrees * DEG_TO_RAD;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [roundCoordinate(x * c - y * s), roundCoordinate(x * s + y * c)];
}

function fmt(x, y) {
  return `${roundCoordinate(x)} ${roundCoordinate(y)}`;
}

// Build the three closed, tangent-continuous ribbon segments for one quadrant rotated clockwise by angleDeg from
// ribbon 01 (top-right, 0 deg). Every seam uses concentric circular arcs offset by CROSS.seam so all 12 junctions
// keep an exact uniform gap and exact 90-degree rotational symmetry.
function buildRibbonSegments(angleDeg) {
  const { channelHalf: h, bandWidth: w, capDepth: t, outerRadius: rOut, innerRadius: rIn, seam: g, reach: R } = CROSS;
  const arm = h + w;
  const rot = (pt) => rotatePoint(pt, angleDeg);

  // Segment 1 (light outer cap carrying the numeral).
  const dy12 = Math.sqrt((w + g) * (w + g) - w * w);
  const yHit12 = -R + t + g + w - dy12;
  const capPath = [
    `M${fmt(...rot([-h + g, -R + t]))}`,
    `A${t} ${t} 0 0 1 ${fmt(...rot([-h + g + t, -R]))}`,
    `L${fmt(...rot([arm - rOut, -R]))}`,
    `A${rOut} ${rOut} 0 0 1 ${fmt(...rot([arm, -R + rOut]))}`,
    `L${fmt(...rot([arm, yHit12]))}`,
    `A${w + g} ${w + g} 0 0 0 ${fmt(...rot([h, -R + t]))}`,
    "Z",
  ].join("");

  // Segment 2 (mid-tone inner L-bend carrying the upright icon).
  const dx23 = Math.sqrt((w + g) * (w + g) - w * w);
  const xHit23 = h + 2 * w + g - dx23;
  const midPath = [
    `M${fmt(...rot([h, -R + t + g]))}`,
    `A${w} ${w} 0 0 1 ${fmt(...rot([arm, -R + t + g + w]))}`,
    `L${fmt(...rot([arm, -arm]))}`,
    `A${w + g} ${w + g} 0 0 0 ${fmt(...rot([xHit23, -h]))}`,
    `L${fmt(...rot([h + rIn, -h]))}`,
    `A${rIn} ${rIn} 0 0 1 ${fmt(...rot([h, -h - rIn]))}`,
    "Z",
  ].join("");

  // Segment 3 (deep-shaded outer tail curving into the next ribbon's cap).
  const dy34 = Math.sqrt((t + g) * (t + g) - t * t);
  const yHit34 = -h + g + t - dy34;
  const tailPath = [
    `M${fmt(...rot([h + 2 * w + g, -h]))}`,
    `A${w} ${w} 0 0 1 ${fmt(...rot([arm + g, -arm]))}`,
    `L${fmt(...rot([R - rOut, -arm]))}`,
    `A${rOut} ${rOut} 0 0 1 ${fmt(...rot([R, -arm + rOut]))}`,
    `L${fmt(...rot([R, yHit34]))}`,
    `A${t + g} ${t + g} 0 0 0 ${fmt(...rot([R - t, -h]))}`,
    "Z",
  ].join("");

  const numeralCenter = rot([CROSS.capCenterX, -R + t / 2]);
  const iconCenter = rot([h + w / 2, CROSS.iconCenterY]);

  return { capPath, midPath, tailPath, numeralCenter, iconCenter };
}

function measureCallout(pillar, index, measureText, style) {
  const title = wrapLines(pillar.title, { style: style.title, maxWidth: CALLOUT.textWidth, wordCap: Infinity, measureText });
  const description = wrapLines(pillar.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.textWidth, wordCap: Infinity, measureText });
  const textWidth = Math.max(title.width, description.width);
  const height = title.height + CALLOUT.titleGap + description.height;
  return { pillar, index, title, description, textWidth, height };
}

export function layoutInterwovenCross({ pillars }, measureText, options) {
  const { padding, gap } = styleGeometry(options);
  const style = styleText(options);
  const arm = CROSS.channelHalf + CROSS.bandWidth;
  const reach = CROSS.reach;

  const ribbons = pillars.map((pillar, index) => {
    const numeralText = String(index + 1).padStart(2, "0");
    const numeral = wrapLines(numeralText, { style: TYPE_SCALE.title, maxWidth: CROSS.bandWidth, wordCap: Infinity, measureText });
    const geometry = buildRibbonSegments(index * 90);
    return {
      index,
      icon: pillar.icon,
      isPaletteIcon: !pillar.icon.startsWith("tabler:"),
      numeral,
      ...geometry,
      numeralX: geometry.numeralCenter[0],
      numeralY: roundCoordinate(geometry.numeralCenter[1] - numeral.height / 2),
      iconX: roundCoordinate(geometry.iconCenter[0] - CROSS.iconSize / 2),
      iconY: roundCoordinate(geometry.iconCenter[1] - CROSS.iconSize / 2),
    };
  });

  const measured = pillars.map((pillar, index) => measureCallout(pillar, index, measureText, style));
  const gutter = CALLOUT.gutter + Math.round(gap * 0.35);
  const armGap = CALLOUT.armGap + Math.round(gap * 0.25);
  const colEdge = arm + gutter;

  // Quadrant mapping in clockwise order: 0 = top-right, 1 = bottom-right, 2 = bottom-left, 3 = top-left.
  const bandHeight = reach - CALLOUT.outerInset - (arm + armGap);
  const topBlockHeight = Math.max(measured[0].height, measured[3].height);
  const bottomBlockHeight = Math.max(measured[1].height, measured[2].height);

  const callouts = measured.map((item) => {
    const isRight = item.index === 0 || item.index === 1;
    const isTop = item.index === 0 || item.index === 3;
    const slotHeight = isTop ? topBlockHeight : bottomBlockHeight;
    const bandTop = isTop
      ? (slotHeight <= bandHeight ? -reach + CALLOUT.outerInset + (bandHeight - slotHeight) / 2 : -(arm + armGap) - slotHeight)
      : (slotHeight <= bandHeight ? arm + armGap + (bandHeight - slotHeight) / 2 : arm + armGap);
    const top = roundCoordinate(bandTop + (slotHeight - item.height) / 2);
    const descY = roundCoordinate(top + item.title.height + CALLOUT.titleGap);
    const x = roundCoordinate(isRight ? colEdge : -colEdge);

    return {
      ...item,
      x,
      top,
      bottom: roundCoordinate(top + item.height),
      left: isRight ? x : roundCoordinate(x - item.textWidth),
      right: isRight ? roundCoordinate(x + item.textWidth) : x,
      descY,
      anchor: isRight ? "start" : "end",
    };
  });

  const minX = Math.min(-reach, ...callouts.map((c) => c.left));
  const maxX = Math.max(reach + SHADOW.x, ...callouts.map((c) => c.right));
  const minY = Math.min(-reach, ...callouts.map((c) => c.top));
  const maxY = Math.max(reach + SHADOW.y, ...callouts.map((c) => c.bottom));
  const origin = [Math.ceil(padding - minX), Math.ceil(padding - minY)];

  return {
    width: evenCeil(origin[0] + maxX + padding),
    height: evenCeil(origin[1] + maxY + padding),
    origin,
    ribbons,
    callouts,
  };
}

function ribbonFills(base, theme) {
  const lightMode = theme.mode !== "dark";
  const [light, shade] = lightMode ? [theme.colors.surface, theme.colors.strong] : [theme.colors.strong, theme.colors.surface];
  return {
    cap: mixHex(base, light, lightMode ? TONE.lightCap : TONE.darkCap),
    mid: base,
    tail: mixHex(base, shade, lightMode ? TONE.lightTail : TONE.darkTail),
  };
}

export function InterwovenCrossBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const lightMode = theme.mode !== "dark";
  const panel = colors.soft;
  const pillarColors = seriesColors(layout.ribbons.length, { palette: options.palette || colors.palette, theme });

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />
      <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
        {lightMode && (
          <g fill={colors.strong} opacity={SHADOW.opacity} transform={`translate(${SHADOW.x} ${SHADOW.y})`}>
            {layout.ribbons.map((ribbon) => (
              <g key={`shadow-${ribbon.index}`}>
                <path d={ribbon.capPath} />
                <path d={ribbon.midPath} />
                <path d={ribbon.tailPath} />
              </g>
            ))}
          </g>
        )}

        {layout.ribbons.map((ribbon) => {
          const fills = ribbonFills(pillarColors[ribbon.index], theme);
          return (
            <g key={ribbon.index}>
              <path d={ribbon.capPath} fill={fills.cap} />
              <path d={ribbon.midPath} fill={fills.mid} />
              <path d={ribbon.tailPath} fill={fills.tail} />
              <TextLines textLines={ribbon.numeral} x={ribbon.numeralX} y={ribbon.numeralY} anchor="middle" textColor={textOn(fills.cap)} />
              {ribbon.isPaletteIcon ? (
                <g>
                  <circle cx={ribbon.iconCenter[0]} cy={ribbon.iconCenter[1]} r={CROSS.iconSize / 2 + CROSS.logoPad} fill={colors.surface} />
                  <Icon icon={ribbon.icon} x={ribbon.iconX} y={ribbon.iconY} size={CROSS.iconSize} />
                </g>
              ) : (
                <Icon icon={ribbon.icon} x={ribbon.iconX} y={ribbon.iconY} size={CROSS.iconSize} color={textOn(fills.mid)} />
              )}
            </g>
          );
        })}

        {layout.callouts.map((callout) => (
          <g key={`callout-${callout.index}`}>
            <TextLines textLines={callout.title} x={callout.x} y={callout.top} anchor={callout.anchor} textColor={accentShade(pillarColors[callout.index], theme)} />
            <TextLines textLines={callout.description} x={callout.x} y={callout.descY} anchor={callout.anchor} textColor={colors.muted} />
          </g>
        ))}
      </g>
    </g>
  );
}
