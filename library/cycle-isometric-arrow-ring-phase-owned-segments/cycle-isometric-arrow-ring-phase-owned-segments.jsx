import React from "react";
import {
  StyleSolid, TitleBlock, TYPE_SCALE, TextFitError, evenAngles, evenCeil,
  floorCirclePoint, isometricProjection, mixHex, prismFaces, ringSectorFaces,
  styleGeometry, useTheme, wrapTitleBlock,
  styleText,
} from "svgdiagram-ai/kit";
// Roof captions fit inside the true annular body of each arrow, away from its notch and its directional tip.
const RING = Object.freeze({ margin: 18, radius: 160, step: 8, maximum: 480, innerShare: 0.35, gap: 3, tip: 14, height: 20, plinth: 10, padding: 10 });
const TREATMENT = Object.freeze({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", cardShape: "square" });
const SLOPE = 1 / Math.sqrt(3);
const turn = (angle) => ((angle + 180) % 360 + 360) % 360 - 180;

function arrowFootprint(inner, outer, start, end) {
  const bodyEnd = end - RING.tip;
  const count = Math.max(4, Math.ceil((bodyEnd - start) / 4));
  const angles = Array.from({ length: count + 1 }, (_, index) => start + (bodyEnd - start) * index / count);
  return [
    ...angles.map((angle) => floorCirclePoint([0, 0], outer, angle)),
    floorCirclePoint([0, 0], (inner + outer) / 2, end),
    ...angles.toReversed().map((angle) => floorCirclePoint([0, 0], inner, angle)),
    floorCirclePoint([0, 0], (inner + outer) / 2, start + RING.tip * 0.55),
  ];
}

function smoothArrowFaces(project, footprint) {
  const faces = prismFaces(project, footprint, 0, RING.height);
  const arcEdges = (footprint.length - 4) / 2;
  const key = (from, to) => JSON.stringify([from, to]);
  const curves = new Map();
  const floor = footprint.map((point) => project([...point, 0]));
  for (let index = 0; index < footprint.length; index += 1) {
    const kind = index < arcEdges ? "outer" : index >= arcEdges + 2 && index < arcEdges * 2 + 2 ? "inner" : undefined;
    if (kind) curves.set(key(floor[index], floor[(index + 1) % floor.length]), kind);
  }
  const runs = [];
  for (const side of faces.sides) {
    const kind = curves.get(key(side.points[0], side.points[1]));
    const previous = runs.at(-1);
    if (kind && previous?.kind === kind && JSON.stringify(previous.bottom.at(-1)) === JSON.stringify(side.points[0])) {
      previous.bottom.push(side.points[1]);
      previous.top.push(side.points[2]);
    } else if (kind) {
      runs.push({ kind, bottom: [side.points[0], side.points[1]], top: [side.points[3], side.points[2]] });
    } else {
      runs.push({ side });
    }
  }
  return { top: faces.top, sides: runs.map((run) => run.side ?? { facing: "round", points: [...run.bottom, ...run.top.toReversed()] }) };
}

export function layoutArrowRing(parameters, measureText, options) {
  const textStyle = styleText(options);
  const stages = parameters.stages.map((stage) => wrapTitleBlock(stage, {
    maxWidth: 110, wordCap: Infinity, measureText,
    style: { title: textStyle.title, description: TYPE_SCALE.small, gap: 5 },
  }));
  const centers = evenAngles(stages.length);
  const span = 360 / stages.length;
  const origin = isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 });
  let radius = RING.radius;
  function captionsFit(outer) {
    const inner = outer * RING.innerShare, middle = (inner + outer) / 2;
    return stages.every((text, index) => {
      const [x, y] = origin([...floorCirclePoint([0, 0], middle, centers[index]), RING.height]);
      return [[x - text.width / 2 - RING.padding, y - text.height / 2 - RING.padding], [x + text.width / 2 + RING.padding, y - text.height / 2 - RING.padding], [x + text.width / 2 + RING.padding, y + text.height / 2 + RING.padding], [x - text.width / 2 - RING.padding, y + text.height / 2 + RING.padding]].every(([pageX, pageY]) => {
        const depth = (pageY + RING.height) / SLOPE;
        const u = (depth + pageX) / 2, v = (depth - pageX) / 2;
        const distance = Math.hypot(u, v), angle = Math.atan2(v, u) * 180 / Math.PI - 225;
        return distance >= inner && distance <= outer && Math.abs(turn(angle - centers[index])) <= span / 2 - RING.tip - RING.gap;
      });
    });
  }
  while (!captionsFit(radius) && radius < RING.maximum) radius += RING.step;
  if (!captionsFit(radius)) throw new TextFitError("The phase captions need more space inside their arrow sectors");
  const inner = radius * RING.innerShare;
  function place(project) {
    const volumes = stages.map((text, index) => {
      const angle = centers[index], start = angle - span / 2 + RING.gap, end = angle + span / 2 - RING.gap;
      const footprint = arrowFootprint(inner, radius, start, end);
      const [x, y] = project([...floorCirclePoint([0, 0], (inner + radius) / 2, angle), RING.height]);
      return { index, text, faces: smoothArrowFaces(project, footprint), x, y: y - text.height / 2, nearness: Math.max(...footprint.map(([u, v]) => u + v)) };
    }).sort((first, second) => first.nearness - second.nearness);
    return { floors: [0, 180].map((start) => ringSectorFaces(project, [0, 0, -RING.plinth], inner - 8, radius + 8, start, start + 180, RING.plinth)), volumes };
  }
  const draft = place(origin);
  const points = [...draft.floors.flatMap((floor) => [...floor.top, ...floor.sides.flatMap((side) => side.points)]), ...draft.volumes.flatMap((volume) => [...volume.faces.top, ...volume.faces.sides.flatMap((side) => side.points)])];
  const minX = Math.min(...points.map(([x]) => x)), maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y)), maxY = Math.max(...points.map(([, y]) => y));
  return { ...place(isometricProjection({ x: RING.margin - minX, y: RING.margin - minY, unitX: 1, unitZ: 1 })), width: evenCeil(maxX - minX + RING.margin * 2), height: evenCeil(maxY - minY + RING.margin * 2), radius };
}
export function ArrowRingBody({ layout, accent }) {
  const theme = useTheme(), treatment = styleGeometry(TREATMENT);
  return <g>
    {layout.floors.map((floor, index) => <StyleSolid key={index} faces={floor} color={theme.colors.edge} treatment={treatment} />)}
    {layout.volumes.map((volume) => <StyleSolid key={volume.index} faces={volume.faces} color={mixHex(accent, theme.colors.surface, 0.4)} treatment={treatment} labels={{ top: <TitleBlock titleBlock={volume.text} x={volume.x} y={volume.y} anchor="middle" /> }} />)}
  </g>;
}
