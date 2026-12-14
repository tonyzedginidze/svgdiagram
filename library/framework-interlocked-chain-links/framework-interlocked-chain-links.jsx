import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Pill, SOLID_FACE_RADIUS, STATUS_TONES, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, evenCeil, isometricProjection, itemColors,
  measurePill, prismFaceFills, roundCoordinate, roundedPolygonPath, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A flattened dimetric view: the chain runs along u, about 24° below the horizontal, so three links read left to right.
const VIEW = Object.freeze({ unitX: 0.94, unitY: 0.42, unitZ: 1 });
// One square link in grid px: its outer edge, the width of each bar in the link's plane, its thickness across that plane,
// the clearance between a bar and the bar of the neighbour it hooks, and how far a piece painted first runs on under the
// piece that covers it at their cut, so the cut leaves no seam.
const LINK = Object.freeze({ side: 176, bar: 32, thickness: 20, gap: 10, overlap: 2 });
// How far an opening's mask reaches past its link's outline.
const MASK_MARGIN = 4;
// Links alternate: the outer two lie flat and the middle one stands upright, threaded through both.
const KINDS = Object.freeze(["flat", "upright", "flat"]);
// Labels: the text column's widest line, the icon badge beside it, the gaps between them, how far the side badges sit
// out from the chain, how far the top label rises above the chain, and the highlight pill above the title.
const LABEL = Object.freeze({ text: 200, badge: "md", pill: "sm", textGap: 10, titleGap: 2, pillGap: 6, gutter: 40, lift: 18 });

// A link's own frame: u along the chain, w across it in the link's plane, n through its thickness.
const gridPoint = (kind, [u, w, n]) => (kind === "flat" ? [u, w, n] : [u, n, w]);

// Where each link is cut across w for painting: the upright stays whole; the left flat link is cut at the upright's back
// plane and the right one at its front plane. Nothing of a flat link's back piece can cover the upright and the upright
// can cover nothing of its front piece, so back pieces, the upright, then front pieces paint both crossings correctly:
// the upright passes over the left link's back bar and under its front, and over the right link's crossing bar.
const CUTS = Object.freeze([-LINK.thickness / 2, null, LINK.thickness / 2]);

// One link drawn whole with the faces a viewer above the +u, +v corner sees: the walls of its opening, painted first, and
// the outer solid, whose face with the opening masks it out. A flat link also gets the page regions its back and front
// pieces cover (the back one running on LINK.overlap under the front), to clip the whole drawing to each.
function linkGeometry(kind, start, cut, project) {
  const { side, bar, thickness, overlap } = LINK, half = side / 2;
  const [a0, a1, h0, h1] = [start, start + side, start + bar, start + side - bar];
  const [w0, w1, hw0, hw1] = [-half, half, -half + bar, half - bar];
  const [n0, n1] = [-thickness / 2, thickness / 2];
  const face = (corners) => corners.map((corner) => project(gridPoint(kind, corner)));
  const plane = (corners) => face(corners.map(([u, w]) => [u, w, n1]));
  const outerU = ({ from, to }) => face([[a1, from, n0], [a1, to, n0], [a1, to, n1], [a1, from, n1]]);
  const holeU = ({ from, to }) => face([[h0, Math.max(from, hw0), n0], [h0, Math.min(to, hw1), n0], [h0, Math.min(to, hw1), n1], [h0, Math.max(from, hw0), n1]]);
  const whole = { from: w0, to: w1 };
  const outerW = face([[a0, w1, n0], [a1, w1, n0], [a1, w1, n1], [a0, w1, n1]]);
  const holeW = face([[h0, hw0, n0], [h1, hw0, n0], [h1, hw0, n1], [h0, hw0, n1]]);
  const geometry = {
    kind,
    // The floor or back wall of the opening shades as a top on the upright and as a lit side on a flat link.
    openingWalls: [{ fill: "right", points: holeU(whole) }, { fill: kind === "flat" ? "left" : "top", points: holeW }],
    outer: kind === "flat"
      ? { top: plane([[a0, w0], [a1, w0], [a1, w1], [a0, w1]]), sides: [{ facing: "left", points: outerW }, { facing: "right", points: outerU(whole) }] }
      : { top: outerW, sides: [{ facing: "left", points: plane([[a0, w0], [a1, w0], [a1, w1], [a0, w1]]) }, { facing: "right", points: outerU(whole) }] },
    opening: plane([[h0, hw0], [h1, hw0], [h1, hw1], [h0, hw1]]),
  };
  if (cut === null) return geometry;
  const back = { from: w0, to: cut + overlap }, front = { from: cut, to: w1 };
  return {
    ...geometry,
    regions: {
      back: [plane([[a0, w0], [a1, w0], [a1, back.to], [h1, back.to], [h1, hw0], [h0, hw0], [h0, back.to], [a0, back.to]]), outerU(back), holeU(back), holeW],
      front: [plane([[a0, front.from], [h0, front.from], [h0, hw1], [h1, hw1], [h1, front.from], [a1, front.from], [a1, w1], [a0, w1]]), outerU(front), holeU(front), outerW],
    },
  };
}

