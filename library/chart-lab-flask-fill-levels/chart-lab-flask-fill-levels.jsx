import React from "react";
import {
  englishLabels,
  Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, measureLines, mixHex, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every vessel is drawn in a box width wide and height tall; columns stand gap apart with the text below.
const VESSEL = Object.freeze({ width: 150, height: 230, gap: 56, glass: 7, rim: 9, highlight: 6, shade: 0.14, tick: 12, tickLine: 2, arcSteps: 24 });
const TEXT = Object.freeze({ gap: 18, width: 200, wordCap: 330, titleGap: 4, valueGap: 8 });
const QUARTERS = [0.25, 0.5, 0.75];

// The glassware in turn, as outlines in the vessel box: a conical flask, a round-bottom flask, a beaker, a cylinder.
function vesselOutline(kind, w, h) {
  if (kind === 0) return [[w * 0.36, 0], [w * 0.64, 0], [w * 0.64, h * 0.32], [w, h * 0.94], [w * 0.95, h], [w * 0.05, h], [0, h * 0.94], [w * 0.36, h * 0.32]];
  if (kind === 1) {
    const r = w * 0.48, cx = w / 2, cy = h - r, neck = w * 0.13, shoulder = Math.acos(neck / r);
    const arc = Array.from({ length: VESSEL.arcSteps + 1 }, (_, step) => {
      const angle = -shoulder + (Math.PI + 2 * shoulder) * step / VESSEL.arcSteps;
      return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
    });
    return [[cx - neck, 0], [cx + neck, 0], ...arc];
  }
  if (kind === 2) return [[w * 0.04, h * 0.14], [w * 0.96, h * 0.14], [w * 0.9, h], [w * 0.1, h]];
  return [[w * 0.32, 0], [w * 0.68, 0], [w * 0.68, h * 0.93], [w * 0.86, h], [w * 0.14, h], [w * 0.32, h * 0.93]];
}

function polygonArea(points) {
  return Math.abs(points.reduce((sum, [x, y], index) => sum + x * points[(index + 1) % points.length][1] - points[(index + 1) % points.length][0] * y, 0)) / 2;
}

// The part of a polygon at or below the line y = level (page y grows downward).
function below(points, level) {
  const kept = [];
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    const inside = point[1] >= level, nextInside = next[1] >= level;
    if (inside) kept.push(point);
    if (inside !== nextInside) {
      const t = (level - point[1]) / (next[1] - point[1]);
      kept.push([point[0] + (next[0] - point[0]) * t, level]);
    }
  });
  return kept;
}

// The level whose liquid holds share of the vessel's area, found by bisection.
function levelFor(points, share) {
  const total = polygonArea(points), ys = points.map(([, y]) => y);
  let top = Math.min(...ys), bottom = Math.max(...ys);
  if (share >= 1) return top;
  for (let step = 0; step < 40; step++) {
    const middle = (top + bottom) / 2, part = below(points, middle);
    if ((part.length >= 3 ? polygonArea(part) : 0) / total > share) top = middle;
    else bottom = middle;
  }
  return (top + bottom) / 2;
}

