import React from "react";
import {
  Icon,
  SOLID_FACE_RADIUS,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  TextFitError,
  boxFaces,
  contactShadow,
  contrastRatio,
  evenCeil,
  isometricPaintOrder,
  isometricProjection,
  itemColors,
  mixHex,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  roundedRectPath,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  uprightFaceTransform,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Five unit isometric cubes arranged in a 2-2-1 V-shaped funnel: top tier (01, 02) frames an open mouth, middle tier
// (03, 04) nests directly below and inward, and bottom apex (05) converges at [0, 0, 0].
const CUBE_SPECS = Object.freeze([
  Object.freeze({ at: Object.freeze([-2, 0, 2]), tier: 0, side: "left" }),
  Object.freeze({ at: Object.freeze([0, -2, 2]), tier: 0, side: "right" }),
  Object.freeze({ at: Object.freeze([-1, 0, 1]), tier: 1, side: "left" }),
  Object.freeze({ at: Object.freeze([0, -1, 1]), tier: 1, side: "right" }),
  Object.freeze({ at: Object.freeze([0, 0, 0]), tier: 2, side: "left" }),
]);
export const STAGE_COUNT = CUBE_SPECS.length;
const TIER_COUNT = 3;

// Cube geometry: minimum vertical edge length, contact shadow spread on the apex cube floor, and face content margins.
const CUBE = Object.freeze({
  minEdge: 80,
  shadowSpread: 0.08,
  seamWidth: 1.5,
  faceMargin: 8,
  iconRatio: 0.44,
  iconMin: 24,
  iconMax: 38,
});

// Capsule wing banners extending horizontally from each cube's outer vertical edge.
const WING = Object.freeze({
  minTextWidth: 156,
  maxTextWidth: 216,
  wordCap: 270,
  innerPad: 16,
  capClearance: 14,
  padY: 12,
  titleGap: 3,
  seamGap: 3,
});

// Central funnel-mouth label framed in the V-pocket between cubes 01 and 02.
const CENTER = Object.freeze({ inset: 12, padY: 8 });

// Quiet schematic note centered beneath the bottom apex cube.
const NOTE = Object.freeze({ gap: 14, text: "Schematic shape" });

// Progressive single-accent ramp from top tier (lightest) to bottom apex (full accent).
const RAMP_FAINTEST = 0.34;

// Shared touching seams between adjacent cubes in [u, v, z] coordinates, drawn in the panel color so same-tier and
// cross-tier blocks stay crisply separated in every theme.
const INTER_CUBE_SEAMS = Object.freeze([
  Object.freeze([[0, 0, 1], [0, 0, 2]]),
  Object.freeze([[-1, 0, 2], [-1, 1, 2]]),
  Object.freeze([[0, -1, 2], [1, -1, 2]]),
  Object.freeze([[0, 0, 1], [0, 1, 1]]),
  Object.freeze([[0, 0, 1], [1, 0, 1]]),
]);

const numberText = (index) => String(index + 1).padStart(2, "0");

function wrapWingEntry(entry, textStyle, measureText) {
  const maxWidth = Math.max(
    WING.maxTextWidth,
    wordFitWidth(entry.title, textStyle.title, { maxWidth: WING.maxTextWidth, wordCap: WING.wordCap, measureText }),
    entry.description
      ? wordFitWidth(entry.description, TYPE_SCALE.small, { maxWidth: WING.maxTextWidth, wordCap: WING.wordCap, measureText })
      : 0,
  );
  const title = wrapLines(entry.title, { style: textStyle.title, maxWidth, wordCap: WING.wordCap, measureText });
  const description = entry.description
    ? wrapLines(entry.description, { style: TYPE_SCALE.small, maxWidth, wordCap: WING.wordCap, measureText })
    : null;
  const width = Math.max(title.width, description ? description.width : 0);
  const height = title.height + (description ? WING.titleGap + description.height : 0);
  return { title, description, width, height };
}

export function layoutCubeFunnel({ center, stages, outcome }, measureText, options, label) {
  const { padding } = styleGeometry(options);
  const text = styleText(options);

  const stageBlocks = stages.map((stage) => wrapWingEntry(stage, text, measureText));
  const outcomeBlock = wrapWingEntry(outcome, text, measureText);
  const allBlocks = [...stageBlocks, outcomeBlock];
  const maxTextHeight = Math.max(...allBlocks.map((block) => block.height));

  // Size every cube edge from the tallest wing block so every banner matches its cube's outer vertical edge cleanly.
  const wingEdge = Math.max(CUBE.minEdge, maxTextHeight + WING.padY * 2);
  const centerWidth = Math.floor(wingEdge * Math.sqrt(3) - CENTER.inset * 2);
  const centerLines = wrapLines(center, { style: text.title, maxWidth: centerWidth, wordCap: Infinity, measureText });
  const edge = evenCeil(Math.max(
    wingEdge,
    (centerLines.width + CENTER.inset * 2) / Math.sqrt(3),
    centerLines.height + CENTER.padY * 2,
  ));
  const unitX = (edge * Math.sqrt(3)) / 2;
  const unitY = edge / 2;
  const project = isometricProjection({ x: 0, y: 0, unitX, unitY, unitZ: edge });

  // Measure the central funnel-mouth label inside the open V-pocket between cubes 01 and 02.
  const centerX = 0;
  const centerY = roundCoordinate(-3 * edge - centerLines.height / 2);

  // Measure the slanted face numerals (01–05) and icon size on each cube's upright faces.
  const faceWidth = unitX;
  const iconSize = Math.max(CUBE.iconMin, Math.min(CUBE.iconMax, Math.round(Math.min(faceWidth, edge) * CUBE.iconRatio)));
  const numbers = stages.map((_, index) => {
    const lines = wrapLines(numberText(index), { style: TYPE_SCALE.display, maxWidth: faceWidth, measureText });
    if (lines.width > faceWidth - CUBE.faceMargin * 2 || lines.height > edge - CUBE.faceMargin * 2) {
      throw new TextFitError(`Stage numeral "${numberText(index)}" does not fit on its cube face`);
    }
    return lines;
  });

  // Build the five isometric cubes and sort them back-to-front via isometricPaintOrder.
  const cubes = CUBE_SPECS.map((spec, index) => {
    const [u, v, z] = spec.at;
    const faces = boxFaces(project, spec.at, [1, 1, 1]);
    return {
      index,
      tier: spec.tier,
      side: spec.side,
      at: spec.at,
      size: [1, 1, 1],
      faces,
      icon: stages[index].icon,
      number: numbers[index],
      leftTransform: uprightFaceTransform(project, [u, v + 1, z + 1], [1, 0]),
      rightTransform: uprightFaceTransform(project, [u + 1, v + 1, z + 1], [0, -1]),
      numberX: roundCoordinate(faceWidth / 2),
      numberY: roundCoordinate((edge - numbers[index].height) / 2),
      iconX: roundCoordinate((faceWidth - iconSize) / 2),
      iconY: roundCoordinate((edge - iconSize) / 2),
    };
  });
  const paintedCubes = isometricPaintOrder(cubes);

  // Size the capsule wings: guarantee every text corner clears the semicircular outer cap by at least capClearance.
  const radius = edge / 2;
  const halfText = maxTextHeight / 2;
  const capInset = Math.ceil(radius - Math.sqrt(Math.max(0, radius * radius - halfText * halfText))) + WING.capClearance;
  const contentWidth = Math.max(WING.minTextWidth, ...allBlocks.map((block) => block.width));
  const wingWidth = evenCeil(WING.innerPad + contentWidth + capInset);

  function buildWing(cube, side, block, key) {
    const [u, v, z] = cube.at;
    const [edgeX, topY] = project(side === "left" ? [u, v + 1, z + 1] : [u + 1, v, z + 1]);
    const x = roundCoordinate(side === "left" ? edgeX - WING.seamGap - wingWidth : edgeX + WING.seamGap);
    const y = roundCoordinate(topY);
    const corners = side === "left"
      ? [radius, SOLID_FACE_RADIUS, SOLID_FACE_RADIUS, radius]
      : [SOLID_FACE_RADIUS, radius, radius, SOLID_FACE_RADIUS];
    const path = roundedRectPath({ x, y, width: wingWidth, height: edge, radius: corners });
    const textX = roundCoordinate(side === "left" ? x + wingWidth - WING.innerPad : x + WING.innerPad);
    const textY = roundCoordinate(y + (edge - block.height) / 2);
    return {
      key,
      tier: cube.tier,
      side,
      x,
      y,
      width: wingWidth,
      height: edge,
      path,
      anchor: side === "left" ? "end" : "start",
      textX,
      textY,
      block,
    };
  }

  const wings = [
    ...cubes.map((cube, index) => buildWing(cube, cube.side, stageBlocks[index], `stage-${index}`)),
    buildWing(cubes[4], "right", outcomeBlock, "outcome"),
  ];

  const shadow = contactShadow(project, [[0, 0], [1, 0], [1, 1], [0, 1]], 0, CUBE.shadowSpread);
  const seams = INTER_CUBE_SEAMS.map(([from, to]) => [project(from), project(to)]);

  const cubePoints = cubes.flatMap((cube) => Object.values(cube.faces).flat());
  const clusterTop = Math.min(...cubePoints.map(([, y]) => y));
  const clusterBottom = Math.max(...cubePoints.map(([, y]) => y), ...shadow.map(([, y]) => y));

  const note = wrapLines(label(NOTE.text), { style: TYPE_SCALE.small, maxWidth: wingWidth * 2, measureText });
  const noteX = 0;
  const noteY = roundCoordinate(clusterBottom + NOTE.gap);

  const extent = {
    left: Math.min(...cubePoints.map(([x]) => x), ...wings.map((wing) => wing.x)),
    right: Math.max(...cubePoints.map(([x]) => x), ...wings.map((wing) => wing.x + wing.width)),
    top: Math.min(clusterTop, centerY),
    bottom: Math.max(clusterBottom, noteY + note.height),
  };

  return {
    width: evenCeil(extent.right - extent.left + padding * 2),
    height: evenCeil(extent.bottom - extent.top + padding * 2),
    shiftX: roundCoordinate(padding - extent.left),
    shiftY: roundCoordinate(padding - extent.top),
    iconSize,
    centerLines,
    centerX,
    centerY,
    paintedCubes,
    wings,
    shadow,
    seams,
    note,
    noteX,
    noteY,
  };
}

function FaceNumber({ textLines, x, y }) {
  return <TextLines textLines={textLines} x={x} y={y} anchor="middle" textColor={useTheme().colors.strong} />;
}

function FaceIcon({ icon, x, y, size }) {
  const { colors } = useTheme();
  return <Icon icon={icon} x={x} y={y} size={size} color={icon.startsWith("tabler:") ? colors.strong : undefined} />;
}

function WingBanner({ wing, fill }) {
  const theme = useTheme();
  const ink = textOn(fill);
  const softInk = mixHex(ink, fill, 0.16);
  const descriptionInk = contrastRatio(softInk, fill) >= 4.5 ? softInk : ink;
  const gradId = scopedId("cube-funnel-wing", [wing.key, fill, theme.colors.surface, theme.colors.strong]);
  return (
    <g>
      <path d={wing.path} fill={fill} />
      {theme.mode !== "dark" && (
        <g>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={theme.colors.surface} stopOpacity={0.14} />
              <stop offset="0.55" stopColor={theme.colors.surface} stopOpacity={0} />
              <stop offset="1" stopColor={theme.colors.strong} stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <path d={wing.path} fill={`url(#${gradId})`} />
        </g>
      )}
      <TextLines textLines={wing.block.title} x={wing.textX} y={wing.textY} anchor={wing.anchor} textColor={ink} />
      {wing.block.description && (
        <TextLines
          textLines={wing.block.description}
          x={wing.textX}
          y={roundCoordinate(wing.textY + wing.block.title.height + WING.titleGap)}
          anchor={wing.anchor}
          textColor={descriptionInk}
        />
      )}
    </g>
  );
}

export function CubeFunnelBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const tierColors = options.colors === "palette"
    ? itemColors(TIER_COUNT, { colors: "palette", palette: options.palette || colors.palette })
    : rampColors(accent, TIER_COUNT, { faintest: RAMP_FAINTEST, deepest: 0, theme });
  const tierFills = tierColors.map((color) => prismFaceFills(color, theme));
  const solidTreatment = {
    ...styleGeometry(options),
    options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" },
  };

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
      <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
        <SolidShadow kind="contact" points={layout.shadow} />
        {layout.wings.map((wing) => {
          const fill = wing.side === "left" ? tierFills[wing.tier].left : tierFills[wing.tier].right;
          return <WingBanner key={wing.key} wing={wing} fill={fill} />;
        })}
        {layout.paintedCubes.map((cube) => (
          <StyleSolid
            key={cube.index}
            faces={cube.faces}
            color={tierColors[cube.tier]}
            treatment={solidTreatment}
            labels={{
              left: (
                <g transform={cube.leftTransform}>
                  <FaceNumber textLines={cube.number} x={cube.numberX} y={cube.numberY} />
                </g>
              ),
              right: (
                <g transform={cube.rightTransform}>
                  <FaceIcon icon={cube.icon} x={cube.iconX} y={cube.iconY} size={layout.iconSize} />
                </g>
              ),
            }}
          />
        ))}
        {layout.seams.map(([[x1, y1], [x2, y2]], index) => (
          <line
            key={index}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={colors.soft}
            strokeWidth={CUBE.seamWidth}
            strokeLinecap="round"
          />
        ))}
        <TextLines textLines={layout.centerLines} x={layout.centerX} y={layout.centerY} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
      </g>
    </g>
  );
}
