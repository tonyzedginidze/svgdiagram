import React from "react";
import {
  Badge, BADGE_SIZES, Pill, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, measureLines, measurePill, pointOnCircle, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Central braided ring: distance from the ring origin to each arc's center of curvature, arc half-width (full band is
// 2 * half), target crescent peek (as a fraction of half-width) where an under-arc flanks its over-arc along each lens
// so adjacent arcs overlap cleanly with no hairline slit, and slight inward shift of each bay numeral toward the cradle.
const RING = Object.freeze({ centerRadius: 152, halfWidth: 11, peekRatio: 0.74, numeralInset: 0.08 });

// Subtle depth cues: ground drop shadow under the braided flower on light backgrounds, and directional cast-shadow
// crease from each over-arc onto the under-arc it crosses (offset along the chord toward the under-arc's center).
const SHADOW = Object.freeze({ groundX: 2, groundY: 3, groundOpacity: 0.09, creaseShift: 3.5, creaseOpacityLight: 0.24, creaseOpacityDark: 0.36 });

// Flanking stage rows: wrap width for descriptions, badge size, spacing between badge, pill, title and description,
// horizontal gutter between the flower's outer reach and each side column, and vertical gap between stacked rows.
const ROW = Object.freeze({ textWidth: 212, badgeSize: "md", badgeGap: 12, pillGap: 8, titleGap: 4, gutter: 36, minGap: 14 });

const RAD_TO_DEG = 180 / Math.PI;

// Capsule-ended circular arc centered at (cx, cy), sweeping counter-clockwise (decreasing clockwise-from-top angle)
// from startAngle to endAngle. Both ends receive rounded semicircular caps of radius halfWidth.
function capsuleArcPath({ cx, cy, radius, halfWidth, startAngle, endAngle, capStart = true }) {
  const rOut = roundCoordinate(radius + halfWidth);
  const rIn = roundCoordinate(radius - halfWidth);
  const sweep = ((startAngle - endAngle) % 360 + 360) % 360;
  const large = sweep > 180 ? 1 : 0;
  const [ox0, oy0] = pointOnCircle({ cx, cy, radius: rOut, angle: startAngle });
  const [ox1, oy1] = pointOnCircle({ cx, cy, radius: rOut, angle: endAngle });
  const [ix1, iy1] = pointOnCircle({ cx, cy, radius: rIn, angle: endAngle });
  const [ix0, iy0] = pointOnCircle({ cx, cy, radius: rIn, angle: startAngle });
  const startJoin = capStart
    ? `A${halfWidth} ${halfWidth} 0 0 0 ${ox0} ${oy0}`
    : `L${ox0} ${oy0}`;
  return `M${ox0} ${oy0}A${rOut} ${rOut} 0 ${large} 0 ${ox1} ${oy1}A${halfWidth} ${halfWidth} 0 0 0 ${ix1} ${iy1}A${rIn} ${rIn} 0 ${large} 1 ${ix0} ${iy0}${startJoin}Z`;
}

function measureRow(stage, index, measureText, style) {
  const stepText = String(index + 1).padStart(2, "0");
  const title = wrapLines(stage.title, { style: style.title, maxWidth: ROW.textWidth, wordCap: Infinity, measureText });
  const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: ROW.textWidth, wordCap: Infinity, measureText });
  const pill = measurePill(stepText, { size: "sm", measureText });
  const headerWidth = pill.width + ROW.pillGap + title.width;
  const headerHeight = Math.max(pill.height, title.height);
  const textWidth = Math.max(headerWidth, description.width);
  const contentHeight = headerHeight + ROW.titleGap + description.height;
  return { stage, index, stepText, title, description, pill, headerHeight, textWidth, contentHeight };
}

