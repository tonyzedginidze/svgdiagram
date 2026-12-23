import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Pill, SolidShadow, StyleSolid, Surface, TitleBlock, contactShadow, cylinderFaces, evenCeil, isometricPaintOrder,
  isometricProjection, itemColors, measureBadgeLabel, measurePill, mixHex, rampColors, roundCoordinate, scopedId, styleGeometry, styleText, useTheme,
  boxFaces, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// True isometric corner view: the pyramid's front corner points at the viewer, its left and right faces recede at 30°.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitZ: 1 });
// Toy-brick proportions in stud pitches: a course is heightRatio pitches tall, studs have studRadius and studHeight, and
// bricks are length studs long, laid in running bond so each course's joints sit half a brick from the last. A joint
// keeps at least minEnd studs from a tier corner. Each tier is courses bricks tall and steps in one stud on every side;
// pitch is the smallest stud pitch, grown when the labels need taller tiers. The contact shadow spreads shadowSpread.
const BRICK = Object.freeze({ pitch: 28, heightRatio: 1.2, studRadius: 0.3, studHeight: 0.18, length: 4, minEnd: 2, courses: 2, shadowSpread: 8 });
// The joint between bricks: a fine line in the brick color shaded toward the theme's ink.
const SEAM = Object.freeze({ width: 1, shade: 0.32 });
// Labels wrap to width (widening to wordCap for one long word), keep rowGap between neighbours, and put a numbered
// badge badgeGap before the text.
const LABEL = Object.freeze({ width: 210, wordCap: 320, rowGap: 14, badge: "sm", badgeGap: 12 });
// A leader starts gap after the label column and is at least minLength long, so the foundation's leader still reads.
const LEADER = Object.freeze({ gap: 12, minLength: 32 });
// The schematic-shape note sits gap below the lowest label.
const NOTE = Object.freeze({ text: "Schematic shape", gap: 20 });
// With one accent, the top tier is mixed this far toward the card surface and the foundation keeps the full accent.
const RAMP = Object.freeze({ faintest: 0.55 });

// Joint positions, in studs from the pyramid's axis, along one face of a course: every brick length, offset half a brick
// on alternate courses, never closer than minEnd to the face's ends.
function jointPositions(course, half) {
  const offset = (course % 2) * BRICK.length / 2;
  const positions = [];
  for (let stud = -half + BRICK.minEnd; stud <= half - BRICK.minEnd; stud++) {
    if ((((stud - offset) % BRICK.length) + BRICK.length) % BRICK.length === 0) positions.push(stud);
  }
  return positions;
}

// Each tier from the foundation (index 0) up: its half side in studs, its base height, and the boxes of the tier and of
// every stud on its exposed top (the one-stud ledge the tier above leaves, or the whole top of the apex).
function tierModel(count, pitch, course) {
  const tierHeight = course * BRICK.courses;
  const radius = pitch * BRICK.studRadius, studHeight = pitch * BRICK.studHeight;
  return Array.from({ length: count }, (_, index) => {
    const half = count - index, z = index * tierHeight, side = half * 2, apex = index === count - 1;
    const studs = [];
    for (let row = 0; row < side; row++) {
      for (let column = 0; column < side; column++) {
        if (!apex && row > 0 && column > 0 && row < side - 1 && column < side - 1) continue;
        const u = (column - half + 0.5) * pitch, v = (row - half + 0.5) * pitch;
        studs.push({ kind: "stud", tier: index, center: [u, v, z + tierHeight], at: [u - radius, v - radius, z + tierHeight], size: [radius * 2, radius * 2, studHeight] });
      }
    }
    return { index, half, z, tierHeight, box: { kind: "tier", tier: index, at: [-half * pitch, -half * pitch, z], size: [side * pitch, side * pitch, tierHeight] }, studs };
  });
}

// The joints of one tier as a path: the bed joints between its courses around both visible faces, the head joints of
// every course on both faces, and the head joints of its top course across each ledge strip (the tier above covers
// what lies beneath it).
function seamPath(project, tier, pitch, course, apex) {
  const edge = tier.half * pitch, segments = [];
  for (let level = 1; level < BRICK.courses; level++) {
    const z = tier.z + level * course;
    segments.push([[-edge, edge, z], [edge, edge, z], [edge, -edge, z]]);
  }
  for (let level = 0; level < BRICK.courses; level++) {
    const bottom = tier.z + level * course, top = bottom + course;
    for (const stud of jointPositions(tier.index * BRICK.courses + level, tier.half)) {
      const along = stud * pitch;
      segments.push([[along, edge, bottom], [along, edge, top]], [[edge, along, bottom], [edge, along, top]]);
      if (level === BRICK.courses - 1 && !apex) {
        segments.push([[along, edge, top], [along, edge - pitch, top]], [[along, -edge, top], [along, -edge + pitch, top]]);
        segments.push([[edge, along, top], [edge - pitch, along, top]], [[-edge, along, top], [-edge + pitch, along, top]]);
      }
    }
  }
  return segments.map((points) => `M${points.map((point) => project(point).join(" ")).join("L")}`).join("");
}

