import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Pill, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, measurePill, mixHex, offsetBand, roundCoordinate, scopedId, seriesColors, styleGeometry,
  styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The ribbon's centerline is x = pitch / PI * t + sweep * sin 2t, y = -rise * sin t: one loop per half turn of t, so one
// per step, alternately above and below the line. samples is the number of centerline points per loop.
const LOOP = Object.freeze({ pitch: 118, sweep: 92, rise: 146, samples: 56 });
// The ribbon: half its width, the panel-colored gap edge along both sides, the ground shadow's offset and strength, the
// contact shadow an over pass casts on the under pass (its reach either side of the crossing and the under pass's reach
// that clips it, both in t), how far the reverse face darkens and over which leftward heading it turns, and the half
// window, in centerline samples either side of a step boundary, over which one step's color fades into the next.
const RIBBON = Object.freeze({
  half: 15, gapEdge: 3, shadowX: 3, shadowY: 4, shadowOpacity: 0.1, crossOpacity: 0.24, crossReach: 0.3, clipReach: 0.55, crossSamples: 12,
  reverse: 0.36, reverseFrom: -0.15, reverseSpan: 0.75, blend: 3, stemShade: 0.2,
});
// The straight lead-in and lead-out, eased into the loops; the notched tail before the lead-in, the arrowhead after the
// lead-out, and how far each overlaps the ribbon so no seam shows.
const LEAD = Object.freeze({ length: 74, ease: 0.4, samples: 14, tail: 26, notch: 11, arrowLength: 30, arrowHalf: 27, overlap: 2 });
// A label's stem leaves the loop's crown and runs stem px to the step pill; the title sits pillGap past the pill.
const LABEL = Object.freeze({ width: 200, gutter: 16, stem: 20, pillGap: 8, titleGap: 3, knob: 3.5 });
const ICON = Object.freeze({ size: "lg" });

const smoothStep = (value) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};
const linePath = (points) => `M${points.map((point) => point.join(" ")).join("L")}`;
const polygonPath = (points) => `${linePath(points)}Z`;
const rounded = (point) => point.map(roundCoordinate);

