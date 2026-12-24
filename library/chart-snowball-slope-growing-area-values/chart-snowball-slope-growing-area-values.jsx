import React from "react";
import {
  englishLabels,
  Surface, TextLines, TYPE_SCALE, amountFormatter, evenCeil, mixHex, roundCoordinate, scopedId, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The largest ball's radius; every other radius follows from its value's share of the largest area.
const BALL = Object.freeze({ radius: 74, minimumRadius: 3, gap: 30 });
// The slope: its fall in degrees, its run past the first and last ball, and the depth of snow drawn under it.
const SLOPE = Object.freeze({ degrees: 15, lead: 46, tail: 54, depth: 70, labelDrop: 14 });
const VALUE = Object.freeze({ gap: 8 });
const NOTE = Object.freeze({ maxWidth: 420 });
const PADDING = 24;

export function snowballRadii(values) {
  const largest = Math.max(...values);
  return values.map((value) => BALL.radius * Math.sqrt(value / largest));
}

export const minimumSnowballRadius = BALL.minimumRadius;

export function layoutSnowball({ bars, prefix, suffix }, measureText, localize = englishLabels) {
  const values = bars.map((bar) => bar.value);
  const format = amountFormatter(values, { prefix, suffix }, localize.language);
  const angle = (SLOPE.degrees * Math.PI) / 180, along = [Math.cos(angle), Math.sin(angle)], up = [Math.sin(angle), -Math.cos(angle)];
  const radii = snowballRadii(values);
  const valueLines = bars.map((bar) => wrapLines(format(bar.value), { style: TYPE_SCALE.title, maxWidth: 120, wordCap: 160, measureText }));
  const labels = bars.map((bar) => wrapLines(bar.label, { style: TYPE_SCALE.smallStrong, maxWidth: 90, wordCap: 110, measureText }));

  // Balls rest on the slope one after another: each contact point is far enough along for the balls to clear.
  let distance = SLOPE.lead + radii[0];
  let previous;
  const balls = bars.map((bar, index) => {
    if (index > 0) {
      const clearBalls = Math.sqrt((radii[index - 1] + radii[index] + BALL.gap) ** 2 - (radii[index] - radii[index - 1]) ** 2);
      const previousRight = Math.max(previous.center[0] + Math.max(previous.radius, previous.value.width / 2), previous.contact[0] + previous.label.width / 2);
      const currentLeftOffset = Math.min(up[0] * radii[index] - Math.max(radii[index], valueLines[index].width / 2), -labels[index].width / 2);
      const clearLabels = (previousRight + BALL.gap - currentLeftOffset) / along[0] - distance;
      distance += Math.max(clearBalls, clearLabels);
    }
    const contact = [distance * along[0], distance * along[1]];
    const ball = {
      index, radius: radii[index], contact,
      center: [contact[0] + up[0] * radii[index], contact[1] + up[1] * radii[index]],
      value: valueLines[index],
      label: labels[index],
    };
    previous = ball;
    return ball;
  });
  const last = balls[balls.length - 1];
  const slopeEnd = [(distance + last.radius + SLOPE.tail) * along[0], (distance + last.radius + SLOPE.tail) * along[1]];
  const top = Math.min(...balls.map((ball) => ball.center[1] - ball.radius - VALUE.gap - ball.value.height));
  const left = Math.min(0, ...balls.map((ball) => Math.min(ball.center[0] - Math.max(ball.radius, ball.value.width / 2), ball.contact[0] - ball.label.width / 2)));
  const right = Math.max(slopeEnd[0], ...balls.map((ball) => Math.max(ball.center[0] + Math.max(ball.radius, ball.value.width / 2), ball.contact[0] + ball.label.width / 2)));
  const originX = roundCoordinate(PADDING - left), originY = roundCoordinate(PADDING - top);
  const groundY = slopeEnd[1] + SLOPE.depth;
  const note = wrapLines(localize("Each snowball's area is proportional to its value."), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, measureText });

  return {
    width: evenCeil(originX + right + PADDING),
    height: evenCeil(originY + groundY + PADDING),
    originX, originY, balls, slopeEnd, groundY, along,
    note: { textLines: note, x: 16, y: roundCoordinate(groundY - 12 - note.height) },
  };
}