const pathOf = (points) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}Z`;

export function layoutLabFlasks({ metrics }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(metrics.map(({ value }) => value), { suffix: "%" }, localize.language);
  const texts = metrics.map((metric) => {
    const title = wrapLines(metric.title, { style: style.title, maxWidth: TEXT.width, wordCap: TEXT.wordCap, measureText });
    const description = wrapLines(metric.description, { style: TYPE_SCALE.small, maxWidth: TEXT.width, wordCap: TEXT.wordCap, measureText });
    const value = measureLines([format(metric.value)], { style: TYPE_SCALE.display, measureText });
    return { title, description, value, height: title.height + TEXT.titleGap + description.height };
  });
  const column = Math.max(VESSEL.width, TEXT.width, ...texts.map(({ title, description, value }) => Math.max(title.width, description.width, value.width)));
  const top = padding + VESSEL.rim;
  const vessels = metrics.map((metric, index) => {
    const x = padding + index * (column + VESSEL.gap) + (column - VESSEL.width) / 2;
    const outline = vesselOutline(index % 4, VESSEL.width, VESSEL.height).map(([px, py]) => [x + px, top + py]);
    const level = levelFor(outline, metric.value / 100);
    const liquid = metric.value > 0 ? below(outline, level) : null;
    const ys = outline.map(([, y]) => y), bottom = Math.max(...ys);
    const horizontalBounds = (y) => outline.flatMap(([left, startY], at) => {
      const [right, endY] = outline[(at + 1) % outline.length];
      if (Math.min(startY, endY) > y || Math.max(startY, endY) < y || startY === endY) return [];
      return [left + (right - left) * (y - startY) / (endY - startY)];
    });
    const ticks = QUARTERS.map((share) => {
      const y = levelFor(outline, share);
      const right = Math.max(...horizontalBounds(y));
      return { x1: roundCoordinate(right - VESSEL.tick), x2: roundCoordinate(right - VESSEL.glass / 2), y: roundCoordinate(y) };
    });
    const text = texts[index], center = x + VESSEL.width / 2;
    const interiorY = bottom - TEXT.valueGap * 2 - text.value.height;
    const fitsVesselAt = (yTop) => {
      const yBottom = yTop + text.value.height;
      const checkpoints = [yTop, yBottom, ...ys.filter((y) => y > yTop && y < yBottom)];
      return checkpoints.every((y) => {
        const bounds = horizontalBounds(y);
        return bounds.length > 0
          && Math.min(...bounds) <= center - text.value.width / 2 - VESSEL.glass
          && Math.max(...bounds) >= center + text.value.width / 2 + VESSEL.glass;
      });
    };
    const valueInside = liquid && interiorY >= level + TEXT.valueGap && fitsVesselAt(interiorY);
    const aboveLiquid = level - TEXT.valueGap - text.value.height;
    const aboveVessel = top - VESSEL.rim / 2 - TEXT.valueGap - text.value.height;
    const valueY = valueInside ? interiorY : fitsVesselAt(aboveLiquid) ? aboveLiquid : aboveVessel;
    return {
      index, center, text, outline: pathOf(outline), liquid: liquid && pathOf(liquid), level: roundCoordinate(level), ticks, valueInside,
      valueY: roundCoordinate(valueY), shadeX: roundCoordinate(center), box: { x, y: top, bottom },
      neckTop: { x1: outline[0][0] - VESSEL.rim / 2, x2: outline[1][0] + VESSEL.rim / 2, y: roundCoordinate(outline[0][1]) },
      highlight: { x: roundCoordinate(x + VESSEL.width * (index % 4 === 3 ? 0.4 : index % 4 === 1 ? 0.24 : 0.2)), y1: roundCoordinate(top + VESSEL.height * (index % 4 === 2 ? 0.24 : 0.5)), y2: roundCoordinate(top + VESSEL.height * 0.86) },
      titleY: roundCoordinate(top + VESSEL.height + TEXT.gap),
    };
  });
  const textHeight = Math.max(...texts.map((text) => text.height));
  const minValueY = Math.min(...vessels.map((vessel) => vessel.valueY));
  const shift = Math.max(0, padding - minValueY);
  return {
    width: evenCeil(padding * 2 + metrics.length * column + (metrics.length - 1) * VESSEL.gap),
    height: evenCeil(top + VESSEL.height + TEXT.gap + textHeight + padding + shift), shift: roundCoordinate(shift), vessels,
  };
}

export function LabFlasksBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.vessels.length, { palette: options.palette || colors.palette, theme });
  const glass = mixHex(colors.edge, colors.muted, 0.3), inside = mixHex(colors.surface, colors.soft, 0.4);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={layout.shift ? `translate(0 ${layout.shift})` : undefined}>
      {layout.vessels.map((vessel) => {
        const tone = tones[vessel.index], clip = scopedId("flask-liquid", [vessel.outline, vessel.level]);
        return <g key={vessel.index}>
          <path d={vessel.outline} fill={inside} />
          {vessel.liquid && <>
            <defs><clipPath id={clip}><path d={vessel.liquid} /></clipPath></defs>
            <path d={vessel.liquid} fill={tone} />
            <rect x={vessel.shadeX} y={vessel.level} width={VESSEL.width} height={vessel.box.bottom - vessel.level + VESSEL.glass} fill={mixHex(tone, colors.strong, VESSEL.shade)} clipPath={`url(#${clip})`} />
          </>}
          <line x1={vessel.highlight.x} y1={vessel.highlight.y1} x2={vessel.highlight.x} y2={vessel.highlight.y2} stroke={colors.surface} strokeOpacity={0.55} strokeWidth={VESSEL.highlight} strokeLinecap="round" />
          {vessel.ticks.map((tick, index) => <line key={index} x1={tick.x1} y1={tick.y} x2={tick.x2} y2={tick.y} stroke={glass} strokeWidth={VESSEL.tickLine} strokeLinecap="round" />)}
          <path d={vessel.outline} fill="none" stroke={glass} strokeWidth={VESSEL.glass} strokeLinejoin="round" />
          <line x1={roundCoordinate(vessel.neckTop.x1)} y1={vessel.neckTop.y} x2={roundCoordinate(vessel.neckTop.x2)} y2={vessel.neckTop.y} stroke={glass} strokeWidth={VESSEL.rim} strokeLinecap="round" />
          <TextLines textLines={vessel.text.value} x={vessel.center} y={vessel.valueY} anchor="middle" textColor={vessel.valueInside ? textOn(tone) : colors.strong} />
          <TextLines textLines={vessel.text.title} x={vessel.center} y={vessel.titleY} anchor="middle" textColor={colors.strong} />
          <TextLines textLines={vessel.text.description} x={vessel.center} y={vessel.titleY + vessel.text.title.height + TEXT.titleGap} anchor="middle" textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}
