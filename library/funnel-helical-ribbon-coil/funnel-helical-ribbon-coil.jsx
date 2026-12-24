import React from "react";
import {
  englishLabels,
  Callout,
  StyleShape,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  countShareText,
  evenCeil,
  intersectParts,
  itemColors,
  measureCallout,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  spreadLabels,
  styleGeometry,
  styleText,
  useTheme,
  visibleParts,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// One ribbon coils down a vertical axis, one turn per stage. A turn's front half keeps one radius, exactly proportional to
// its stage's count, so its band's page width is to scale; the turn's back half eases that radius into the next stage's.
const COIL = Object.freeze({
  // Narrowest the first turn's radius is drawn, so a gentle funnel still reads as a coil.
  minTopRadius: 150,
  // Room above and below the count on a front band.
  padY: 12,
  // Room either side of the count on a front band.
  padX: 14,
  // Minimum radius relative to the padded count and the pixel clearance between ink and either edge.
  fit: 1.5,
  countClearance: 4,
  // Vertical squash of a circle seen from slightly above: how far a turn's front sits below its axis point.
  tilt: 0.3,
  // How far the band's top edge leans out (and its bottom edge in), as a share of the band's height: a cone, not a tube.
  flare: 0.16,
  // Clear canvas between one front band's lowest point and the next front's highest point.
  gap: 12,
  // Samples along each half turn of an edge.
  samples: 48,
});
// Callouts sit beyond the coil's silhouette across their own height, with a leader to their band's flank.
const LABEL = Object.freeze({ maxWidth: 168, leader: 26, clearance: 6, gap: 10, noteGap: 16 });
const MARGIN = 4;
const TURN = Math.PI * 2;

function radiusAt(radii, angle) {
  const turn = Math.min(radii.length - 1, Math.floor(angle / TURN)), local = angle - turn * TURN;
  if (local <= Math.PI || turn === radii.length - 1) return radii[turn];
  const ease = (1 - Math.cos(local - Math.PI)) / 2;
  return radii[turn] + (radii[turn + 1] - radii[turn]) * ease;
}

function levelsAcross(edge, halfWidth) {
  const levels = edge.filter(([x]) => Math.abs(x) <= halfWidth).map(([, y]) => y);
  edge.slice(1).forEach(([x, y], index) => {
    const [previousX, previousY] = edge[index];
    for (const boundary of [-halfWidth, halfWidth]) {
      if ((previousX < boundary && boundary < x) || (x < boundary && boundary < previousX)) {
        levels.push(previousY + ((boundary - previousX) / (x - previousX)) * (y - previousY));
      }
    }
  });
  return levels;
}

function coilGeometry(radii, band) {
  const flare = band * COIL.flare;
  const narrowing = Math.max(0, ...radii.slice(1).map((radius, index) => radii[index] - radius));
  const pitch = evenCeil(band + COIL.tilt * narrowing + COIL.gap);

  const edgePoint = (angle, edge) => {
    const radius = radiusAt(radii, angle) + (edge ? -flare : flare);
    return [radius * Math.cos(angle), (pitch * angle) / TURN + edge * band + COIL.tilt * radius * Math.sin(angle)];
  };
  const halfTurn = (from) => {
    const angles = Array.from({ length: COIL.samples + 1 }, (_, index) => from + (Math.PI * index) / COIL.samples);
    return [...angles.map((angle) => edgePoint(angle, 0)), ...[...angles].reverse().map((angle) => edgePoint(angle, 1))];
  };
  return { fronts: radii.map((_, index) => halfTurn(index * TURN)), halfTurn, edgePoint };
}

function countFaces(radii, counts) {
  let band = evenCeil(Math.max(...counts.map(({ height }) => height)) + COIL.padY * 2);
  const halves = counts.map(({ width }) => width / 2 + COIL.padX / 2);
  const maxBand = Math.min(...radii.map((radius, index) => (radius - halves[index]) / COIL.flare));
  while (band <= maxBand) {
    const { fronts, halfTurn, edgePoint } = coilGeometry(radii, band);
    const windows = fronts.map((front, index) => {
      const edgeLength = COIL.samples + 1;
      const top = Math.max(...levelsAcross(front.slice(0, edgeLength), halves[index]));
      const bottom = Math.min(...levelsAcross(front.slice(edgeLength), halves[index]));
      return { top, bottom };
    });
    const shortfall = Math.max(...windows.map(({ top, bottom }, index) => counts[index].height + COIL.countClearance * 2 - (bottom - top)));
    if (shortfall <= 0) {
      const faces = counts.map((count, index) => {
        const { top, bottom } = windows[index];
        const half = halves[index], y = (top + bottom - count.height) / 2;
        const box = [[-half, y - 3], [half, y - 3], [half, y + count.height + 3], [-half, y + count.height + 3]];
        if (visibleParts(box, [fronts[index]]).length || fronts.slice(0, index).some((upper) => intersectParts(box, upper).length)) {
          throw new TextFitError(`Stage ${index + 1}'s count must fit its front band`);
        }
        return { count, top: y };
      });
      const backs = radii.slice(1).map((_, index) => halfTurn(index * TURN + Math.PI));
      return { band, fronts, backs, faces, edgePoint };
    }
    band = evenCeil(band + shortfall);
  }
  throw new TextFitError("Stage counts must fit across their front bands");
}

export function layoutCoilFunnel({ unit, stages }, measureText, options, localize = englishLabels) {
  const text = styleText(options);
  const format = amountFormatter(stages.map((stage) => stage.count), undefined, localize.language);
  const counts = stages.map((stage) => measureLines([format(stage.count)], { style: text.title, measureText }));
  const scale = Math.max(COIL.minTopRadius / stages[0].count, ...counts.map((count, index) => ((count.width / 2 + COIL.padX) * COIL.fit) / stages[index].count));
  const radii = stages.map((stage) => stage.count * scale);
  const { band, fronts, backs, faces, edgePoint } = countFaces(radii, counts);

  const titleStyle = { title: text.title, description: TYPE_SCALE.small, gap: 2 };
  const allPoints = [...fronts, ...backs].flat();
  const extentAcross = (top, bottom) => Math.max(0, ...allPoints.filter(([, y]) => y >= top - LABEL.clearance && y <= bottom + LABEL.clearance).map(([x]) => Math.abs(x)));
  const callouts = stages.map((stage, index) => {
    const description = index ? localize("{0} of previous", [countShareText(stage.count, stages[index - 1].count, localize.language)]) : undefined;
    const callout = measureCallout({ title: stage.title, description }, {
      maxWidth: wordFitWidth(stage.title, text.title, { maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
      measureText,
      style: titleStyle,
    });
    const left = index % 2 === 0, angle = index * TURN + (left ? Math.PI : 0);
    const [anchorX, edgeY] = edgePoint(angle, 0);
    return { index, callout, side: left ? "left" : "right", anchorX, anchorY: edgeY + band / 2 };
  });
  ["left", "right"].forEach((side) => {
    const group = callouts.filter((entry) => entry.side === side);
    const tops = spreadLabels(group.map((entry) => ({ center: entry.anchorY - entry.callout.lineY + entry.callout.height / 2, height: entry.callout.height })), { top: -Infinity, gap: LABEL.gap });
    group.forEach((entry, position) => {
      const top = tops[position];
      const silhouette = extentAcross(Math.min(top, entry.anchorY), Math.max(top + entry.callout.height, entry.anchorY));
      const reach = Math.max(silhouette, Math.abs(entry.anchorX)) + LABEL.leader;
      entry.y = top;
      entry.x = side === "left" ? -reach : reach;
    });
  });

  const note = wrapLines(localize("Band widths to scale at mid-height · counts of {0}", [unit]), { style: TYPE_SCALE.small, maxWidth: 360, wordCap: Infinity, measureText });
  const xs = [...allPoints.map(([x]) => x), ...callouts.map((entry) => entry.side === "left" ? entry.x - entry.callout.width : entry.x + entry.callout.width), -note.width / 2, note.width / 2];
  const coilBottom = Math.max(...allPoints.map(([, y]) => y), ...callouts.map((entry) => entry.y + entry.callout.height));
  const ys = [...allPoints.map(([, y]) => y), ...callouts.map((entry) => entry.y)];
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys);
  const dx = MARGIN - minX, dy = MARGIN - minY;
  const shift = (polygon) => polygon.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
  const noteY = roundCoordinate(coilBottom + dy + LABEL.noteGap);
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(noteY + note.height + MARGIN),
    centerX: roundCoordinate(dx),
    backs: backs.map(shift),
    fronts: fronts.map(shift),
    faces: faces.map((face) => ({ ...face, top: roundCoordinate(face.top + dy) })),
    callouts: callouts.map((entry) => ({
      ...entry,
      x: roundCoordinate(entry.x + dx),
      y: roundCoordinate(entry.y + dy),
      anchorX: roundCoordinate(entry.anchorX + dx),
      anchorY: roundCoordinate(entry.anchorY + dy),
    })),
    note,
    noteY,
  };
}

export function CoilFunnelBody({ layout, options }) {
  const theme = useTheme(),
    count = layout.fronts.length,
    accent = options.accent ?? theme.colors.accent,
    colors = options.colors === "palette"
      ? itemColors(count, { colors: "palette", palette: options.palette || theme.colors.palette })
      : rampColors(accent, count, { faintest: 0.72, deepest: 0.04, theme }),
    inner = theme.mode === "dark" ? theme.colors.surface : theme.colors.strong,
    treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact" });
  return (
    <g>
      {layout.backs.map((points, index) => (
        <StyleShape key={`back-${index}`} points={points} color={mixHex(colors[index], inner, 0.3)} treatment={treatment} radius={0} />
      ))}
      {layout.fronts.map((points, index) => ({ points, index })).reverse().map(({ points, index }) => (
        <StyleShape key={`front-${index}`} points={points} color={colors[index]} treatment={treatment} radius={0} light="round">
          <TextLines textLines={layout.faces[index].count} x={layout.centerX} y={layout.faces[index].top} anchor="middle" />
        </StyleShape>
      ))}
      {layout.callouts.map((entry) => (
        <Callout key={entry.index} callout={entry.callout} side={entry.side} x={entry.x} y={entry.y} anchorX={entry.anchorX} anchorY={entry.anchorY} route="straight" />
      ))}
      <TextLines textLines={layout.note} x={layout.centerX} y={layout.noteY} anchor="middle" textColor={theme.colors.muted} />
    </g>
  );
}
