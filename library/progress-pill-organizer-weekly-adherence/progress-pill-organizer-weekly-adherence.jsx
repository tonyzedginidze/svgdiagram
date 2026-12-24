import React from "react";
import {
  englishLabels,
  LegendItem, STATUS_TONES, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, boxFaces, contactShadow, countShareText, evenCeil,
  extrusionFaces, flatFaceTransform, intersectParts, measureLegendItem, measureLines, mixHex, paletteColor, prismFaceFills, roundCoordinate, scopedId, styleGeometry, styleText,
  uprightFaceTransform, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

export const DOSE_KINDS = Object.freeze(["done", "missed", "upcoming"]);

// The view turns yaw from straight on, so the organizer's right end shows, and looks down at pitch.
const VIEW = Object.freeze({ yaw: (16 * Math.PI) / 180, pitch: (44 * Math.PI) / 180 });
// A compartment is width along its tier and depth front to back; rim is the wall around its well, well how deep it sinks.
const CELL = Object.freeze({ width: 66, depth: 58, rim: 6, well: 14 });
// The front tier stands front high and each tier behind one compartment depth higher, so an upright lid reaches the next
// tier's edge; end is the solid past the last column, the routine plate is at least plateMin wide and reserves pad on both sides,
// and the contact shadow spreads contact past the footprint.
const BODY = Object.freeze({ front: 60, end: 8, pad: 12, plateMin: 70, contact: 5 });
// Lids are thickness thick, inset from each column edge, and let what lies under them show through at opacity.
const LID = Object.freeze({ thickness: 5, inset: 2, opacity: 0.58, letterPad: 6 });
// A full compartment holds one round tablet and one caplet, placed in well-local [u, v] from the well's back left corner.
const PILL = Object.freeze({
  tablet: { at: [13, 12], radius: 8, height: 5, sides: 16 },
  caplet: { at: [32, 19], length: 26, width: 11, height: 6, turn: -0.45, sides: 6 },
});
// The key sits gap below the organizer, entries spread apart, each text at most width wide.
const KEY = Object.freeze({ gap: 22, spread: 28, width: 170 });
const KEY_TEXT = Object.freeze({ done: ["Done", "Lid open, empty"], missed: ["Missed", "Shut, dose left in"], upcoming: ["Upcoming", "Shut, not yet due"] });

const viewAt = (x, y) => {
  const [cosYaw, sinYaw, sinPitch, cosPitch] = [Math.cos(VIEW.yaw), Math.sin(VIEW.yaw), Math.sin(VIEW.pitch), Math.cos(VIEW.pitch)];
  return ([u, v, z]) => [roundCoordinate(x + u * cosYaw - v * sinYaw), roundCoordinate(y + (u * sinYaw + v * cosYaw) * sinPitch - z * cosPitch)];
};

function tabletRing({ at: [u, v], radius, sides }) {
  return Array.from({ length: sides }, (_, index) => {
    const angle = (index * 2 * Math.PI) / sides;
    return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
  });
}

function capletRing({ at: [u, v], length, width, turn, sides }) {
  const radius = width / 2, reach = length / 2 - radius;
  const outline = [1, -1].flatMap((end) => Array.from({ length: sides + 1 }, (_, index) => {
    const angle = (end > 0 ? -Math.PI / 2 : Math.PI / 2) + (Math.PI * index) / sides;
    return [end * reach + radius * Math.cos(angle), radius * Math.sin(angle)];
  }));
  return outline.map(([a, b]) => [u + a * Math.cos(turn) - b * Math.sin(turn), v + a * Math.sin(turn) + b * Math.cos(turn)]);
}

function extentOf(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

const boxPoints = (faces) => [faces.top, faces.left, faces.right].flat();

export function layoutPillOrganizer({ periods, slots }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const cosYaw = Math.cos(VIEW.yaw), cosPitch = Math.cos(VIEW.pitch);
  const tiers = slots.length, columns = periods.length;
  const baseLetterWidth = (CELL.width - 2 * LID.inset) * cosYaw - 2 * LID.letterPad;
  const longestPeriod = Math.max(...periods.map((period) => wordFitWidth(period, style.title, { maxWidth: baseLetterWidth, wordCap: Infinity, measureText })));
  const cellWidth = longestPeriod > baseLetterWidth ? Math.ceil((longestPeriod + 2 * LID.letterPad) / cosYaw + 2 * LID.inset) : CELL.width;
  const kinds = slots.flatMap((slot) => slot.values);
  const done = kinds.filter((kind) => kind === "done").length, due = kinds.filter((kind) => kind !== "upcoming").length;
  const share = wrapLines(localize("{0} done", [countShareText(done, due, localize.language)]), { style: style.title, maxWidth: columns * cellWidth * cosYaw, measureText });
  const tally = wrapLines(localize("{0} of {1} due so far", [done, due]), { style: TYPE_SCALE.small, maxWidth: columns * cellWidth * cosYaw, measureText });
  const frontHeight = Math.max(BODY.front, Math.ceil((share.height + tally.height + LID.letterPad) / cosPitch));
  const tierTop = (index) => frontHeight + (tiers - 1 - index) * CELL.depth;
  const faceHeight = (index) => (index === tiers - 1 ? frontHeight : CELL.depth) * cosPitch;

  const labels = slots.map((slot) => measureLines([slot.label], { style: style.title, measureText }));
  const plate = Math.ceil(Math.max(BODY.plateMin, Math.max(...labels.map((label) => label.width)) / cosYaw + 2 * BODY.pad));
  const width = plate + columns * cellWidth + BODY.end;

  const letters = periods.map((period) => wrapLines(period, { style: style.title, maxWidth: (cellWidth - 2 * LID.inset) * cosYaw - 2 * LID.letterPad, measureText, maxLines: 1 }));

  const build = (project) => slots.map((slot, index) => {
    const top = tierTop(index), back = index * CELL.depth, front = back + CELL.depth;
    const floor = top - CELL.well;
    const cells = slot.values.map((kind, column) => {
      const left = plate + column * cellWidth, right = left + cellWidth;
      const [u0, v0, u1, v1] = [left + CELL.rim, back + CELL.rim, right - CELL.rim, front - CELL.rim];
      const mouth = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => project([u, v, top]));
      const walls = [
        { role: "floor", points: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => project([u, v, floor])) },
        { role: "back", points: [[u0, v0, floor], [u1, v0, floor], [u1, v0, top], [u0, v0, top]].map(project) },
        { role: "side", points: [[u0, v0, floor], [u0, v1, floor], [u0, v1, top], [u0, v0, top]].map(project) },
      ].flatMap((wall) => intersectParts(wall.points, mouth).map((rings) => ({ role: wall.role, points: rings[0].map((point) => point.map(roundCoordinate)) })));
      const lidLeft = left + LID.inset, lidWidth = cellWidth - 2 * LID.inset;
      const open = kind === "done";
      const lid = open
        ? boxFaces(project, [lidLeft, back, top], [lidWidth, LID.thickness, CELL.depth])
        : boxFaces(project, [lidLeft, back, top], [lidWidth, CELL.depth, LID.thickness]);
      const letter = open
        ? {
          transform: uprightFaceTransform(project, [lidLeft, back + LID.thickness, top + CELL.depth], [1, 0]),
          x: roundCoordinate((project([lidLeft + lidWidth, back, 0])[0] - project([lidLeft, back, 0])[0]) / 2),
          y: roundCoordinate((CELL.depth * cosPitch - letters[column].height) / 2),
        }
        : { transform: flatFaceTransform(project, [left + cellWidth / 2, back + CELL.depth / 2, top + LID.thickness]), x: 0, y: roundCoordinate(-letters[column].height / 2) };
      return { column, kind, open, mouth, walls, lid, letter, pills: project([u0, v0, floor]) };
    });
    const label = {
      transform: uprightFaceTransform(project, [BODY.pad, front, top], [1, 0]),
      y: roundCoordinate((faceHeight(index) - labels[index].height) / 2),
    };
    return { index, body: boxFaces(project, [0, back, 0], [width, CELL.depth, top]), cells, label };
  });
  const pointsOf = (built) => built.flatMap((tier) => [...boxPoints(tier.body), ...tier.cells.flatMap((cell) => boxPoints(cell.lid))]);

  const draft = extentOf(pointsOf(build(viewAt(0, 0))));
  const project = viewAt(padding - draft.minX, padding - draft.minY);
  const built = build(project);
  const drawn = extentOf(pointsOf(built));
  const footprint = [[0, 0], [width, 0], [width, tiers * CELL.depth], [0, tiers * CELL.depth]];
  const frontV = tiers * CELL.depth;
  const summary = {
    transform: uprightFaceTransform(project, [width - BODY.end - BODY.pad, frontV, frontHeight], [1, 0]),
    y: roundCoordinate((faceHeight(tiers - 1) - share.height - tally.height) / 2),
    share, tally,
  };

  const local = viewAt(0, 0);
  const pills = {
    tablet: extrusionFaces(local, [tabletRing(PILL.tablet)], 0, PILL.tablet.height),
    caplet: extrusionFaces(local, [capletRing(PILL.caplet)], 0, PILL.caplet.height),
  };

  const keyItems = DOSE_KINDS.map((kind) => ({ kind, item: measureLegendItem({ label: localize(KEY_TEXT[kind][0]), description: localize(KEY_TEXT[kind][1]) }, { maxWidth: KEY.width, measureText }) }));
  const keyTop = roundCoordinate(drawn.maxY + KEY.gap);
  let keyX = padding;
  const key = keyItems.map(({ kind, item }) => {
    const entry = { kind, item, x: roundCoordinate(keyX), y: keyTop };
    keyX += item.width + KEY.spread;
    return entry;
  });
  const keyRight = keyX - KEY.spread, keyHeight = Math.max(...keyItems.map(({ item }) => item.height));

  return {
    width: evenCeil(Math.max(drawn.maxX, keyRight) + padding),
    height: evenCeil(keyTop + keyHeight + padding),
    tiers: built, pills, letters, labels, summary, key,
    contact: contactShadow(project, footprint, 0, BODY.contact),
  };
}

