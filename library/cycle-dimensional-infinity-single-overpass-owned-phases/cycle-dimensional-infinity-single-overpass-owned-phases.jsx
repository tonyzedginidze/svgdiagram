import React from "react";
import {
  Connector,
  DESIGN_STYLE_OPTIONS,
  SOLID_FACE_RADIUS,
  StyleShape,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  evenCeil,
  intersectParts,
  isometricProjection,
  prismFaceFills,
  roundCoordinate,
  styleGeometry,
  textOn,
  useTheme,
  visibleParts,
  wrapLines,
  styleText,
} from "svgdiagram-ai/kit";

const ROUTE = Object.freeze({ xRadius: 220, yRadius: 84, width: 64, thickness: 16,
  underpass: 42, flatAngle: 14, rampAngle: 36, sampleAngle: 3, attempts: 15, margin: 16 });
const LABEL = Object.freeze({ width: 140, wordCap: 280, inset: 10, phaseInset: 8 });
const HEAD = Object.freeze({ length: 8, halfWidth: 4 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));
const STAGES = Object.freeze([[540, 630], [270, 360], [360, 450], [450, 540]]);
const rectangle = ({ x, y, width, height }, inset = 0) => [[x - inset, y - inset], [x + width + inset, y - inset],
  [x + width + inset, y + height + inset], [x - inset, y + height + inset]];

function underpassDepth(angle) {
  const distance = Math.abs(((angle - 540 + 180) % 360 + 360) % 360 - 180);
  if (distance <= ROUTE.flatAngle) return ROUTE.underpass;
  if (distance >= ROUTE.rampAngle) return 0;
  const remaining = 1 - (distance - ROUTE.flatAngle) / (ROUTE.rampAngle - ROUTE.flatAngle);
  return ROUTE.underpass * remaining * remaining * (3 - 2 * remaining);
}

function routeSample(angle, xRadius, yRadius, width, side = 0) {
  const radians = angle * Math.PI / 180;
  const dx = xRadius * Math.cos(radians), dy = -2 * yRadius * Math.cos(2 * radians);
  const speed = Math.hypot(dx, dy);
  return { angle, depth: underpassDepth(angle),
    x: xRadius * Math.sin(radians) - dy / speed * width / 2 * side,
    y: -yRadius * Math.sin(2 * radians) + dx / speed * width / 2 * side };
}

function sampleAngles(start, end) {
  const angles = [start];
  for (let angle = start + ROUTE.sampleAngle; angle < end; angle += ROUTE.sampleAngle) angles.push(angle);
  return [...angles, end];
}

function arrowFootprint(from, tip) {
  const length = Math.hypot(tip[0] - from[0], tip[1] - from[1]);
  if (length < HEAD.length * 2) throw new TextFitError("A process arrow needs a visible shaft before its complete head");
  const [ux, uy] = [(tip[0] - from[0]) / length, (tip[1] - from[1]) / length];
  const base = [tip[0] - ux * HEAD.length, tip[1] - uy * HEAD.length];
  const shaft = [[from[0] - uy * 0.75, from[1] + ux * 0.75], [base[0] - uy * 0.75, base[1] + ux * 0.75],
    [base[0] + uy * 0.75, base[1] - ux * 0.75], [from[0] + uy * 0.75, from[1] - ux * 0.75]];
  return { shaft, head: [tip, [base[0] - uy * HEAD.halfWidth, base[1] + ux * HEAD.halfWidth],
    [base[0] + uy * HEAD.halfWidth, base[1] - ux * HEAD.halfWidth]] };
}

