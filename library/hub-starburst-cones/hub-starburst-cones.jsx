import React from "react";
import {
  Badge,
  Surface,
  TITLE_BLOCK_STYLE,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  accentShade,
  badgeDimensions,
  boxesOverlap,
  contrastRatio,
  evenAngles,
  evenCeil,
  measureLines,
  mixHex,
  pointOnCircle,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Tapered 3D starburst cones radiating evenly from a single central vanishing apex clockwise from 12 o'clock.
// Each cone meets its flat circular front cap at exact geometric tangencies and carries a two-digit step index
// and circular icon Badge, flanked left and right by balanced callout columns ordered top to bottom to match
// the spokes on each side.

// Starburst geometry: spoke reach from apex to cap center, cap disc radius, central apex pin, and shadow offset.
const STAR = Object.freeze({
  radius: 148,
  capRadius: 35,
  badgeSize: "md",
  numberOffsetY: -28,
  badgeOffsetY: -11,
  apexRadius: 3.5,
  rimWidth: 1.2,
  shadowDx: 3,
  shadowDy: 4,
  shadowOpacity: 0.06,
});

// Flanking callout columns: wrap width, minimum horizontal clearance from the starburst outer rim, and row gap.
const CALLOUT = Object.freeze({
  maxWidth: 216,
  columnGap: 26,
  rowGap: 14,
});

// Shared upper-left directional light vector (unit length) for consistent 3D cylindrical cone shading.
const LIGHT = Object.freeze({ x: -0.6, y: -0.8 });

const padIndex = (index) => String(index + 1).padStart(2, "0");

// Exact tangent silhouette from apex (cx, cy) to the circular front cap at (capX, capY) with radius r.
function coneGeometry({ cx, cy, capX, capY, radius, capRadius }) {
  const ux = (capX - cx) / radius;
  const uy = (capY - cy) / radius;
  // Clockwise perpendicular to the spoke axis in SVG screen coordinates (+y down).
  const px = -uy;
  const py = ux;
  const sinAlpha = capRadius / radius;
  const cosAlpha = Math.sqrt(1 - sinAlpha * sinAlpha);
  const back = -capRadius * sinAlpha;
  const side = capRadius * cosAlpha;

  const tLeft = [roundCoordinate(capX + back * ux - side * px), roundCoordinate(capY + back * uy - side * py)];
  const tRight = [roundCoordinate(capX + back * ux + side * px), roundCoordinate(capY + back * uy + side * py)];

  // Choose lit vs shaded flank from the upper-left light direction.
  const dot = px * LIGHT.x + py * LIGHT.y;
  const lit = dot >= 0 ? tRight : tLeft;
  const shade = dot >= 0 ? tLeft : tRight;

  // Sweep around the outer (front) arc of the cap circle so the shaft tucks seamlessly behind the circular cap.
  const path = `M${roundCoordinate(cx)} ${roundCoordinate(cy)}L${tLeft[0]} ${tLeft[1]}A${capRadius} ${capRadius} 0 1 1 ${tRight[0]} ${tRight[1]}Z`;
  const shadowPath = `M${roundCoordinate(cx + STAR.shadowDx)} ${roundCoordinate(cy + STAR.shadowDy)}L${roundCoordinate(tLeft[0] + STAR.shadowDx)} ${roundCoordinate(tLeft[1] + STAR.shadowDy)}A${capRadius} ${capRadius} 0 1 1 ${roundCoordinate(tRight[0] + STAR.shadowDx)} ${roundCoordinate(tRight[1] + STAR.shadowDy)}Z`;

  return { path, shadowPath, lit, shade };
}

// Keep accent-colored callout headings at >= 4.5:1 contrast against the body's soft surface in both Light and Dark.
function readableAccent(color, background, theme) {
  let candidate = accentShade(color, theme);
  for (let step = 1; contrastRatio(candidate, background) < 4.5 && step <= 20; step++) {
    candidate = mixHex(candidate, theme.colors.strong, step / 20);
  }
  return candidate;
}

export function layoutStarburstCones({ satellites }, measureText, options) {
  const geometry = styleGeometry(options);
  const text = styleText(options);
  const scale = geometry.textScale;
  const blockStyle = { ...TITLE_BLOCK_STYLE, title: text.title, description: text.description };
  const maxWidth = roundCoordinate(CALLOUT.maxWidth * scale);
  const rowGap = roundCoordinate(CALLOUT.rowGap + geometry.spacing * 4);
  const columnGap = roundCoordinate(CALLOUT.columnGap + geometry.gap * 0.6);
  const pad = geometry.padding;
  const badgeDims = badgeDimensions(STAR.badgeSize);

  const count = satellites.length;
  const rightCount = Math.ceil(count / 2);
  const rightIndices = Array.from({ length: rightCount }, (_, index) => index);
  const leftIndices = Array.from({ length: count - rightCount }, (_, index) => count - 1 - index);

  const calloutBlocks = satellites.map((satellite, index) =>
    wrapTitleBlock(
      { eyebrow: padIndex(index), title: satellite.title, description: satellite.description },
      { maxWidth, wordCap: maxWidth, measureText, style: blockStyle },
    ),
  );
  const numberBlocks = satellites.map((_, index) =>
    measureLines([padIndex(index)], { style: TYPE_SCALE.eyebrow, measureText }),
  );

  const leftColWidth = Math.max(...leftIndices.map((index) => calloutBlocks[index].width));
  const rightColWidth = Math.max(...rightIndices.map((index) => calloutBlocks[index].width));

  const leftRowHeight = Math.max(...leftIndices.map((index) => calloutBlocks[index].height));
  const rightRowHeight = Math.max(...rightIndices.map((index) => calloutBlocks[index].height));
  const rowPitch = Math.max(leftRowHeight, rightRowHeight);

  const leftStackHeight = leftIndices.length * rowPitch + Math.max(0, leftIndices.length - 1) * rowGap;
  const rightStackHeight = rightIndices.length * rowPitch + Math.max(0, rightIndices.length - 1) * rowGap;

  const starOuterRadius = STAR.radius + STAR.capRadius;
  const starDiameter = starOuterRadius * 2 + STAR.shadowDy;
  const contentHeight = Math.max(starDiameter, leftStackHeight, rightStackHeight);

  const width = evenCeil(pad * 2 + leftColWidth + columnGap + starOuterRadius * 2 + columnGap + rightColWidth);
  const height = evenCeil(pad * 2 + contentHeight);

  const cx = roundCoordinate(pad + leftColWidth + columnGap + starOuterRadius);
  const cy = roundCoordinate(height / 2);

  const angles = evenAngles(count, { start: 0 });
  const spokes = satellites.map((satellite, index) => {
    const [capX, capY] = pointOnCircle({ cx, cy, radius: STAR.radius, angle: angles[index] });
    const cone = coneGeometry({ cx, cy, capX, capY, radius: STAR.radius, capRadius: STAR.capRadius });
    return {
      index,
      angle: angles[index],
      icon: satellite.icon,
      capX,
      capY,
      number: numberBlocks[index],
      numberY: roundCoordinate(capY + STAR.numberOffsetY),
      badgeX: roundCoordinate(capX - badgeDims.badgeSize / 2),
      badgeY: roundCoordinate(capY + STAR.badgeOffsetY),
      ...cone,
    };
  });

  const placeColumn = (indices, side) => {
    const stackHeight = indices.length * rowPitch + Math.max(0, indices.length - 1) * rowGap;
    const startY = roundCoordinate(cy - stackHeight / 2);
    const x = side === "left"
      ? roundCoordinate(cx - starOuterRadius - columnGap)
      : roundCoordinate(cx + starOuterRadius + columnGap);
    return indices.map((index, row) => {
      const block = calloutBlocks[index];
      const y = roundCoordinate(startY + row * (rowPitch + rowGap) + (rowPitch - block.height) / 2);
      const box = side === "left"
        ? { left: x - block.width, right: x, top: y, bottom: y + block.height }
        : { left: x, right: x + block.width, top: y, bottom: y + block.height };
      return { index, side, x, y, block, box };
    });
  };

  const callouts = [...placeColumn(leftIndices, "left"), ...placeColumn(rightIndices, "right")];
  const starBox = {
    left: cx - starOuterRadius,
    right: cx + starOuterRadius,
    top: cy - starOuterRadius,
    bottom: cy + starOuterRadius,
  };
  for (let i = 0; i < callouts.length; i++) {
    if (boxesOverlap(callouts[i].box, starBox, 4)) {
      throw new Error(`Callout ${callouts[i].index + 1} overlaps the starburst`);
    }
    for (let j = i + 1; j < callouts.length; j++) {
      if (boxesOverlap(callouts[i].box, callouts[j].box, 4)) {
        throw new Error(`Callouts ${callouts[i].index + 1} and ${callouts[j].index + 1} overlap`);
      }
    }
  }

  return { width, height, cx, cy, count, spokes, callouts };
}

export function StarburstConesBody({ layout, options }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const surfaceBg = theme.colors.soft;
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const colors = seriesColors(layout.count, { palette: options.palette || theme.colors.palette, theme });
  const shell = options.iconShell ?? true;
  const variant = options.iconPaint ?? theme.variant;

  const gradients = layout.spokes.map((spoke) => {
    const base = colors[spoke.index];
    const shaftId = scopedId("cone-shaft", [spoke.index, spoke.lit[0], spoke.lit[1], spoke.shade[0], spoke.shade[1], base, dark ? "d" : "l"]);
    const depthId = scopedId("cone-depth", [spoke.index, layout.cx, layout.cy, spoke.capX, spoke.capY, shadeMix]);
    const capId = scopedId("cone-cap", [spoke.index, spoke.capX, spoke.capY, base, dark ? "d" : "l"]);
    return {
      base,
      shaftId,
      depthId,
      capId,
      litEdge: mixHex(base, lightMix, dark ? 0.2 : 0.28),
      specular: mixHex(base, lightMix, dark ? 0.3 : 0.44),
      deepShade: mixHex(base, shadeMix, dark ? 0.34 : 0.38),
      bounce: mixHex(base, shadeMix, dark ? 0.22 : 0.24),
      capTop: mixHex(base, lightMix, dark ? 0.06 : 0.14),
      capBottom: mixHex(base, shadeMix, dark ? 0.08 : 0.08),
    };
  });

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={surfaceBg} border={false} finish="flat" />
      <defs>
        {layout.spokes.map((spoke, index) => {
          const g = gradients[index];
          return (
            <React.Fragment key={spoke.index}>
              <linearGradient
                id={g.shaftId}
                gradientUnits="userSpaceOnUse"
                x1={spoke.lit[0]}
                y1={spoke.lit[1]}
                x2={spoke.shade[0]}
                y2={spoke.shade[1]}
              >
                <stop offset="0%" stopColor={g.litEdge} />
                <stop offset="28%" stopColor={g.specular} />
                <stop offset="56%" stopColor={g.base} />
                <stop offset="86%" stopColor={g.deepShade} />
                <stop offset="100%" stopColor={g.bounce} />
              </linearGradient>
              <linearGradient
                id={g.depthId}
                gradientUnits="userSpaceOnUse"
                x1={layout.cx}
                y1={layout.cy}
                x2={spoke.capX}
                y2={spoke.capY}
              >
                <stop offset="0%" stopColor={shadeMix} stopOpacity={dark ? 0.34 : 0.28} />
                <stop offset="48%" stopColor={shadeMix} stopOpacity={dark ? 0.1 : 0.08} />
                <stop offset="100%" stopColor={shadeMix} stopOpacity={0} />
              </linearGradient>
              {!dark && (
                <linearGradient
                  id={g.capId}
                  gradientUnits="userSpaceOnUse"
                  x1={spoke.capX - STAR.capRadius}
                  y1={spoke.capY - STAR.capRadius}
                  x2={spoke.capX + STAR.capRadius}
                  y2={spoke.capY + STAR.capRadius}
                >
                  <stop offset="0%" stopColor={g.capTop} />
                  <stop offset="100%" stopColor={g.capBottom} />
                </linearGradient>
              )}
            </React.Fragment>
          );
        })}
      </defs>

      {!dark && (
        <g className="diagram-starburst-shadows">
          {layout.spokes.map((spoke) => (
            <path key={spoke.index} d={spoke.shadowPath} fill={theme.colors.strong} fillOpacity={STAR.shadowOpacity} />
          ))}
        </g>
      )}

      <g className="diagram-starburst-cones">
        {layout.spokes.map((spoke, index) => {
          const g = gradients[index];
          const capInk = textOn(g.base);
          return (
            <g key={spoke.index}>
              <path d={spoke.path} fill={`url(#${g.shaftId})`} />
              <path d={spoke.path} fill={`url(#${g.depthId})`} />
              <circle
                cx={spoke.capX}
                cy={spoke.capY}
                r={STAR.capRadius}
                fill={dark ? g.base : `url(#${g.capId})`}
                stroke={dark ? theme.colors.surface : theme.colors.surface}
                strokeOpacity={dark ? 0.25 : 0.55}
                strokeWidth={STAR.rimWidth}
              />
              <TextLines textLines={spoke.number} x={spoke.capX} y={spoke.numberY} anchor="middle" textColor={capInk} />
              <Badge
                icon={spoke.icon}
                size={STAR.badgeSize}
                x={spoke.badgeX}
                y={spoke.badgeY}
                color={g.base}
                variant={variant}
                shell={shell}
                radius="full"
                borderStyle="none"
              />
            </g>
          );
        })}
      </g>

      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={STAR.apexRadius}
        fill={theme.colors.surface}
        stroke={theme.colors.line}
        strokeWidth={1}
      />

      <g className="diagram-starburst-callouts">
        {layout.callouts.map((callout) => {
          const headingColor = readableAccent(colors[callout.index], surfaceBg, theme);
          return (
            <TitleBlock
              key={callout.index}
              titleBlock={callout.block}
              x={callout.x}
              y={callout.y}
              anchor={callout.side === "left" ? "end" : "start"}
              eyebrowColor={headingColor}
              textColor={headingColor}
              mutedColor={theme.colors.muted}
            />
          );
        })}
      </g>
    </g>
  );
}