function PillSolids({ pills, treatment }) {
  const theme = useTheme();
  return <g>
    <StyleSolid faces={pills.tablet} color={theme.colors.surface} treatment={treatment} />
    <StyleSolid faces={pills.caplet} color={paletteColor("amber")} treatment={treatment} />
  </g>;
}

export function PillOrganizerBody({ layout, options }) {
  const theme = useTheme();
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tones = { done: options.accent ?? theme.colors.accent, missed: STATUS_TONES.negative, upcoming: STATUS_TONES.neutral };
  const bodyColor = mixHex(theme.colors.soft, theme.colors.edge, 0.5);
  const fills = prismFaceFills(bodyColor, theme);
  const wallColor = { floor: mixHex(fills.right, theme.colors.strong, 0.1), back: mixHex(fills.left, theme.colors.strong, 0.05), side: mixHex(fills.right, theme.colors.strong, 0.14) };
  const pillId = scopedId("pill-organizer-pills", [layout.pills.tablet.top.flat().join("_"), layout.pills.caplet.top.flat().join("_")]);
  return <g>
    <defs><g id={pillId}><PillSolids pills={layout.pills} treatment={treatment} /></g></defs>
    <SolidShadow points={layout.contact} kind="contact" />
    {layout.tiers.map((tier) => <g key={tier.index}>
      <StyleSolid faces={tier.body} color={bodyColor} treatment={treatment} />
      <g transform={tier.label.transform}>
        <TextLines textLines={layout.labels[tier.index]} x={0} y={tier.label.y} textColor={theme.colors.strong} />
      </g>
      {tier.cells.map((cell) => {
        const clipId = scopedId("pill-organizer-mouth", [cell.mouth.flat().join("_")]);
        return <g key={cell.column}>
          {cell.walls.map((wall, index) => <StyleShape key={index} points={wall.points} color={wallColor[wall.role]} treatment={treatment} radius={0} />)}
          {!cell.open && <g>
            <defs><clipPath id={clipId}><polygon points={cell.mouth.map((point) => point.join(",")).join(" ")} /></clipPath></defs>
            <g clipPath={`url(#${clipId})`}><use href={`#${pillId}`} transform={`translate(${cell.pills[0]} ${cell.pills[1]})`} /></g>
          </g>}
        </g>;
      })}
      {tier.cells.map((cell) => <g key={cell.column}>
        <g opacity={LID.opacity}><StyleSolid faces={cell.lid} color={tones[cell.kind]} treatment={treatment} /></g>
        <g transform={cell.letter.transform}>
          <TextLines textLines={layout.letters[cell.column]} x={cell.letter.x} y={cell.letter.y} anchor="middle" textColor={accentShade(tones[cell.kind], theme)} />
        </g>
      </g>)}
    </g>)}
    <g transform={layout.summary.transform}>
      <TextLines textLines={layout.summary.share} x={0} y={layout.summary.y} anchor="end" textColor={theme.colors.strong} />
      <TextLines textLines={layout.summary.tally} x={0} y={layout.summary.y + layout.summary.share.height} anchor="end" textColor={theme.colors.muted} />
    </g>
    {layout.key.map((entry) => <LegendItem key={entry.kind} legendItem={entry.item} x={entry.x} y={entry.y} color={tones[entry.kind]} />)}
  </g>;
}
