import React from "react";
import {
  Badge, Pill, Surface, TYPE_SCALE, TextLines, accentShade, badgeDimensions, evenCeil, measureLines,
  measurePill, roundCoordinate, roundedRectPath, scopedId, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Ring geometry per stage count: orbit radius (R), outer square half-size (H), frame band thickness (T), outer corner
// radius (rOut), radial outward nudge (contentShift) keeping each square's upright badge and numeral centered in its
// clear interior window, and tangential half-widths of the inner and outer crossing clip zones.
const RING_BY_COUNT = Object.freeze({
  6: Object.freeze({ R: 115, H: 62, T: 15, rOut: 20, contentShift: 3, innerZoneHalfW: 24, outerZoneHalfW: 32 }),
  7: Object.freeze({ R: 124, H: 60, T: 15, rOut: 20, contentShift: 4, innerZoneHalfW: 26, outerZoneHalfW: 34 }),
  8: Object.freeze({ R: 132, H: 58, T: 15, rOut: 20, contentShift: 5, innerZoneHalfW: 28, outerZoneHalfW: 36 }),
});

// Crossing clip zone radial padding beyond the band edges, plus layered cast-shadow crease stroke widths and opacities.
const CROSSING = Object.freeze({
  zonePad: 14,
  creaseWide: 10,
  creaseTight: 5,
  lightWideOpacity: 0.08,
  lightTightOpacity: 0.18,
  darkWideOpacity: 0.16,
  darkTightOpacity: 0.34,
});

// Subtle ground contact shadow beneath the ring on light themes (omitted on dark themes).
const SHADOW = Object.freeze({ x: 2, y: 4, opacity: 0.08 });

// Interior link content (small icon badge stacked above the bold two-digit numeral) and central hub core.
const LINK_CONTENT = Object.freeze({ badgeSize: "sm", numeralGap: 4 });
const HUB = Object.freeze({ badgeSize: "md", labelGap: 6, coreInset: 10 });

// Flanking callout columns: wrap width, step-pill to title gap, title to description gap, horizontal gutter from the
// ring's outer silhouette to each column, and minimum vertical gap between stacked callout blocks.
const CALLOUT = Object.freeze({
  textWidth: 214,
  pillGap: 8,
  titleGap: 4,
  gutter: 36,
  minGap: 18,
});

const DEG_TO_RAD = Math.PI / 180;

function distToRoundedSquare(px, py, half, radius) {
  const qx = Math.abs(px) - (half - radius);
  const qy = Math.abs(py) - (half - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

// Compute the exact radial intervals of the inner crossing, open overlap window, and outer crossing along the symmetry
// ray bisecting two adjacent links.
function crossingRadii(count, spec) {
  const { R, H, T, rOut } = spec;
  const h = H - T;
  const rIn = Math.max(4, rOut - T);
  const halfAlpha = Math.PI / count;
  const s = Math.sin(halfAlpha);
  const c = Math.cos(halfAlpha);

  let winMin = Infinity;
  let winMax = -Infinity;
  let bandMin = Infinity;
  let bandMax = -Infinity;

  for (let rho = 0; rho <= R + H * Math.SQRT2; rho += 0.5) {
    const lx = rho * s;
    const ly = R - rho * c;
    const inOuter = distToRoundedSquare(lx, ly, H, rOut) <= 0;
    const inInner = distToRoundedSquare(lx, ly, h, rIn) < 0;
    if (inOuter && !inInner) {
      if (rho < bandMin) bandMin = rho;
      if (rho > bandMax) bandMax = rho;
    } else if (inInner) {
      if (rho < winMin) winMin = rho;
      if (rho > winMax) winMax = rho;
    }
  }

  return {
    rhoInBot: roundCoordinate(bandMin),
    rhoMid: roundCoordinate((winMin + winMax) / 2),
    rhoOutTop: roundCoordinate(bandMax),
  };
}

// Exact bounding box of a single rounded square centered at (cx, cy) and rotated by angleDeg.
function rotatedRoundedSquareBounds(cx, cy, half, radius, angleDeg) {
  const rad = angleDeg * DEG_TO_RAD;
  const ca = Math.abs(Math.cos(rad));
  const sa = Math.abs(Math.sin(rad));
  const inner = half - radius;
  const extentX = inner * (ca + sa) + radius;
  const extentY = inner * (ca + sa) + radius;
  return {
    left: cx - extentX,
    right: cx + extentX,
    top: cy - extentY,
    bottom: cy + extentY,
  };
}

function measureCallout(stage, index, measureText, style) {
  const stepText = String(index + 1).padStart(2, "0");
  const pill = measurePill(stepText, { size: "sm", measureText });
  const title = wrapLines(stage.title, { style: style.title, maxWidth: CALLOUT.textWidth - pill.width - CALLOUT.pillGap, wordCap: Infinity, measureText });
  const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.textWidth, wordCap: Infinity, measureText });
  const headerWidth = pill.width + CALLOUT.pillGap + title.width;
  const headerHeight = Math.max(pill.height, title.height);
  const textWidth = Math.max(headerWidth, description.width);
  const height = headerHeight + CALLOUT.titleGap + description.height;
  return { stage, index, pill, title, description, headerHeight, textWidth, height };
}

export function layoutInterlinkedSquares({ hub, stages }, measureText, options) {
  const { padding, gap } = styleGeometry(options);
  const style = styleText(options);
  const count = stages.length;
  const base = RING_BY_COUNT[count];
  const baseCoreRadius = base.R - base.H;
  const hubBadge = badgeDimensions(HUB.badgeSize).badgeSize;
  const hubMaxWidth = Math.floor(2 * (baseCoreRadius - HUB.coreInset));
  const hubLabel = wrapLines(hub.label, { style: TYPE_SCALE.smallStrong, maxWidth: hubMaxWidth, wordCap: Infinity, measureText });
  const hubTotalH = hubBadge + HUB.labelGap + hubLabel.height;
  const coreRadius = Math.hypot(Math.max(hubBadge, hubLabel.width) / 2, hubTotalH / 2) + HUB.coreInset;
  const scale = Math.max(1, coreRadius / baseCoreRadius);
  const spec = Object.fromEntries(Object.entries(base).map(([key, value]) => [key, value * scale]));
  const { R, H, T, rOut, contentShift, innerZoneHalfW, outerZoneHalfW } = spec;
  const h = H - T;
  const rIn = Math.max(4, rOut - T);

  // Compound even-odd frame path centered at (0, 0) in local coordinates.
  const framePath = `${roundedRectPath({ x: -H, y: -H, width: 2 * H, height: 2 * H, radius: rOut })} ${roundedRectPath({ x: -h, y: -h, width: 2 * h, height: 2 * h, radius: rIn })}`;
  const { rhoInBot, rhoMid, rhoOutTop } = crossingRadii(count, spec);

  const linkBadge = badgeDimensions(LINK_CONTENT.badgeSize).badgeSize;
  const stepDeg = 360 / count;

  let ringLeft = Infinity;
  let ringRight = -Infinity;
  let ringTop = Infinity;
  let ringBottom = -Infinity;

  const links = stages.map((stage, index) => {
    const angleDeg = roundCoordinate(index * stepDeg);
    const rad = angleDeg * DEG_TO_RAD;
    const cx = roundCoordinate(R * Math.sin(rad));
    const cy = roundCoordinate(-R * Math.cos(rad));
    const bounds = rotatedRoundedSquareBounds(cx, cy, H, rOut, angleDeg);
    ringLeft = Math.min(ringLeft, bounds.left);
    ringRight = Math.max(ringRight, bounds.right);
    ringTop = Math.min(ringTop, bounds.top);
    ringBottom = Math.max(ringBottom, bounds.bottom);

    // Nudge the upright icon + numeral radially outward into the widest clear region of the square window.
    const contentR = R + contentShift;
    const contentX = roundCoordinate(contentR * Math.sin(rad));
    const contentY = roundCoordinate(-contentR * Math.cos(rad));
    const numeralText = String(index + 1).padStart(2, "0");
    const numeral = measureLines([numeralText], { style: TYPE_SCALE.smallStrong, measureText });
    const stackH = linkBadge + LINK_CONTENT.numeralGap + numeral.height;
    const badgeX = roundCoordinate(contentX - linkBadge / 2);
    const badgeY = roundCoordinate(contentY - stackH / 2);
    const numeralY = roundCoordinate(badgeY + linkBadge + LINK_CONTENT.numeralGap);

    return {
      index,
      stage,
      angleDeg,
      cx,
      cy,
      badgeX,
      badgeY,
      numeral,
      numeralX: contentX,
      numeralY,
    };
  });

  // One inner crossing (i OVER j) and one outer crossing (j OVER i) for each consecutive pair around the closed ring.
  const innerZoneTop = roundCoordinate(-rhoMid);
  const innerZoneBottom = roundCoordinate(-Math.max(0, rhoInBot - CROSSING.zonePad));
  const innerZoneHeight = roundCoordinate(innerZoneBottom - innerZoneTop);
  const outerZoneTop = roundCoordinate(-(rhoOutTop + CROSSING.zonePad));
  const outerZoneHeight = roundCoordinate(-rhoMid - outerZoneTop);

  const crossings = links.map((_, index) => ({
    index,
    nextIndex: (index + 1) % count,
    midAngleDeg: roundCoordinate((index + 0.5) * stepDeg),
  }));

  const hubBadgeX = roundCoordinate(-hubBadge / 2);
  const hubBadgeY = roundCoordinate(-hubTotalH / 2);
  const hubLabelY = roundCoordinate(hubBadgeY + hubBadge + HUB.labelGap);

  // Split callouts into right column (clockwise from 12 o'clock, top to bottom) and left column (matched top to bottom).
  const measured = stages.map((stage, index) => measureCallout(stage, index, measureText, style));
  const rightCount = Math.ceil(count / 2);
  const rightRows = measured.slice(0, rightCount);
  const leftRows = measured.slice(rightCount).reverse();

  const rowGap = Math.max(CALLOUT.minGap, Math.round(gap * 1.25));
  const rowPitch = Math.max(...measured.map((row) => row.height));
  const rightTextWidth = Math.max(...rightRows.map((row) => row.textWidth));
  const leftTextWidth = Math.max(...leftRows.map((row) => row.textWidth));
  const ringHalfSpan = Math.max(Math.abs(ringLeft), Math.abs(ringRight));
  const columnEdge = Math.ceil(ringHalfSpan) + CALLOUT.gutter + Math.round(gap * 0.4);

  const placeColumn = (rows, side) => {
    const totalHeight = rows.length * rowPitch + (rows.length - 1) * rowGap;
    const startY = -totalHeight / 2;
    const colWidth = side === "right" ? rightTextWidth : leftTextWidth;

    return rows.map((row, slot) => {
      const top = roundCoordinate(startY + slot * (rowPitch + rowGap) + (rowPitch - row.height) / 2);
      const pillY = roundCoordinate(top + (row.headerHeight - row.pill.height) / 2);
      const titleY = roundCoordinate(top + (row.headerHeight - row.title.height) / 2);
      const descY = roundCoordinate(top + row.headerHeight + CALLOUT.titleGap);

      if (side === "right") {
        const pillX = roundCoordinate(columnEdge);
        const titleX = roundCoordinate(pillX + row.pill.width + CALLOUT.pillGap);
        return {
          ...row,
          side,
          top,
          bottom: top + row.height,
          left: pillX,
          right: pillX + colWidth,
          pillX,
          pillY,
          titleX,
          titleY,
          descX: pillX,
          descY,
          anchor: "start",
        };
      }

      const rightEdge = roundCoordinate(-columnEdge);
      const pillX = roundCoordinate(rightEdge - row.pill.width);
      const titleX = roundCoordinate(pillX - CALLOUT.pillGap);
      return {
        ...row,
        side,
        top,
        bottom: top + row.height,
        left: rightEdge - colWidth,
        right: rightEdge,
        pillX,
        pillY,
        titleX,
        titleY,
        descX: rightEdge,
        descY,
        anchor: "end",
      };
    });
  };

  const callouts = [...placeColumn(rightRows, "right"), ...placeColumn(leftRows, "left")];

  const minX = Math.min(ringLeft, ...callouts.map((c) => c.left));
  const maxX = Math.max(ringRight + SHADOW.x, ...callouts.map((c) => c.right));
  const minY = Math.min(ringTop, ...callouts.map((c) => c.top));
  const maxY = Math.max(ringBottom + SHADOW.y, ...callouts.map((c) => c.bottom));
  const origin = [Math.ceil(padding - minX), Math.ceil(padding - minY)];

  return {
    width: evenCeil(origin[0] + maxX + padding),
    height: evenCeil(origin[1] + maxY + padding),
    origin,
    framePath,
    links,
    crossings,
    innerZone: { x: -innerZoneHalfW, y: innerZoneTop, width: 2 * innerZoneHalfW, height: innerZoneHeight },
    outerZone: { x: -outerZoneHalfW, y: outerZoneTop, width: 2 * outerZoneHalfW, height: outerZoneHeight },
    hub: { icon: hub.icon, label: hubLabel, badgeX: hubBadgeX, badgeY: hubBadgeY, labelY: hubLabelY },
    callouts,
  };
}

function linkTransform(link) {
  return `translate(${link.cx} ${link.cy}) rotate(${link.angleDeg})`;
}

export function InterlinkedSquaresBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const lightMode = theme.mode !== "dark";
  const panel = colors.soft;
  const stageColors = seriesColors(layout.links.length, { palette: options.palette || colors.palette, theme });
  const wideOpacity = lightMode ? CROSSING.lightWideOpacity : CROSSING.darkWideOpacity;
  const tightOpacity = lightMode ? CROSSING.lightTightOpacity : CROSSING.darkTightOpacity;

  const linkClipIds = layout.links.map((link) =>
    scopedId("sq-link", [layout.width, layout.height, link.index, link.cx, link.cy, link.angleDeg]),
  );
  const innerZoneIds = layout.crossings.map((c) =>
    scopedId("sq-in", [layout.width, layout.height, c.index, c.midAngleDeg, layout.innerZone.y, layout.innerZone.height]),
  );
  const outerZoneIds = layout.crossings.map((c) =>
    scopedId("sq-out", [layout.width, layout.height, c.index, c.midAngleDeg, layout.outerZone.y, layout.outerZone.height]),
  );

  const renderCrossing = (overLink, underClipId, zoneClipId, key) => (
    <g key={key} clipPath={`url(#${zoneClipId})`}>
      <g clipPath={`url(#${underClipId})`}>
        <path
          d={layout.framePath}
          transform={linkTransform(overLink)}
          fill="none"
          stroke={colors.strong}
          strokeWidth={CROSSING.creaseWide}
          strokeLinejoin="round"
          opacity={wideOpacity}
        />
        <path
          d={layout.framePath}
          transform={linkTransform(overLink)}
          fill="none"
          stroke={colors.strong}
          strokeWidth={CROSSING.creaseTight}
          strokeLinejoin="round"
          opacity={tightOpacity}
        />
      </g>
      <path
        d={layout.framePath}
        transform={linkTransform(overLink)}
        fill={stageColors[overLink.index]}
        fillRule="evenodd"
      />
    </g>
  );

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />
      <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
        <defs>
          {layout.links.map((link, i) => (
            <clipPath key={linkClipIds[i]} id={linkClipIds[i]}>
              <path d={layout.framePath} transform={linkTransform(link)} clipRule="evenodd" />
            </clipPath>
          ))}
          {layout.crossings.map((c, i) => (
            <React.Fragment key={c.index}>
              <clipPath id={innerZoneIds[i]}>
                <rect
                  x={layout.innerZone.x}
                  y={layout.innerZone.y}
                  width={layout.innerZone.width}
                  height={layout.innerZone.height}
                  transform={`rotate(${c.midAngleDeg})`}
                />
              </clipPath>
              <clipPath id={outerZoneIds[i]}>
                <rect
                  x={layout.outerZone.x}
                  y={layout.outerZone.y}
                  width={layout.outerZone.width}
                  height={layout.outerZone.height}
                  transform={`rotate(${c.midAngleDeg})`}
                />
              </clipPath>
            </React.Fragment>
          ))}
        </defs>

        {lightMode && (
          <g fill={colors.strong} opacity={SHADOW.opacity} transform={`translate(${SHADOW.x} ${SHADOW.y})`}>
            {layout.links.map((link) => (
              <path key={link.index} d={layout.framePath} transform={linkTransform(link)} fillRule="evenodd" />
            ))}
          </g>
        )}

        {/* Base pass: draw every complete rounded-square frame once with zero seams. */}
        {layout.links.map((link) => (
          <path
            key={link.index}
            d={layout.framePath}
            transform={linkTransform(link)}
            fill={stageColors[link.index]}
            fillRule="evenodd"
          />
        ))}

        {/* Over-crossing pass: bring the over-link forward with a clipped cast-shadow crease on the under-link. */}
        {layout.crossings.map((c, i) => (
          <React.Fragment key={c.index}>
            {renderCrossing(layout.links[c.index], linkClipIds[c.nextIndex], innerZoneIds[i], `in-${c.index}`)}
            {renderCrossing(layout.links[c.nextIndex], linkClipIds[c.index], outerZoneIds[i], `out-${c.index}`)}
          </React.Fragment>
        ))}

        {/* Upright icon badge and bold two-digit numeral centered in each open square window. */}
        {layout.links.map((link) => (
          <g key={link.index}>
            <Badge
              icon={link.stage.icon}
              x={link.badgeX}
              y={link.badgeY}
              size={LINK_CONTENT.badgeSize}
              radius="full"
              color={stageColors[link.index]}
              variant="tint"
              shell={false}
              borderStyle="none"
            />
            <TextLines textLines={link.numeral} x={link.numeralX} y={link.numeralY} anchor="middle" textColor={colors.strong} />
          </g>
        ))}

        {/* Central core hub icon badge and label. */}
        <Badge
          icon={layout.hub.icon}
          x={layout.hub.badgeX}
          y={layout.hub.badgeY}
          size={HUB.badgeSize}
          radius="full"
          variant="tint"
        />
        <TextLines textLines={layout.hub.label} x={0} y={layout.hub.labelY} anchor="middle" textColor={colors.strong} />

        {/* Flanking left and right callout columns. */}
        {layout.callouts.map((callout) => (
          <g key={callout.index}>
            <Pill pill={callout.pill} x={callout.pillX} y={callout.pillY} color={stageColors[callout.index]} variant="tint" />
            <TextLines
              textLines={callout.title}
              x={callout.titleX}
              y={callout.titleY}
              anchor={callout.anchor}
              textColor={accentShade(stageColors[callout.index], theme)}
            />
            <TextLines
              textLines={callout.description}
              x={callout.descX}
              y={callout.descY}
              anchor={callout.anchor}
              textColor={colors.muted}
            />
          </g>
        ))}
      </g>
    </g>
  );
}