// The offset from a loop's crown, in t, where its rising and falling passes cross: pitch / PI * offset = sweep * sin 2 offset.
function crossingOffset(rate) {
  let low = 1e-3, high = Math.PI / 2;
  for (let step = 0; step < 48; step++) {
    const mid = (low + high) / 2;
    if (rate * mid < LOOP.sweep * Math.sin(2 * mid)) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function cubic(p0, p1, p2, p3, count) {
  return Array.from({ length: count + 1 }, (_, index) => {
    const t = index / count, u = 1 - t;
    return [0, 1].map((axis) => u * u * u * p0[axis] + 3 * u * u * t * p1[axis] + 3 * u * t * t * p2[axis] + t * t * t * p3[axis]);
  });
}

function centroid(points) {
  let area = 0, x = 0, y = 0;
  points.forEach(([ax, ay], index) => {
    const [bx, by] = points[(index + 1) % points.length], cross = ax * by - bx * ay;
    area += cross;
    x += (ax + bx) * cross;
    y += (ay + by) * cross;
  });
  return [x / (3 * area), y / (3 * area)];
}

export function layoutFigureEightLoops({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = steps.length, rate = LOOP.pitch / Math.PI, half = RIBBON.half;
  const labels = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const pill = measurePill(String(index + 1).padStart(2, "0"), { size: "sm", measureText });
    return { title, description, pill, width: Math.max(title.width, description.width, pill.width), height: pill.height + LABEL.pillGap + title.height + LABEL.titleGap + description.height };
  });
  const sameSideReach = Math.max(...labels.slice(2).map((label, index) => (label.width + labels[index].width) / 2 + LABEL.gutter));
  const xScale = Math.max(1, sameSideReach / (2 * LOOP.pitch));
  const crownT = (index) => (index + 0.5) * Math.PI;
  const reachUp = Math.max(...labels.filter((_, index) => index % 2 === 0).map((label) => label.height));
  const reachDown = Math.max(...labels.filter((_, index) => index % 2 === 1).map((label) => label.height));
  const leftReach = Math.max(LEAD.length + LEAD.tail, ...labels.map((label, index) => label.width / 2 - xScale * rate * crownT(index)));
  const x0 = Math.round(padding + leftReach), cy = Math.round(padding + reachUp + LABEL.stem + LOOP.rise + half);

  const curve = (t) => [x0 + xScale * (rate * t + LOOP.sweep * Math.sin(2 * t)), cy - LOOP.rise * Math.sin(t)];
  const heading = (t) => {
    const dx = xScale * (rate + 2 * LOOP.sweep * Math.cos(2 * t)), dy = -LOOP.rise * Math.cos(t), length = Math.hypot(dx, dy);
    return [dx / length, dy / length];
  };
  const curveRun = (from, to, samples) => Array.from({ length: samples + 1 }, (_, index) => rounded(curve(from + (to - from) * index / samples)));

  const endT = count * Math.PI, start = curve(0), end = curve(endT), enter = heading(0), leave = heading(endT);
  const leadIn = cubic([start[0] - LEAD.length, cy], [start[0] - LEAD.length / 2, cy], [start[0] - enter[0] * LEAD.length * LEAD.ease, cy - enter[1] * LEAD.length * LEAD.ease], start, LEAD.samples);
  const leadOut = cubic(end, [end[0] + leave[0] * LEAD.length * LEAD.ease, cy + leave[1] * LEAD.length * LEAD.ease], [end[0] + LEAD.length / 2, cy], [end[0] + LEAD.length, cy], LEAD.samples);
  const samples = [
    ...leadIn.slice(0, -1).map((point) => ({ point: rounded(point), t: 0 })),
    ...Array.from({ length: count * LOOP.samples + 1 }, (_, index) => {
      const t = index * Math.PI / LOOP.samples;
      return { point: rounded(curve(t)), t };
    }),
    ...leadOut.slice(1).map((point) => ({ point: rounded(point), t: endT })),
  ];
  const points = samples.map((sample) => sample.point);
  const band = offsetBand(points, half);
  const last = points.length - 1;
  const shade = samples.map((sample, index) => {
    const [px, py] = points[Math.max(0, index - 1)], [nx, ny] = points[Math.min(last, index + 1)];
    return { step: Math.min(count - 1, Math.floor(sample.t / Math.PI)), back: smoothStep((-(nx - px) / Math.hypot(nx - px, ny - py) - RIBBON.reverseFrom) / RIBBON.reverseSpan) };
  });

  // Chunks split at each crown, so every crossing's later pass sits in a later chunk and paints over the earlier pass. Each
  // piece is a shaded quad reaching one sample into the next, or, across a step boundary, one gradient from step to step.
  const crownIndex = (index) => LEAD.samples + index * LOOP.samples + LOOP.samples / 2;
  const boundaryIndex = (index) => LEAD.samples + index * LOOP.samples;
  const splits = [0, ...steps.map((_, index) => crownIndex(index)), last];
  const fadeOf = (index) => {
    const step = Math.round((index - LEAD.samples) / LOOP.samples), boundary = boundaryIndex(step);
    return step > 0 && step < count && Math.abs(index - boundary) <= RIBBON.blend ? { step, boundary } : undefined;
  };
  const chunks = splits.slice(0, -1).map((from, chunk) => {
    const to = splits[chunk + 1];
    const pieces = Array.from({ length: to - from }, (_, offset) => {
      const index = from + offset, fade = fadeOf(index);
      if (fade && index === fade.boundary - RIBBON.blend) {
        const end = fade.boundary + RIBBON.blend + 1;
        return {
          d: polygonPath([...band.left.slice(index, end + 1), ...band.right.slice(index, end + 1).reverse()]),
          fade: { from: fade.step - 1, to: fade.step, start: points[index], end: points[end - 1] },
        };
      }
      if (fade) return undefined;
      const next = Math.min(last, index + 2);
      return {
        d: polygonPath([band.left[index], band.left[index + 1], band.left[next], band.right[next], band.right[index + 1], band.right[index]]),
        step: shade[index].step, back: (shade[index].back + shade[index + 1].back) / 2,
      };
    }).filter(Boolean);
    const left = band.left.slice(from, to + 1), right = band.right.slice(from, to + 1);
    return { pieces, edges: [linePath(left), linePath(right)], outline: polygonPath([...left, ...[...right].reverse()]) };
  });

  const crossing = crossingOffset(rate);
  const loops = steps.map((step, index) => {
    const crown = crownT(index), upper = index % 2 === 0, direction = upper ? -1 : 1;
    const window = (center, reach) => offsetBand(curveRun(center - reach, center + reach, RIBBON.crossSamples), half).points;
    const point = rounded(curve(crown + crossing));
    const eye = rounded(centroid(curveRun(crown - crossing, crown + crossing, LOOP.samples)));
    const label = labels[index], x = roundCoordinate(curve(crown)[0]), edge = cy + direction * (LOOP.rise + half);
    const blockTop = upper ? edge - LABEL.stem - label.height : edge + LABEL.stem;
    const textTop = upper ? blockTop : blockTop + label.pill.height + LABEL.pillGap;
    return {
      step, label, x, eye,
      cross: {
        id: scopedId("figure-eight-cross", [...point, half, RIBBON.clipReach]),
        clip: polygonPath(window(crown - crossing, RIBBON.clipReach)),
        shadow: polygonPath(window(crown + crossing, RIBBON.crossReach).map(([px, py]) => [roundCoordinate(px + RIBBON.shadowX), roundCoordinate(py + RIBBON.shadowY)])),
      },
      stem: { from: [x, roundCoordinate(edge)], to: [x, roundCoordinate(upper ? blockTop + label.height : blockTop)] },
      pillX: roundCoordinate(x - label.pill.width / 2),
      pillY: roundCoordinate(upper ? blockTop + label.height - label.pill.height : blockTop),
      titleY: roundCoordinate(textTop),
    };
  });

  const tailX = points[0][0], arrowX = points[last][0];
  const tail = polygonPath([[tailX + LEAD.overlap, cy - half], [tailX - LEAD.tail, cy - half], [tailX - LEAD.tail + LEAD.notch, cy], [tailX - LEAD.tail, cy + half], [tailX + LEAD.overlap, cy + half]]);
  const arrow = polygonPath([[arrowX - LEAD.overlap, cy - half], [arrowX, cy - half], [arrowX, cy - LEAD.arrowHalf], [arrowX + LEAD.arrowLength, cy], [arrowX, cy + LEAD.arrowHalf], [arrowX, cy + half], [arrowX - LEAD.overlap, cy + half]]);

  const right = Math.max(arrowX + LEAD.arrowLength, ...band.points.map(([x]) => x), ...loops.map((loop) => loop.x + loop.label.width / 2));
  const bottom = cy + LOOP.rise + half + LABEL.stem + reachDown;
  return {
    width: evenCeil(right + RIBBON.shadowX + padding), height: evenCeil(Math.max(bottom, cy + LOOP.rise + half + RIBBON.shadowY) + padding),
    chunks, loops, tail, arrow, badgeSize: BADGE_SIZES[ICON.size].badgeSize,
  };
}

export function FigureEightLoopsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const light = theme.mode !== "dark", panel = colors.soft;
  const fills = seriesColors(layout.loops.length, { palette: options.palette || colors.palette, theme });
  const reverseInk = light ? colors.strong : panel;
  const tone = (piece) => mixHex(fills[piece.step], reverseInk, RIBBON.reverse * piece.back);
  const fadeId = ({ from, to, start, end }) => scopedId("figure-eight-fade", [...start, ...end, fills[from], fills[to]]);
  const stemOf = (fill) => mixHex(fill, colors.strong, RIBBON.stemShade);
  const edge = { fill: "none", stroke: panel, strokeWidth: RIBBON.gapEdge, strokeLinecap: "round", strokeLinejoin: "round" };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />
    {light && <g fill={colors.strong} opacity={RIBBON.shadowOpacity} transform={`translate(${RIBBON.shadowX} ${RIBBON.shadowY})`}>
      {[layout.tail, layout.arrow, ...layout.chunks.map((chunk) => chunk.outline)].map((d, index) => <path key={index} d={d} />)}
    </g>}
    <path d={layout.tail} {...edge} fill={fills[0]} />
    <path d={layout.arrow} {...edge} fill={fills.at(-1)} />
    {layout.chunks.map((chunk, index) => {
      const cross = index > 0 && layout.loops[index - 1].cross;
      return <g key={index}>
        {light && cross && <g>
          <defs><clipPath id={cross.id}><path d={cross.clip} /></clipPath></defs>
          <path d={cross.shadow} fill={colors.strong} fillOpacity={RIBBON.crossOpacity} clipPath={`url(#${cross.id})`} />
        </g>}
        {chunk.pieces.map((piece, at) => piece.fade ? <g key={at}>
          <defs>
            <linearGradient id={fadeId(piece.fade)} gradientUnits="userSpaceOnUse" x1={piece.fade.start[0]} y1={piece.fade.start[1]} x2={piece.fade.end[0]} y2={piece.fade.end[1]}>
              <stop offset="0" stopColor={fills[piece.fade.from]} />
              <stop offset="1" stopColor={fills[piece.fade.to]} />
            </linearGradient>
          </defs>
          <path d={piece.d} fill={`url(#${fadeId(piece.fade)})`} />
        </g> : <path key={at} d={piece.d} fill={tone(piece)} />)}
        {chunk.edges.map((d, at) => <path key={at} d={d} {...edge} />)}
      </g>;
    })}
    {layout.loops.map((loop, index) => <g key={index}>
      <Badge icon={loop.step.icon} size={ICON.size} radius="full" x={roundCoordinate(loop.eye[0] - layout.badgeSize / 2)} y={roundCoordinate(loop.eye[1] - layout.badgeSize / 2)} color={fills[index]} />
      <Connector x1={loop.stem.from[0]} y1={loop.stem.from[1]} x2={loop.stem.to[0]} y2={loop.stem.to[1]} color={stemOf(fills[index])} lineWidth={1.5} />
      <circle cx={loop.stem.from[0]} cy={loop.stem.from[1]} r={LABEL.knob} fill={stemOf(fills[index])} />
      <Pill pill={loop.label.pill} x={loop.pillX} y={loop.pillY} color={fills[index]} variant="solid" />
      <TextLines textLines={loop.label.title} x={loop.x} y={loop.titleY} anchor="middle" textColor={accentShade(fills[index], theme)} />
      <TextLines textLines={loop.label.description} x={loop.x} y={loop.titleY + loop.label.title.height + LABEL.titleGap} anchor="middle" textColor={colors.muted} />
    </g>)}
  </g>;
}