export function layoutInterlacedArcs({ stages }, measureText, options) {
  const { padding, gap } = styleGeometry(options);
  const style = styleText(options);
  const count = stages.length;
  const D = RING.centerRadius;
  const w = RING.halfWidth;
  const alphaRad = Math.PI / count;
  const alphaDeg = 180 / count;
  const chordHalf = D * Math.sin(alphaRad);

  // Solve the lens half-angle beta so the widest centerline separation between adjacent arcs is 2 * peekRatio * w
  // (< 2 * w), guaranteeing a crisp crescent peek with zero internal hairline slit for every stage count 4..8.
  const c = (RING.peekRatio * w) / chordHalf;
  const cosBeta = 1 / (1 + c);
  const betaRad = Math.acos(cosBeta);
  const betaDeg = betaRad * RAD_TO_DEG;
  const radius = chordHalf / cosBeta;

  // Outer tip distance from origin (where adjacent arc centerlines meet) plus cap radius gives exact flower reach.
  const outerTipRadius = D * Math.cos(alphaRad) + radius * Math.sin(betaRad);
  const flowerReach = Math.ceil(outerTipRadius + w);

  const arcs = stages.map((_, index) => {
    const thetaDeg = (360 * index) / count;
    const [cx, cy] = pointOnCircle({ cx: 0, cy: 0, radius: D, angle: thetaDeg });
    const bellyAngle = thetaDeg + 180;
    const halfSweep = 90 - alphaDeg + betaDeg;
    const startAngle = bellyAngle + halfSweep;
    const endAngle = bellyAngle - halfSweep;

    const fullPath = capsuleArcPath({ cx, cy, radius, halfWidth: w, startAngle, endAngle, capStart: true });
    // Clockwise over-pass half runs from the belly midpoint to the clockwise tip, flush with the full arc underneath.
    const overHalfPath = capsuleArcPath({ cx, cy, radius, halfWidth: w, startAngle: bellyAngle, endAngle, capStart: false });

    // Unit vector from C_i toward C_{i+1} points along the chord into the under-arc's bay, placing the cast-shadow
    // crease cleanly along the exposed flank of under-arc (i + 1) % count.
    const nextThetaDeg = (360 * ((index + 1) % count)) / count;
    const [nx, ny] = pointOnCircle({ cx: 0, cy: 0, radius: D, angle: nextThetaDeg });
    const dx = nx - cx;
    const dy = ny - cy;
    const dist = Math.hypot(dx, dy);
    const shiftX = roundCoordinate((dx / dist) * SHADOW.creaseShift);
    const shiftY = roundCoordinate((dy / dist) * SHADOW.creaseShift);

    const numeralText = String(index + 1).padStart(2, "0");
    const numeral = measureLines([numeralText], { style: TYPE_SCALE.display, measureText });
    const numeralDist = D - radius * RING.numeralInset;
    const [numX, numY] = pointOnCircle({ cx: 0, cy: 0, radius: numeralDist, angle: thetaDeg });

    return {
      index,
      cx,
      cy,
      fullPath,
      overHalfPath,
      shiftX,
      shiftY,
      clipId: scopedId("interlaced-arc-clip", [count, index, roundCoordinate(cx), roundCoordinate(cy), roundCoordinate(radius)]),
      numeral,
      numeralX: numX,
      numeralY: roundCoordinate(numY - numeral.height / 2),
    };
  });

  const badgeSize = BADGE_SIZES[ROW.badgeSize].badgeSize;
  const measuredRows = stages.map((stage, index) => {
    const row = measureRow(stage, index, measureText, style);
    return { ...row, height: Math.max(row.contentHeight, badgeSize) };
  });

  const rightCount = Math.ceil(count / 2);
  const rightRows = measuredRows.slice(0, rightCount);
  // Left column runs top-to-bottom in reverse cycle order (e.g. 08, 07, 06, 05) so every row aligns with its bay.
  const leftRows = measuredRows.slice(rightCount).reverse();

  const rowGap = Math.max(ROW.minGap, Math.round(gap * 0.85));
  const rowPitch = Math.max(...measuredRows.map((row) => row.height));
  const leftTextWidth = Math.max(...leftRows.map((row) => row.textWidth));
  const rightTextWidth = Math.max(...rightRows.map((row) => row.textWidth));
  const columnEdge = flowerReach + ROW.gutter;

  const placeColumn = (column, side) => {
    const totalHeight = column.length * rowPitch + (column.length - 1) * rowGap;
    const startY = -totalHeight / 2;
    const colTextWidth = side === "right" ? rightTextWidth : leftTextWidth;
    return column.map((row, slot) => {
      const top = roundCoordinate(startY + slot * (rowPitch + rowGap) + (rowPitch - row.height) / 2);
      const contentTop = roundCoordinate(top + (row.height - row.contentHeight) / 2);
      const badgeY = roundCoordinate(top + (row.height - badgeSize) / 2);
      const titleY = roundCoordinate(contentTop + (row.headerHeight - row.title.height) / 2);
      const pillY = roundCoordinate(contentTop + (row.headerHeight - row.pill.height) / 2);
      const descY = roundCoordinate(contentTop + row.headerHeight + ROW.titleGap);

      if (side === "right") {
        const badgeX = roundCoordinate(columnEdge);
        const textLeft = roundCoordinate(badgeX + badgeSize + ROW.badgeGap);
        const pillX = textLeft;
        const titleX = roundCoordinate(pillX + row.pill.width + ROW.pillGap);
        return {
          ...row,
          side,
          top,
          bottom: top + row.height,
          left: badgeX,
          right: textLeft + colTextWidth,
          badgeX,
          badgeY,
          pillX,
          pillY,
          titleX,
          titleY,
          descX: textLeft,
          descY,
          anchor: "start",
        };
      }

      const badgeX = roundCoordinate(-columnEdge - badgeSize);
      const textRight = roundCoordinate(badgeX - ROW.badgeGap);
      const pillX = roundCoordinate(textRight - row.pill.width);
      const titleX = roundCoordinate(pillX - ROW.pillGap);
      return {
        ...row,
        side,
        top,
        bottom: top + row.height,
        left: textRight - colTextWidth,
        right: badgeX + badgeSize,
        badgeX,
        badgeY,
        pillX,
        pillY,
        titleX,
        titleY,
        descX: textRight,
        descY,
        anchor: "end",
      };
    });
  };

  const rows = [...placeColumn(rightRows, "right"), ...placeColumn(leftRows, "left")];

  const minX = Math.min(-flowerReach, ...rows.map((row) => row.left));
  const maxX = Math.max(flowerReach + SHADOW.groundX, ...rows.map((row) => row.right));
  const minY = Math.min(-flowerReach, ...rows.map((row) => row.top));
  const maxY = Math.max(flowerReach + SHADOW.groundY, ...rows.map((row) => row.bottom));
  const origin = [Math.ceil(padding - minX), Math.ceil(padding - minY)];

  return {
    width: evenCeil(origin[0] + maxX + padding),
    height: evenCeil(origin[1] + maxY + padding),
    origin,
    arcs,
    rows,
  };
}