// Back pieces of both flat links, the upright whole, then both front pieces (CUTS).
const PAINT_ORDER = Object.freeze([{ link: 0, region: "back" }, { link: 2, region: "back" }, { link: 1 }, { link: 0, region: "front" }, { link: 2, region: "front" }]);

const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});

// Where each link's leader starts and which way its label sits: the left link's front face below its left bar, the
// upright's top bar, and the right link's outer end face beside its back bar.
function anchorOf(kind, start, index) {
  const { side, bar } = LINK, half = side / 2;
  if (index === 0) return { side: "left", point: gridPoint(kind, [start + bar / 2, half, 0]) };
  if (index === 1) return { side: "top", point: gridPoint(kind, [start + half, half, 0]) };
  return { side: "right", point: gridPoint(kind, [start + side, -half + bar / 2, 0]) };
}

export function layoutChainLinks({ components, highlight }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const pitch = LINK.side - LINK.bar * 2 - LINK.gap;
  const links = KINDS.map((kind, index) => {
    const geometry = linkGeometry(kind, index * pitch, CUTS[index], project);
    const box = boundsOf([geometry.outer.top, ...geometry.outer.sides.map((side) => side.points)].flat());
    return { ...geometry, index, start: index * pitch, box };
  });
  const chain = boundsOf(links.flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]]));
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;

  const labels = components.map((component, index) => {
    const link = links[index], anchor = anchorOf(link.kind, link.start, index);
    const [anchorX, anchorY] = project(anchor.point);
    const highlighted = highlight?.title === component.title;
    const pill = highlighted ? measurePill(highlight.label, { size: LABEL.pill, measureText }) : null;
    const title = wrapLines(component.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(component.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const pillHeight = pill ? pill.height + LABEL.pillGap : 0;
    const textHeight = pillHeight + title.height + LABEL.titleGap + description.height;
    const textWidth = Math.max(pill?.width ?? 0, title.width, description.width);
    const height = Math.max(badgeSize, textHeight);
    const centerY = anchor.side === "top" ? chain.top - LABEL.lift - height / 2 : anchorY;
    const badgeX = { left: chain.left - LABEL.gutter - badgeSize, top: anchorX - badgeSize / 2, right: chain.right + LABEL.gutter }[anchor.side];
    const end = anchor.side === "left";
    const textX = end ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
    const leaderEnd = { left: [badgeX + badgeSize, anchorY], top: [anchorX, centerY + badgeSize / 2], right: [badgeX, anchorY] }[anchor.side];
    const textY = centerY - textHeight / 2;
    return {
      index, component, highlighted, pill, title, description,
      anchor: end ? "end" : "start",
      leader: [[anchorX, anchorY], leaderEnd].map((point) => point.map(roundCoordinate)),
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(centerY - badgeSize / 2),
      textX: roundCoordinate(textX), pillX: roundCoordinate(end ? textX - (pill?.width ?? 0) : textX), pillY: roundCoordinate(textY),
      titleY: roundCoordinate(textY + pillHeight), descriptionY: roundCoordinate(textY + pillHeight + title.height + LABEL.titleGap),
      box: { left: end ? textX - textWidth : badgeX, right: end ? badgeX + badgeSize : textX + textWidth, top: centerY - height / 2, bottom: centerY + height / 2 },
    };
  });

  const extent = {
    left: Math.min(chain.left, ...labels.map(({ box }) => box.left)), right: Math.max(chain.right, ...labels.map(({ box }) => box.right)),
    top: Math.min(chain.top, ...labels.map(({ box }) => box.top)), bottom: Math.max(chain.bottom, ...labels.map(({ box }) => box.bottom)),
  };
  return {
    width: evenCeil(extent.right - extent.left + padding * 2), height: evenCeil(extent.bottom - extent.top + padding * 2),
    shiftX: roundCoordinate(padding - extent.left), shiftY: roundCoordinate(padding - extent.top),
    links: links.map((link, index) => ({ ...link, highlighted: labels[index].highlighted })),
    painted: PAINT_ORDER,
    labels,
  };
}

// A whole link: its opening's walls, then the outer solid with the opening masked out of its face.
function LinkSolid({ link, color, treatment }) {
  const theme = useTheme(), fills = prismFaceFills(color, theme), { box } = link;
  const opening = roundedPolygonPath(link.opening, SOLID_FACE_RADIUS), maskId = scopedId("chain-link-opening", [opening]);
  return <g>
    <defs>
      <mask id={maskId} maskUnits="userSpaceOnUse" x={box.left - MASK_MARGIN} y={box.top - MASK_MARGIN} width={box.right - box.left + MASK_MARGIN * 2} height={box.bottom - box.top + MASK_MARGIN * 2}>
        <rect x={box.left - MASK_MARGIN} y={box.top - MASK_MARGIN} width={box.right - box.left + MASK_MARGIN * 2} height={box.bottom - box.top + MASK_MARGIN * 2} fill="white" />
        <path d={opening} fill="black" />
      </mask>
    </defs>
    {link.openingWalls.map((wall, index) => (
      <StyleShape key={index} points={wall.points} color={fills[wall.fill]} treatment={treatment} radius={SOLID_FACE_RADIUS} light={wall.fill === "top" ? undefined : "upright"} />
    ))}
    <g mask={`url(#${maskId})`}><StyleSolid faces={link.outer} color={color} treatment={treatment} /></g>
  </g>;
}

// A link, or the back or front piece of a flat one: the whole link clipped to that piece's page region.
function ChainPiece({ link, region, color, treatment }) {
  if (!region) return <LinkSolid link={link} color={color} treatment={treatment} />;
  const polygons = link.regions[region], clipId = scopedId("chain-link-piece", polygons.flat());
  return <g>
    <defs><clipPath id={clipId}>{polygons.map((points, index) => <polygon key={index} points={points.map((point) => point.join(",")).join(" ")} />)}</clipPath></defs>
    <g clipPath={`url(#${clipId})`}><LinkSolid link={link} color={color} treatment={treatment} /></g>
  </g>;
}

export function ChainLinksBody({ layout, options }) {
  const { colors } = useTheme();
  const accents = itemColors(layout.links.length, { colors: "palette", palette: options.palette || colors.palette });
  const fills = layout.links.map((link, index) => (link.highlighted ? STATUS_TONES.negative : accents[index]));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {layout.painted.map(({ link, region }, order) => <ChainPiece key={order} link={layout.links[link]} region={region} color={fills[link]} treatment={paint} />)}
      {layout.labels.map((label) => {
        const [[x1, y1], [x2, y2]] = label.leader;
        return <g key={label.index}>
          <Connector x1={x1} y1={y1} x2={x2} y2={y2} route="straight" lineWidth={1} cap="round" color={colors.muted} />
          <Marker x={x1} y={y1} size="sm" color={fills[label.index]} />
          <Badge icon={label.component.icon} size={LABEL.badge} x={label.badgeX} y={label.badgeY} radius="full" color={fills[label.index]} variant="solid" />
          {label.pill && <Pill pill={label.pill} x={label.pillX} y={label.pillY} variant="tint" color={STATUS_TONES.negative} />}
          <TextLines textLines={label.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={colors.strong} />
          <TextLines textLines={label.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}
