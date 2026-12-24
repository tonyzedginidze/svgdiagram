import React from "react";
import {
  englishLabels,
  Bullet,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  rampColors,
  roundCoordinate,
  roundedRectPath,
  scopedId,
  styleGeometry,
  styleText,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";
import { CONFUSION, CYNEFIN_DOMAINS } from "./domains.js";

// The domain field: its inset in the panel, how far each boundary's S-curve bows (bend is the Bézier control offset,
// reach the widest it actually strays from straight, 0.29 of bend), the white seam between domains, its corner radius,
// and the clear space between a domain's text and the boundaries or Confusion.
const FIELD = Object.freeze({ margin: 12, bend: 56, reach: 17, seam: 6, radius: 14, textGap: 16 });
// A domain's text column, sized from its widest line between these.
const COLUMN = Object.freeze({ min: 190, max: 240, bulletIndent: 16, headingGap: 2, practiceGap: 10, pointGap: 6 });
// Confusion's organic outline: radius factors at eight even angles from the top, smoothed into one closed curve and
// stretched wider than tall; the space kept between its text and the outline's innermost point; its smallest radius;
// its text width; and how far the smoothed curve can bulge past its widest factor.
const BLOB = Object.freeze({ factors: [1, 1.1, 0.94, 0.84, 0.96, 1.12, 0.9, 1.02], stretch: 1.18, inset: 8, minRadius: 52, textWidth: 150, overshoot: 1.04, textGap: 2 });
// The cliff between Clear and Chaotic: its stroke, and the fold, one curl at its foot that breaks over into Chaotic
// (its height above the field's edge and how far it curls back), and the gap between the cliff and its label.
const CLIFF = Object.freeze({ width: 2.5, labelGap: 8 });
const FOLD = Object.freeze({ height: 40, curl: 28 });
const DOMAIN_TINT = Object.freeze({ faintest: 0.9, deepest: 0.62 });

function domainBlock(label, practice, points, styles, measureText) {
  const wrap = (value, style, maxWidth) => wrapLines(value, { style, maxWidth, wordCap: Infinity, measureText });
  const heading = wrap(label, styles.title, COLUMN.max);
  const practiceLines = wrap(practice, TYPE_SCALE.small, COLUMN.max);
  const lines = points.map((point) => wrap(point, styles.description, COLUMN.max - COLUMN.bulletIndent));
  const pointsHeight = lines.reduce((sum, line) => sum + line.height, 0) + COLUMN.pointGap * Math.max(0, lines.length - 1);
  return {
    heading,
    practice: practiceLines,
    points: lines,
    width: Math.max(heading.width, practiceLines.width, ...lines.map((line) => line.width + COLUMN.bulletIndent)),
    height: heading.height + COLUMN.headingGap + practiceLines.height + COLUMN.practiceGap + pointsHeight,
  };
}

// A cubic S-curve between two points, bowing one way then the other across the straight line.
function sCurve([x1, y1], [x2, y2], bend) {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const length = Math.hypot(dx, dy);
  const [nx, ny] = [(-dy / length) * bend, (dx / length) * bend];
  return { from: [x1, y1], c1: [x1 + dx / 3 + nx, y1 + dy / 3 + ny], c2: [x1 + (2 * dx) / 3 - nx, y1 + (2 * dy) / 3 - ny], to: [x2, y2] };
}

const reversed = ({ from, c1, c2, to }) => ({ from: to, c1: c2, c2: c1, to: from });
const point = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const cubic = ({ c1, c2, to }) => `C ${point(c1)} ${point(c2)} ${point(to)}`;
const curvePath = (curve) => `M ${point(curve.from)} ${cubic(curve)}`;

// A smooth closed outline through points (Catmull-Rom as cubic Béziers).
function closedSmoothPath(points) {
  const at = (index) => points[(index + points.length) % points.length];
  const segments = points.map((_, index) => {
    const [p0, p1, p2, p3] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    return cubic({ c1: [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2: [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], to: p2 });
  });
  return `M ${point(points[0])} ${segments.join(" ")} Z`;
}

// How far a text block's inner corner must sit from Confusion's centre, vertically, to clear its outline (taken as an
// ellipse with the outline's widest reach) by gap, given how far the corner already sits from it horizontally.
function blobClearance(horizontal, { rx, ry }, gap) {
  const [a, b] = [rx + gap, ry + gap];
  return horizontal >= a ? 0 : b * Math.sqrt(1 - (horizontal / a) ** 2);
}

export function layoutCynefin(parameters, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const styles = styleText(options);
  const pad = geometry.padding;
  const unknown = parameters.unknownLabel ?? localize("Not specified");
  const entryOf = (kind) => parameters.entries.find((entry) => entry.kind === kind);

  const domains = CYNEFIN_DOMAINS.map((domain) => {
    const entry = entryOf(domain.kind);
    const empty = entry.points.length === 0;
    return { ...domain, empty, block: domainBlock(entry.label ?? localize(domain.label), entry.description ?? localize(domain.practice), empty ? [unknown] : entry.points, styles, measureText) };
  });
  const confusionEntry = entryOf(CONFUSION.kind);
  const confusionLabel = wrapLines(confusionEntry.label ?? localize(CONFUSION.label), { style: styles.title, maxWidth: BLOB.textWidth, wordCap: Infinity, measureText });
  const confusionPoints = confusionEntry.points.map((value) => wrapLines(value, { style: TYPE_SCALE.small, maxWidth: BLOB.textWidth, wordCap: Infinity, measureText }));
  const confusionHeight = confusionLabel.height + confusionPoints.reduce((sum, line) => sum + BLOB.textGap + line.height, 0);
  const confusionWidth = Math.max(confusionLabel.width, ...confusionPoints.map((line) => line.width));
  const innermost = Math.min(...BLOB.factors);
  const radius = Math.max(BLOB.minRadius, Math.hypot(confusionWidth / 2 / BLOB.stretch, confusionHeight / 2) / innermost + BLOB.inset);
  const widest = Math.max(...BLOB.factors) * BLOB.overshoot * radius;
  const blobReach = { rx: widest * BLOB.stretch, ry: widest };
  const cliffLabel = parameters.cliffLabel === undefined ? undefined : wrapLines(parameters.cliffLabel, { style: TYPE_SCALE.smallStrong, maxWidth: 150, wordCap: Infinity, measureText });

  const cliffWidth = cliffLabel ? FIELD.reach + CLIFF.labelGap + cliffLabel.width + FIELD.textGap : 0;
  const column = Math.max(COLUMN.min, ...domains.map(({ block }) => block.width));
  // Wide enough for a domain's column beside the boundary's bow, and on the Chaotic side, beside the fold's curl.
  const cellWidth = Math.ceil(Math.max(pad + column + Math.max(FIELD.reach + pad, FOLD.curl + FIELD.textGap), blobReach.rx + FIELD.textGap + pad, cliffWidth + pad));
  // Each domain's text hugs its outer corner. The cliff label sits at the cliff's foot on the Clear side; when Clear's
  // text would reach it, Clear's text rises above it.
  const labelRight = cliffWidth;
  const clearLifted = cliffLabel !== undefined && cellWidth - pad - domains.find(({ kind }) => kind === "clear").block.width < labelRight;
  const lift = (domain) => (domain.kind === "clear" && clearLifted ? cliffLabel.height + FIELD.textGap : 0);
  const needed = (domain) => {
    const inner = cellWidth - pad - domain.block.width;
    return pad + lift(domain) + domain.block.height + Math.max(FIELD.reach + FIELD.textGap, blobClearance(inner, blobReach, FIELD.textGap));
  };
  const rowHeight = (row) => Math.ceil(Math.max(blobReach.ry + FIELD.textGap, ...domains.filter((domain) => domain.row === row).map(needed)));
  const [topHeight, bottomHeight] = [rowHeight(0), Math.max(rowHeight(1), cliffLabel ? cliffLabel.height + pad + FOLD.height : 0)];

  const field = { x: FIELD.margin, y: FIELD.margin, width: cellWidth * 2, height: topHeight + bottomHeight };
  const [cx, cy] = [field.x + cellWidth, field.y + topHeight];
  const [right, bottom] = [field.x + field.width, field.y + field.height];
  const curves = {
    top: sCurve([cx, field.y], [cx, cy], FIELD.bend),
    left: sCurve([field.x, cy], [cx, cy], -FIELD.bend),
    right: sCurve([right, cy], [cx, cy], FIELD.bend * 0.8),
    cliff: sCurve([cx, cy], [cx, bottom - FOLD.height], -FIELD.bend),
  };
  const foot = [cx, bottom];
  const regions = {
    complex: `M ${point([field.x, field.y])} L ${point([cx, field.y])} ${cubic(curves.top)} ${cubic(reversed(curves.left))} Z`,
    complicated: `M ${point([cx, field.y])} L ${point([right, field.y])} L ${point([right, cy])} ${cubic(curves.right)} ${cubic(reversed(curves.top))} Z`,
    chaotic: `M ${point([field.x, cy])} ${cubic(curves.left)} ${cubic(curves.cliff)} L ${point(foot)} L ${point([field.x, bottom])} Z`,
    clear: `M ${point([right, cy])} L ${point([right, bottom])} L ${point(foot)} L ${point(curves.cliff.to)} ${cubic(reversed(curves.cliff))} ${cubic(reversed(curves.right))} Z`,
  };
  const placed = domains.map((domain) => ({
    ...domain,
    x: domain.column === 0 ? field.x + pad : right - pad - domain.block.width,
    y: domain.row === 0 ? field.y + pad : bottom - pad - lift(domain) - domain.block.height,
  }));
  const blobPoints = BLOB.factors.map((factor, index) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / BLOB.factors.length;
    return [cx + radius * factor * BLOB.stretch * Math.cos(angle), cy + radius * factor * Math.sin(angle)];
  });
  // The cliff continues from its S-curve, tangent to it, into one curl that breaks over into Chaotic near the foot.
  const { c2, to } = curves.cliff;
  const [tx, ty] = [to[0] - c2[0], to[1] - c2[1]];
  const scale = (FOLD.height * 0.6) / Math.hypot(tx, ty);
  const crest = [to[0] - FOLD.curl * 0.55, bottom - FOLD.height * 0.28];
  const fold = `M ${point(curves.cliff.from)} ${cubic(curves.cliff)} C ${point([to[0] + tx * scale, to[1] + ty * scale])} ${point([to[0] - FOLD.curl * 0.1, bottom - 4])} ${point(crest)} C ${point([crest[0] - FOLD.curl * 0.35, crest[1] - 6])} ${point([to[0] - FOLD.curl, bottom - FOLD.height * 0.5])} ${point([to[0] - FOLD.curl * 0.7, bottom - FOLD.height * 0.62])}`;
  return {
    width: field.width + FIELD.margin * 2,
    height: bottom + FIELD.margin,
    field,
    center: [cx, cy],
    curves,
    foot,
    regions,
    domains: placed,
    fold,
    blob: { path: closedSmoothPath(blobPoints), label: confusionLabel, points: confusionPoints, top: cy - confusionHeight / 2 },
    cliffLabel: cliffLabel && { lines: cliffLabel, x: cx + FIELD.reach + CLIFF.labelGap, y: bottom - pad - cliffLabel.height },
  };
}

function DomainText({ domain }) {
  const { colors } = useTheme();
  const { block, x } = domain;
  let y = domain.y + block.heading.height + COLUMN.headingGap + block.practice.height + COLUMN.practiceGap;
  return (
    <g>
      <TextLines textLines={block.heading} x={x} y={domain.y} textColor={colors.strong} />
      <TextLines textLines={block.practice} x={x} y={domain.y + block.heading.height + COLUMN.headingGap} textColor={colors.muted} />
      {block.points.map((line, index) => {
        const top = y;
        y += line.height + COLUMN.pointGap;
        return domain.empty ? (
          <TextLines key={index} textLines={line} x={x} y={top} textColor={colors.muted} />
        ) : (
          <g key={index}>
            <Bullet x={x + 3} y={top} lineSpacing={line.style.lineSpacing} kind="dot" />
            <TextLines textLines={line} x={x + COLUMN.bulletIndent} y={top} />
          </g>
        );
      })}
    </g>
  );
}

export function DiagramBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const l = layout;
  const accent = options.accent ?? colors.accent;
  const cliffColor = accentShade(accent, theme);
  const tints = rampColors(accent, CYNEFIN_DOMAINS.length, { ...DOMAIN_TINT, theme });
  const clipId = scopedId("cynefin-field", [l.field.width, l.field.height]);
  const [cx] = l.center;
  let confusionY = l.blob.top + l.blob.label.height;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={colors.soft} border={false} />
      <defs>
        <clipPath id={clipId}>
          <path d={roundedRectPath({ ...l.field, radius: FIELD.radius })} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {l.domains.map((domain) => <path key={domain.kind} d={l.regions[domain.kind]} fill={tints[domain.depth]} />)}
        {[l.curves.top, l.curves.left, l.curves.right].map((curve, index) => (
          <path key={index} d={curvePath(curve)} fill="none" stroke={colors.surface} strokeWidth={FIELD.seam} strokeLinecap="round" />
        ))}
        <path d={`${curvePath(l.curves.cliff)} L ${point(l.foot)}`} fill="none" stroke={colors.surface} strokeWidth={FIELD.seam} strokeLinecap="round" />
        <path d={l.fold} fill="none" stroke={cliffColor} strokeWidth={CLIFF.width} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d={l.blob.path} fill={colors.surface} stroke={accent} strokeWidth={1.5} strokeDasharray="5 4" />
      <TextLines textLines={l.blob.label} x={cx} y={l.blob.top} anchor="middle" textColor={colors.strong} />
      {l.blob.points.map((line, index) => {
        const top = confusionY + BLOB.textGap;
        confusionY = top + line.height;
        return <TextLines key={index} textLines={line} x={cx} y={top} anchor="middle" />;
      })}
      {l.domains.map((domain) => <DomainText key={domain.kind} domain={domain} />)}
      {l.cliffLabel && <TextLines textLines={l.cliffLabel.lines} x={l.cliffLabel.x} y={l.cliffLabel.y} textColor={cliffColor} />}
    </g>
  );
}