export function InterlacedArcsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const light = theme.mode !== "dark";
  const panel = colors.soft;
  const fills = seriesColors(layout.arcs.length, { palette: options.palette || colors.palette, theme });
  const creaseOpacity = light ? SHADOW.creaseOpacityLight : SHADOW.creaseOpacityDark;
  const count = layout.arcs.length;
  const lastArc = layout.arcs[count - 1];
  const firstArc = layout.arcs[0];

  // Reverse paint order (N-1 down to 0) places every arc i over its clockwise neighbor i+1; one final wrap-around
  // over-pass of arc N-1 over arc 0 closes the cyclic weave seamlessly.
  const orderedIndices = Array.from({ length: count }, (_, step) => count - 1 - step);

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />
      <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
        <defs>
          {layout.arcs.map((arc) => (
            <clipPath key={arc.clipId} id={arc.clipId}>
              <path d={arc.fullPath} />
            </clipPath>
          ))}
        </defs>

        {light && (
          <g fill={colors.strong} opacity={SHADOW.groundOpacity} transform={`translate(${SHADOW.groundX} ${SHADOW.groundY})`}>
            {layout.arcs.map((arc) => (
              <path key={arc.index} d={arc.fullPath} />
            ))}
          </g>
        )}

        {orderedIndices.map((index) => {
          const arc = layout.arcs[index];
          const underArc = index < count - 1 ? layout.arcs[index + 1] : null;
          return (
            <g key={arc.index}>
              {underArc && (
                <path
                  d={arc.overHalfPath}
                  fill={colors.strong}
                  fillOpacity={creaseOpacity}
                  transform={`translate(${arc.shiftX} ${arc.shiftY})`}
                  clipPath={`url(#${underArc.clipId})`}
                />
              )}
              <path d={arc.fullPath} fill={fills[arc.index]} />
            </g>
          );
        })}

        <g>
          <path
            d={lastArc.overHalfPath}
            fill={colors.strong}
            fillOpacity={creaseOpacity}
            transform={`translate(${lastArc.shiftX} ${lastArc.shiftY})`}
            clipPath={`url(#${firstArc.clipId})`}
          />
          <path d={lastArc.overHalfPath} fill={fills[lastArc.index]} />
        </g>

        {layout.arcs.map((arc) => (
          <TextLines
            key={arc.index}
            textLines={arc.numeral}
            x={arc.numeralX}
            y={arc.numeralY}
            anchor="middle"
            textColor={accentShade(fills[arc.index], theme)}
          />
        ))}

        {layout.rows.map((row) => (
          <g key={row.index}>
            <Badge icon={row.stage.icon} size={ROW.badgeSize} radius="full" x={row.badgeX} y={row.badgeY} color={fills[row.index]} />
            <Pill pill={row.pill} x={row.pillX} y={row.pillY} color={fills[row.index]} variant="tint" />
            <TextLines textLines={row.title} x={row.titleX} y={row.titleY} anchor={row.anchor} textColor={accentShade(fills[row.index], theme)} />
            <TextLines textLines={row.description} x={row.descX} y={row.descY} anchor={row.anchor} textColor={colors.muted} />
          </g>
        ))}
      </g>
    </g>
  );
}
