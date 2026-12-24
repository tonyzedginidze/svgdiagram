import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil,
  flatFaceTransform, isometricProjection, mixHex, prismFaceFills, rampColors, roundCoordinate, spreadLabels, styleGeometry, styleText, uprightFaceTransform, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// True isometric view in grid pixels: edges run at 30° and upright edges keep their length.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitY: 0.5, unitZ: 1 });
// The whole cube's edge in grid pixels; where the cut starts along every axis, as a share of the edge (the near top
// corner block from there to the edge is removed); the core cube's edge as a share of the notch's; and how far the contact
// band reaches past the cube's foot.
const CUBE = Object.freeze({ size: 220, cut: 0.5, core: 0.72, shadowSpread: 8 });
// The pale whole and its darker inside: how far the shell's color moves from the accent toward the card surface, and how
// far the inside walls move from the shell toward the accent's shade.
const SHELL = Object.freeze({ faintest: 0.68, inside: 0.3, insideShade: 0.45 });
// The core's three visible faces in component order: the face that carries the number, the label column its leader runs
// to, and where on the core box ([u, v, z] shares of its edge) the leader starts, clear of the centered number.
const CORE_FACES = Object.freeze([
  { face: "top", side: "left", anchor: [0.15, 0.5, 1] },
  { face: "left", side: "left", anchor: [0.5, 1, 0.14] },
  { face: "right", side: "right", anchor: [1, 0.5, 0.14] },
]);
// Labels: the text column's widest line, the icon badge on the column's inner side, the gaps between them, and where the
// leader turns level: elbow px outside the cube's outline, gutter px from the outline to the badge.
const LABEL = Object.freeze({ text: 210, wordCap: 320, badge: "md", textGap: 10, titleGap: 2, gap: 16, elbow: 16, gutter: 52 });
// The core numbers lie in their faces with at least this margin to the face's edges.
const NUMBER = Object.freeze({ margin: 6 });
// The note under the cube saying the cut and the core carry no share.
const NOTE = Object.freeze({ text: "Schematic proportions", gap: 14 });

// The transform that lays a face's own frame into its plane, and the frame's width and height.
function faceFrame(project, [u, v, z], face) {
  if (face === "top") return { transform: flatFaceTransform(project, [u[0], v[1], z[1]], [0, -1], [1, 0]), width: v[1] - v[0], height: u[1] - u[0] };
  if (face === "left") return { transform: uprightFaceTransform(project, [u[0], v[1], z[1]], [1, 0]), width: (u[1] - u[0]) * VIEW.unitX, height: (z[1] - z[0]) * VIEW.unitZ };
  return { transform: uprightFaceTransform(project, [u[1], v[1], z[1]], [0, -1]), width: (v[1] - v[0]) * VIEW.unitX, height: (z[1] - z[0]) * VIEW.unitZ };
}

// The whole cube with its near top corner block [cut, size]³ removed: the three outer faces, each an L, and the three
// inside walls the cut exposes, which face the viewer as a top, a +v and a +u face do.
function cutawayFaces(project, size, cut) {
  const s = size, c = cut, at = (points) => points.map(project);
  return {
    shell: {
      top: at([[0, 0, s], [s, 0, s], [s, c, s], [c, c, s], [c, s, s], [0, s, s]]),
      left: at([[0, s, 0], [s, s, 0], [s, s, c], [c, s, c], [c, s, s], [0, s, s]]),
      right: at([[s, 0, 0], [s, s, 0], [s, s, c], [s, c, c], [s, c, s], [s, 0, s]]),
    },
    inside: {
      top: at([[c, c, c], [s, c, c], [s, s, c], [c, s, c]]),
      left: at([[c, c, c], [s, c, c], [s, c, s], [c, c, s]]),
      right: at([[c, c, c], [c, s, c], [c, s, s], [c, c, s]]),
    },
  };
}

const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});