export function layoutToyBrickPyramid({ levels }, measureText, options, label) {
  const { padding } = styleGeometry(options), text = styleText(options);
  const count = levels.length;
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const blocks = levels.map((level) => wrapTitleBlock(level, { maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText, style: { title: text.title } }));
  const rowHeight = Math.max(badgeSize, ...blocks.map((block) => block.height));
  const course = Math.max(Math.ceil(BRICK.pitch * BRICK.heightRatio), Math.ceil((rowHeight + LABEL.rowGap) / BRICK.courses));
  const pitch = course / BRICK.heightRatio;
  const tiers = tierModel(count, pitch, course);
  const order = isometricPaintOrder([...tiers.map((tier) => tier.box), ...tiers.flatMap((tier) => tier.studs)]);

  const stud = cylinderFaces(isometricProjection({ x: 0, y: 0, ...VIEW }), [0, 0, 0], pitch * BRICK.studRadius, pitch * BRICK.studHeight);
  const studPoints = [stud.top, ...stud.sides.map((side) => side.points)].flat();
  const base = tiers[0].half * pitch;
  const footprint = [[-base, -base], [base, -base], [base, base], [-base, base]];
  const textWidth = Math.max(...blocks.map((block) => block.width));
  const columnRight = padding + badgeSize + LABEL.badgeGap + textWidth;
  const note = measurePill(label(NOTE.text), { measureText });
  const leftContentRight = Math.max(columnRight, padding + note.width);
  const anchorPoint = (tier) => [-tier.half * pitch, tier.half * pitch, tier.z + (BRICK.courses - 0.5) * course];

  const place = (project) => {
    const solids = tiers.map((tier) => ({ index: tier.index, faces: boxFaces(project, tier.box.at, tier.box.size), seams: seamPath(project, tier, pitch, course, tier.index === count - 1) }));
    const points = [
      ...solids.flatMap((solid) => Object.values(solid.faces).flat()),
      ...tiers.flatMap((tier) => tier.studs).flatMap(({ center }) => {
        const [x, y] = project(center);
        return studPoints.map(([dx, dy]) => [x + dx, y + dy]);
      }),
    ];
    return { solids, points, shadow: contactShadow(project, footprint, 0, BRICK.shadowSpread), anchors: tiers.map((tier) => project(anchorPoint(tier))) };
  };

  const draft = place(isometricProjection({ x: 0, y: 0, ...VIEW }));
  const draftPoints = [...draft.points, ...draft.shadow];
  const offsetX = roundCoordinate(leftContentRight + LEADER.gap + LEADER.minLength - draft.anchors[0][0]);
  const offsetY = roundCoordinate(padding - Math.min(...draftPoints.map(([, y]) => y), ...draft.anchors.map(([, y], index) => y - blocks[index].height / 2)));
  const project = isometricProjection({ x: offsetX, y: offsetY, ...VIEW });
  const placed = place(project);

  const textX = padding + badgeSize + LABEL.badgeGap;
  const labels = tiers.map((tier, index) => {
    const [anchorX, anchorY] = placed.anchors[index];
    return {
      index, anchorX, anchorY, block: blocks[index], number: measureBadgeLabel(String(index + 1), { size: LABEL.badge, measureText }),
      badgeY: roundCoordinate(anchorY - badgeSize / 2), textY: roundCoordinate(anchorY - blocks[index].height / 2),
    };
  });
  const noteY = roundCoordinate(labels[0].anchorY + rowHeight / 2 + NOTE.gap);
  const allPoints = [...placed.points, ...placed.shadow];
  return {
    width: evenCeil(Math.max(...allPoints.map(([x]) => x)) + padding),
    height: evenCeil(Math.max(...allPoints.map(([, y]) => y), noteY + note.height) + padding),
    count, solids: placed.solids, shadow: placed.shadow, labels, note, noteY,
    order: order.map(({ kind, tier, center }) => (kind === "tier" ? { kind, tier } : { kind, tier, at: project(center) })),
    stud, studRadius: pitch * BRICK.studRadius, studHeight: pitch * BRICK.studHeight,
    padding, badgeSize, textX, leaderX: roundCoordinate(columnRight + LEADER.gap),
  };
}

export function ToyBrickPyramidBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const fills = options.colors === "palette"
    ? itemColors(layout.count, { colors: "palette", accent, palette: options.palette || colors.palette })
    : rampColors(accent, layout.count, { faintest: RAMP.faintest, theme }).reverse();
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const studId = (index) => scopedId("toy-brick-tier-stud", [index, fills[index], layout.studRadius, layout.studHeight]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {fills.map((fill, index) => <g key={index} id={studId(index)}><StyleSolid faces={layout.stud} color={fill} treatment={treatment} /></g>)}
    </defs>
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.order.map((item, position) => {
      if (item.kind === "stud") return <use key={position} href={`#${studId(item.tier)}`} x={item.at[0]} y={item.at[1]} />;
      const solid = layout.solids[item.tier];
      return <g key={position}>
        <StyleSolid faces={solid.faces} color={fills[item.tier]} treatment={treatment} />
        {solid.seams && <path d={solid.seams} fill="none" stroke={mixHex(fills[item.tier], colors.strong, SEAM.shade)} strokeWidth={SEAM.width} strokeLinecap="round" strokeLinejoin="round" />}
      </g>;
    })}
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={layout.leaderX} y1={label.anchorY} x2={label.anchorX} y2={label.anchorY} />
      <Badge label={label.number} size={LABEL.badge} x={layout.padding} y={label.badgeY} radius="full" color={fills[label.index]} variant="solid" />
      <TitleBlock titleBlock={label.block} x={layout.textX} y={label.textY} />
    </g>)}
    <Pill pill={layout.note} x={layout.padding} y={layout.noteY} color={colors.muted} variant="outline" />
  </g>;
}