export function layoutInfinityProcess({ loops, stages }, measureText, options) {
  const textStyle = styleText(options);
  const titles = stages.map(stage => wrapLines(stage.title, { style: textStyle.title,
    maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText }));
  const names = loops.map(name => wrapLines(name, { style: TYPE_SCALE.smallStrong,
    maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText }));
  const width = evenCeil(Math.max(ROUTE.width, ...titles.map(text => Math.hypot(text.width, text.height) + LABEL.inset * 2)));

  function place(xRadius, yRadius, offsetX = 0, offsetY = 0) {
    const project = isometricProjection({ x: offsetX, y: offsetY, unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
    const at = (sample, extraDepth = 0) => project([sample.x / 2 - sample.depth - extraDepth, -sample.x / 2, -sample.y]);
    const sample = (angle, side = 0) => {
      const source = routeSample(angle, xRadius, yRadius, width, side);
      return { ...source, front: at(source), back: at(source, ROUTE.thickness) };
    };
    const sweep = (start, end, kind) => {
      const angles = sampleAngles(start, end);
      const left = angles.map(angle => sample(angle, 1));
      const right = angles.map(angle => sample(angle, -1));
      const walls = [];
      for (const [boundary, points] of [[1, left], [-1, [...right].reverse()]]) {
        for (let index = 0; index < points.length - 1; index++) {
          const first = points[index], second = points[index + 1];
          const [dx, dy] = [second.front[0] - first.front[0], second.front[1] - first.front[1]];
          if (dy * ROUTE.thickness - dx * ROUTE.thickness / Math.sqrt(3) <= 0) continue;
          const middle = (first.angle + second.angle) / 2;
          const leftLobe = ((middle - 180) % 360 + 360) % 360 < 180;
          const facing = (boundary === 1) === leftLobe ? "outer" : "inner";
          const previous = walls.at(-1);
          if (previous?.boundary === boundary && previous.facing === facing && previous.lastIndex === index - 1) {
            previous.front.push(second.front); previous.back.push(second.back); previous.lastIndex = index;
          } else walls.push({ boundary, facing, lastIndex: index,
            front: [first.front, second.front], back: [first.back, second.back] });
        }
      }
      return { kind, start, end, left, right, points: [...left.map(point => point.front), ...right.map(point => point.front).reverse()],
        walls: walls.map(wall => ({ facing: wall.facing, points: [...wall.front, ...wall.back.reverse()] })) };
    };
    const volumes = [sweep(450, 630, "return"), sweep(270, 450, "bridge")];
    const logical = STAGES.map(([start, end], index) => {
      const left = sampleAngles(start, end).map(angle => sample(angle, 1));
      const right = sampleAngles(start, end).map(angle => sample(angle, -1));
      const center = sample((start + end) / 2);
      const text = titles[index];
      const arrowAngles = index === 3 ? [end - 31, end - 19] : [end - 20, end - 7];
      const from = sample(arrowAngles[0]).front, tip = sample(arrowAngles[1]).front;
      return { index, start, end, left, right, volume: index === 0 || index === 3 ? 0 : 1,
        points: [...left.map(point => point.front), ...right.map(point => point.front).reverse()],
        caption: { text, x: roundCoordinate(center.front[0] - text.width / 2),
          y: roundCoordinate(center.front[1] - text.height / 2), width: text.width, height: text.height },
        arrow: { from, tip, ...arrowFootprint(from, tip) } };
    });
    logical.forEach(stage => {
      const caption = rectangle(stage.caption, 4);
      const marks = [caption, stage.arrow.shaft, stage.arrow.head];
      if (marks.some(mark => visibleParts(mark, [stage.points]).length)) {
        throw new TextFitError(`The complete ${stages[stage.index].title} caption or arrow leaves its owned route section`);
      }
      if ([stage.arrow.shaft, stage.arrow.head].some(mark => intersectParts(mark, caption).length)) {
        throw new TextFitError(`The ${stages[stage.index].title} direction arrow touches its caption`);
      }
      const laterFaces = volumes.slice(stage.volume + 1).flatMap(volume => [volume.points, ...volume.walls.map(wall => wall.points)]);
      if (marks.some(mark => laterFaces.some(face => intersectParts(mark, face).length))) {
        throw new TextFitError(`The overpass hides the ${stages[stage.index].title} caption or arrow`);
      }
    });
    const crossing = intersectParts(volumes[0].points, volumes[1].points);
    if (crossing.length !== 1 || crossing[0].length !== 1) {
      throw new TextFitError("The continuous route must retain exactly one projected over/under crossing");
    }
    const silhouettes = volumes.flatMap(volume => [volume.points, ...volume.walls.map(wall => wall.points)]);
    const phases = names.map((text, index) => ({ text,
      x: roundCoordinate(offsetX + (index ? 1 : -1) * xRadius * 0.64 - text.width / 2),
      y: roundCoordinate(offsetY - text.height / 2), width: text.width, height: text.height }));
    phases.forEach(phase => {
      if (silhouettes.some(face => intersectParts(rectangle(phase, LABEL.phaseInset), face).length)) {
        throw new TextFitError(`Phase ${phase.text.lines.join(" ")} does not fit inside its actual opening`);
      }
    });
    return { volumes, logical, phases, crossing, silhouettes, xRadius, yRadius, routeWidth: width,
      thickness: ROUTE.thickness, underpass: ROUTE.underpass, offsetX, offsetY };
  }

  let initial, lastError;
  for (let attempt = 0; attempt < ROUTE.attempts; attempt++) {
    try {
      initial = place(Math.max(ROUTE.xRadius, width * 3.5) + attempt * 12, Math.max(ROUTE.yRadius, width * 1.35) + attempt * 4);
      break;
    } catch (error) {
      if (!(error instanceof TextFitError)) throw error;
      lastError = error;
    }
  }
  if (!initial) throw lastError;
  const points = [...initial.silhouettes.flat(), ...initial.phases.flatMap(phase => rectangle(phase))];
  const minX = Math.min(...points.map(point => point[0])), maxX = Math.max(...points.map(point => point[0]));
  const minY = Math.min(...points.map(point => point[1])), maxY = Math.max(...points.map(point => point[1]));
  return {
    ...place(initial.xRadius, initial.yRadius, roundCoordinate(ROUTE.margin - minX), roundCoordinate(ROUTE.margin - minY)),
    width: evenCeil(maxX - minX + ROUTE.margin * 2), height: evenCeil(maxY - minY + ROUTE.margin * 2),
  };
}

export function InfinityProcessBody({ layout, options }) {
  const theme = useTheme();
  const fills = prismFaceFills(options.accent ?? theme.colors.accent, theme);
  const ink = textOn(fills.left);
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height}
      fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.volumes.map((volume, index) => <g key={volume.kind}>
      {volume.walls.map((wall, wallIndex) => <StyleShape key={wallIndex} points={wall.points}
        color={wall.facing === "inner" ? fills.right : fills.top} treatment={treatment}
        radius={SOLID_FACE_RADIUS} light="round" />)}
      <StyleShape points={volume.points} color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright">
        {layout.logical.filter(stage => stage.volume === index).map(stage => <g key={stage.index}>
          <TextLines textLines={stage.caption.text} x={stage.caption.x} y={stage.caption.y} />
          <Connector x1={stage.arrow.from[0]} y1={stage.arrow.from[1]} x2={stage.arrow.tip[0]} y2={stage.arrow.tip[1]}
            color={ink} lineWidth={1.5} head={HEAD} />
        </g>)}
      </StyleShape>
    </g>)}
    {layout.phases.map((phase, index) => <TextLines key={index} textLines={phase.text}
      x={phase.x} y={phase.y} textColor={theme.colors.muted} />)}
  </g>;
}