export function layoutCutawayCube({ subject, components }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const size = CUBE.size, cut = size * CUBE.cut, core = (size - cut) * CUBE.core;
  const faces = cutawayFaces(project, size, cut);
  const coreRanges = [0, 1, 2].map(() => [cut, cut + core]);
  const coreFaces = boxFaces(project, [cut, cut, cut], [core, core, core]);
  const cube = boundsOf([...Object.values(faces.shell).flat()]);
  const shadow = contactShadow(project, [[0, 0], [size, 0], [size, size], [0, size]], 0, CUBE.shadowSpread);
  const ground = boundsOf(shadow);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;

  const measured = (part) => {
    const title = wrapLines(part.title, { style: style.title, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(part.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const textHeight = title.height + LABEL.titleGap + description.height;
    return { part, title, description, textHeight, height: Math.max(badgeSize, textHeight) };
  };
  const componentLabels = components.map((component, index) => {
    const { face, side, anchor } = CORE_FACES[index];
    const frame = faceFrame(project, coreRanges, face);
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.display, maxWidth: frame.width, measureText });
    if (number.width > frame.width - NUMBER.margin * 2 || number.height > frame.height - NUMBER.margin * 2) throw new Error(`The core's ${face} face is too small for its number`);
    const [anchorX, anchorY] = project(anchor.map((share) => cut + share * core));
    return {
      ...measured(component), key: `component-${index}`, kind: "component", face, side, anchorX, anchorY, frame, number,
      numberX: roundCoordinate(frame.width / 2), numberY: roundCoordinate((frame.height - number.height) / 2),
    };
  });
  const [subjectX, subjectY] = project([size, cut / 2, (cut + size) / 2]);
  const labels = [...componentLabels, { ...measured(subject), key: "subject", kind: "subject", side: "right", anchorX: subjectX, anchorY: subjectY }];

  const tops = new Map(["left", "right"].flatMap((side) => {
    const column = labels.filter((label) => label.side === side);
    const placed = spreadLabels(column.map((label) => ({ center: label.anchorY, height: label.height })), { top: -Infinity, gap: LABEL.gap });
    return column.map((label, index) => [label, placed[index]]);
  }));

  const placed = labels.map((label) => {
    const left = label.side === "left", out = left ? -1 : 1;
    const top = tops.get(label), y = roundCoordinate(top + label.height / 2);
    const outline = left ? cube.left : cube.right;
    const edge = outline + out * LABEL.gutter;
    const badgeX = left ? edge - badgeSize : edge, textX = left ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
    const textWidth = Math.max(label.title.width, label.description.width);
    const leader = [[label.anchorX, label.anchorY], [outline + out * LABEL.elbow, y], [edge, y]].map((point) => point.map(roundCoordinate));
    return {
      ...label, leader, anchor: left ? "end" : "start",
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX), textY: roundCoordinate(y - label.textHeight / 2),
      box: { left: left ? textX - textWidth : badgeX, right: left ? badgeX + badgeSize : textX + textWidth, top, bottom: top + label.height },
    };
  });

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: LABEL.text, measureText });
  const noteX = roundCoordinate((cube.left + cube.right) / 2), noteY = roundCoordinate(Math.max(cube.bottom, ground.bottom) + NOTE.gap);
  const extent = {
    left: Math.min(ground.left, ...placed.map(({ box }) => box.left)), right: Math.max(ground.right, ...placed.map(({ box }) => box.right)),
    top: Math.min(cube.top, ...placed.map(({ box }) => box.top)), bottom: Math.max(noteY + note.height, ...placed.map(({ box }) => box.bottom)),
  };
  return {
    width: evenCeil(extent.right - extent.left + padding * 2), height: evenCeil(extent.bottom - extent.top + padding * 2),
    shiftX: roundCoordinate(padding - extent.left), shiftY: roundCoordinate(padding - extent.top),
    faces, coreFaces, shadow, labels: placed, components: placed.filter((label) => label.kind === "component"), note, noteX, noteY,
  };
}

// A core number in the strongest ink its face's colors allow.
function FaceNumber(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}

export function CutawayCubeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const shade = theme.mode === "dark" ? colors.surface : colors.strong;
  const [shell] = rampColors(accent, 2, { faintest: SHELL.faintest, theme });
  const inside = prismFaceFills(mixHex(shell, mixHex(accent, shade, SHELL.insideShade), SHELL.inside), theme);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const numbers = Object.fromEntries(layout.components.map((label) => [label.face,
    <g transform={label.frame.transform}><FaceNumber textLines={label.number} x={label.numberX} y={label.numberY} /></g>]));
  const { inside: walls } = layout.faces;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <SolidShadow kind="contact" points={layout.shadow} />
      <StyleSolid faces={layout.faces.shell} color={shell} treatment={paint} />
      <StyleShape points={walls.top} color={inside.top} treatment={paint} radius={SOLID_FACE_RADIUS} />
      <StyleShape points={walls.left} color={inside.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
      <StyleShape points={walls.right} color={inside.right} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
      <StyleSolid faces={layout.coreFaces} color={accent} treatment={paint} labels={numbers} />
      {layout.labels.map((label) => <g key={label.key}>
        {label.leader.slice(1).map((point, segment) => {
          const [x1, y1] = label.leader[segment], [x2, y2] = point;
          return x1 === x2 && y1 === y2 ? null : <Connector key={segment} x1={x1} y1={y1} x2={x2} y2={y2} route="straight" lineWidth={1} cap="round" color={colors.muted} />;
        })}
        <Marker x={label.leader[0][0]} y={label.leader[0][1]} size="sm" color={accent} />
        <Badge icon={label.part.icon} size={LABEL.badge} x={label.badgeX} y={label.badgeY} radius="full" color={accent} variant={label.kind === "subject" ? "tint" : "solid"} />
        <TextLines textLines={label.title} x={label.textX} y={label.textY} anchor={label.anchor} textColor={colors.strong} />
        <TextLines textLines={label.description} x={label.textX} y={label.textY + label.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