export function SnowballBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { balls, slopeEnd, groundY } = layout;
  const snow = mixHex(colors.soft, colors.surface, 0.2);
  const ballBase = mixHex(accent, colors.surface, 0.72);
  const ballShade = mixHex(accent, colors.surface, 0.38);
  const ballGradient = scopedId("snowball-ball", [ballBase, ballShade, light]);
  const first = balls[0], last = balls[balls.length - 1];
  const fmt = (value) => roundCoordinate(value);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <radialGradient id={ballGradient} cx={0.34} cy={0.28} r={0.85}>
        <stop offset={0} stopColor={light} /><stop offset={0.45} stopColor={ballBase} /><stop offset={1} stopColor={ballShade} />
      </radialGradient>
    </defs>
    <g transform={`translate(${layout.originX} ${layout.originY})`}>
      <polygon points={`0,0 ${fmt(slopeEnd[0])},${fmt(slopeEnd[1])} ${fmt(slopeEnd[0])},${fmt(groundY)} 0,${fmt(groundY)}`} fill={snow} />
      <line x1={0} y1={0} x2={fmt(slopeEnd[0])} y2={fmt(slopeEnd[1])} stroke={colors.line} strokeWidth={1.5} />
      <line x1={fmt(first.contact[0])} y1={fmt(first.contact[1] + 3)} x2={fmt(last.contact[0])} y2={fmt(last.contact[1] + 3)} stroke={mixHex(accent, colors.surface, 0.55)} strokeWidth={4} strokeLinecap="round" strokeDasharray="1 9" />

      {balls.map((ball) => {
        const [cx, cy] = ball.center, r = ball.radius;
        return <g key={ball.index}>
          {theme.mode === "dark" ? null : <ellipse cx={fmt(ball.contact[0] + r * 0.28)} cy={fmt(ball.contact[1] + r * 0.1)} rx={fmt(r * 0.86)} ry={fmt(Math.max(2, r * 0.13))} fill={dark} opacity={0.08} transform={`rotate(${SLOPE.degrees} ${fmt(ball.contact[0])} ${fmt(ball.contact[1])})`} />}
          <circle cx={fmt(cx)} cy={fmt(cy)} r={fmt(r)} fill={`url(#${ballGradient})`} stroke={mixHex(accent, colors.surface, 0.3)} strokeWidth={1} />
          {r > 18 ? <path d={`M${fmt(cx - r * 0.55)} ${fmt(cy + r * 0.38)}A${fmt(r * 0.75)} ${fmt(r * 0.75)} 0 0 0 ${fmt(cx + r * 0.3)} ${fmt(cy + r * 0.66)}`} fill="none" stroke={mixHex(accent, colors.surface, 0.48)} strokeWidth={1.5} strokeLinecap="round" /> : null}
          {r > 30 ? <path d={`M${fmt(cx + r * 0.2)} ${fmt(cy - r * 0.62)}A${fmt(r * 0.7)} ${fmt(r * 0.7)} 0 0 1 ${fmt(cx + r * 0.66)} ${fmt(cy - r * 0.1)}`} fill="none" stroke={mixHex(accent, colors.surface, 0.5)} strokeWidth={1.5} strokeLinecap="round" /> : null}
          <TextLines textLines={ball.value} x={fmt(cx)} y={fmt(cy - r - VALUE.gap - ball.value.height)} anchor="middle" textColor={colors.strong} />
          <TextLines textLines={ball.label} x={fmt(ball.contact[0])} y={fmt(ball.contact[1] + SLOPE.labelDrop)} anchor="middle" textColor={colors.body} />
        </g>;
      })}
      <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
    </g>
  </g>;
}
