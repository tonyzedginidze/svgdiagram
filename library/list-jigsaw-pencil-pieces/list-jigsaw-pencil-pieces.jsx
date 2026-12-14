import React from "react";
import {
  BADGE_SIZES, Badge, Callout, Surface, evenCeil, measureCallout, mixHex, paletteColor, roundCoordinate, roundedPolygonPath, roundedRectPath, scopedId, seriesColors, styleGeometry, styleText,
  useTheme,
} from "svgdiagram-ai/kit";

// The painted body: its width, the height of one piece, and the share of the width each side facet of the hexagonal
// pencil takes, lit on the left and shaded on the right.
const BODY = Object.freeze({ width: 112, piece: 108, facet: 0.2, light: 0.22, shade: 0.16 });
// One tab, in pixels along the seam from its center and out of the piece that owns it: the cubic segments run from the
// shoulder through the pinched neck around the round head and back. The tab sits offset from the seam's middle, the
// offset alternating side by seam, and seams alternate which piece owns the tab. reach covers how far a tab or the
// paint's scallops pass a piece's straight top or bottom.
const TAB = Object.freeze({
  offset: 0.24,
  shoulder: 15,
  reach: 34,
  curves: [
    [[-7, 0], [-4.5, 3], [-5.5, 9]], [[-6.5, 15], [-12, 14.5], [-12, 20]], [[-12, 26.1], [-6.1, 31], [0, 31]],
    [[6.1, 31], [12, 26.1], [12, 20]], [[12, 14.5], [6.5, 15], [5.5, 9]], [[4.5, 3], [7, 0], [15, 0]],
  ],
});
// The bevel: how far the lit rim along up-facing edges and the shaded rim along down-facing edges reach into a piece.
const BEVEL = Object.freeze({ rim: 4, light: 0.42, shade: 0.24 });
// The seam cut between pieces, drawn in the panel color.
const SEAM = Object.freeze({ width: 2 });
// The eraser and the metal ferrule that crimps it on: heights, the ferrule's overhang past the body, the eraser's inset
// and corner radius, and the ferrule's crimp ridges as shares of its height.
const CAP = Object.freeze({ eraser: 34, eraserInset: 3, eraserRadius: 12, ferrule: 34, overhang: 3, ridges: [0.3, 0.7], ridge: 2.5 });
// The sharpened end: the cone's height as a share of the body width, the graphite's share of it, how deep the paint's
// scallops dip into the wood, and the rounding of the graphite point.
const TIP = Object.freeze({ cone: 1.02, lead: 0.32, scallop: 9, point: 3, wood: 0.6 });
// Labels: their wrap width, the leader's length, the gap between the leader's marker and the pencil.
const LABEL = Object.freeze({ maxWidth: 230, wordCap: 280, leader: 40, clearance: 16 });
// The flat drop shadow the pencil casts on the panel.
const SHADOW = Object.freeze({ x: 5, y: 5, depth: 0.07 });
const BADGE = Object.freeze({ size: "md" });

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const polygonPath = (points) => `M${points.map(([x, y]) => point(x, y)).join("L")}Z`;

// The edge from start along the unit direction for length, with a tab whose center sits center px along it, bulging out of
// the piece being traced (out 1) or into it as the blank (out -1). The outward normal is the direction turned clockwise
// round the piece, so one seam traced from either piece gives the same curve.
function tabEdge([x, y], [ux, uy], length, center, out) {
  const [nx, ny] = [uy * out, -ux * out];
  const at = ([along, across]) => point(x + (center + along) * ux + across * nx, y + (center + along) * uy + across * ny);
  return `L${at([-TAB.shoulder, 0])}${TAB.curves.map((curve) => `C${curve.map(at).join(" ")}`).join("")}L${point(x + length * ux, y + length * uy)}`;
}

export function layoutJigsawPencil({ parts }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = parts.length, width = BODY.width, height = BODY.piece;
  const callouts = parts.map((part) => measureCallout(part, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText, style }));
  const sideWidth = Math.ceil(Math.max(...callouts.map((callout) => callout.width)));

  const left = padding + sideWidth + LABEL.leader + LABEL.clearance, right = left + width, middle = left + width / 2;
  const eraserTop = padding, bodyTop = eraserTop + CAP.eraser + CAP.ferrule, bodyBottom = bodyTop + count * height;
  const coneTip = bodyBottom + width * TIP.cone;
  const facet = width * BODY.facet;
  const seamCenter = (seam) => middle + (seam % 2 ? 1 : -1) * width * TAB.offset;
  const tabDown = (seam) => seam % 2 === 0;

  const scallops = [[right, right - facet], [right - facet, left + facet], [left + facet, left]]
    .map(([from, to]) => `Q${point((from + to) / 2, bodyBottom + TIP.scallop * 2)} ${point(to, bodyBottom)}`).join("");
  const pieces = parts.map((part, index) => {
    const top = bodyTop + index * height, bottom = top + height;
    const topEdge = index === 0 ? `L${point(right, top)}` : tabEdge([left, top], [1, 0], width, seamCenter(index - 1) - left, tabDown(index - 1) ? -1 : 1);
    const bottomEdge = index === count - 1 ? scallops : tabEdge([right, bottom], [-1, 0], width, right - seamCenter(index), tabDown(index) ? 1 : -1);
    const outline = `M${point(left, top)}${topEdge}L${point(right, bottom)}${bottomEdge}Z`;
    const centerY = top + height / 2, side = index % 2 === 0 ? "right" : "left";
    const anchorX = side === "right" ? right + LABEL.clearance : left - LABEL.clearance;
    const callout = callouts[index];
    return {
      part, top, outline, side, faceY: top - TAB.reach, faceHeight: height + 2 * TAB.reach, callout, anchorX, anchorY: roundCoordinate(centerY),
      calloutX: side === "right" ? anchorX + LABEL.leader : anchorX - LABEL.leader, calloutY: roundCoordinate(centerY - callout.lineY),
      badgeX: roundCoordinate(middle - BADGE_SIZES[BADGE.size].badgeSize / 2), badgeY: roundCoordinate(centerY - BADGE_SIZES[BADGE.size].badgeSize / 2),
    };
  });
  const seams = pieces.slice(1).map((piece, index) => `M${point(left, piece.top)}${tabEdge([left, piece.top], [1, 0], width, seamCenter(index) - left, tabDown(index) ? -1 : 1)}`);

  const leadY = coneTip - (coneTip - bodyBottom) * TIP.lead, leadHalf = (width / 2) * TIP.lead;
  const ferruleLeft = left - CAP.overhang, ferruleWidth = width + 2 * CAP.overhang, ferruleTop = eraserTop + CAP.eraser;
  const labelBottom = Math.max(...pieces.map((piece) => piece.calloutY + piece.callout.height));
  const coneAt = (along) => left + facet + (middle - left - facet) * along;
  return {
    width: evenCeil(right + LABEL.clearance + LABEL.leader + sideWidth + padding),
    height: evenCeil(Math.max(coneTip + SHADOW.y, labelBottom) + padding),
    left, bodyWidth: width, facet, pieces, seams,
    eraser: roundedRectPath({ x: left + CAP.eraserInset, y: eraserTop, width: width - 2 * CAP.eraserInset, height: CAP.eraser + CAP.eraserRadius, radius: [CAP.eraserRadius, CAP.eraserRadius, 0, 0] }),
    eraserFacets: { x: left + CAP.eraserInset, y: eraserTop, width: width - 2 * CAP.eraserInset, height: CAP.eraser, facet: (width - 2 * CAP.eraserInset) * BODY.facet },
    ferrule: { x: ferruleLeft, y: ferruleTop, width: ferruleWidth, height: CAP.ferrule, ridges: CAP.ridges.map((share) => roundCoordinate(ferruleTop + CAP.ferrule * share)) },
    cone: polygonPath([[left, bodyBottom], [right, bodyBottom], [middle, coneTip]]),
    coneLit: polygonPath([[left, bodyBottom], [left + facet, bodyBottom], [middle, coneTip]]),
    coneShaded: polygonPath([[right - facet, bodyBottom], [right, bodyBottom], [middle, coneTip]]),
    lead: roundedPolygonPath([[middle - leadHalf, leadY], [middle + leadHalf, leadY], [middle, coneTip]].map((corner) => corner.map(roundCoordinate)), TIP.point),
    leadLit: polygonPath([[middle - leadHalf, leadY], [coneAt(1 - TIP.lead), leadY], [middle, coneTip - TIP.point]]),
    shadow: [
      roundedRectPath({ x: left + CAP.eraserInset, y: eraserTop, width: width - 2 * CAP.eraserInset, height: CAP.eraser, radius: [CAP.eraserRadius, CAP.eraserRadius, 0, 0] }),
      polygonPath([[ferruleLeft, ferruleTop], [ferruleLeft + ferruleWidth, ferruleTop], [ferruleLeft + ferruleWidth, bodyBottom], [right, bodyBottom], [middle, coneTip], [left, bodyBottom], [ferruleLeft, bodyBottom]]),
    ],
  };
}

// One piece: a lit rim along its up-facing edges, a shaded rim along its down-facing edges, and between them the base
// color with the pencil's lit and shaded side facets.
function Piece({ piece, fill, layout, clip }) {
  const { colors } = useTheme();
  const { left, bodyWidth: width, facet } = layout;
  return <g clipPath={`url(#${clip.piece})`}>
    <path d={piece.outline} fill={mixHex(fill, colors.surface, BEVEL.light)} />
    <path d={piece.outline} transform={`translate(0 ${BEVEL.rim})`} fill={mixHex(fill, colors.strong, BEVEL.shade)} />
    <g clipPath={`url(#${clip.raised})`}>
      <g clipPath={`url(#${clip.lowered})`}>
        <rect x={left} y={piece.faceY} width={width} height={piece.faceHeight} fill={fill} />
        <rect x={left} y={piece.faceY} width={roundCoordinate(facet)} height={piece.faceHeight} fill={mixHex(fill, colors.surface, BODY.light)} />
        <rect x={roundCoordinate(left + width - facet)} y={piece.faceY} width={roundCoordinate(facet)} height={piece.faceHeight} fill={mixHex(fill, colors.strong, BODY.shade)} />
      </g>
    </g>
  </g>;
}

export function JigsawPencilBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const fills = seriesColors(layout.pieces.length, { palette: options.palette || colors.palette, theme });
  const wood = mixHex(paletteColor("amber"), colors.surface, TIP.wood);
  const metal = mixHex(colors.muted, colors.surface, 0.5);
  const eraser = mixHex(colors.muted, colors.strong, 0.35);
  const metalId = scopedId("jigsaw-pencil-metal", [metal]);
  const clips = layout.pieces.map((piece, index) => {
    const key = [layout.left, piece.top, layout.bodyWidth, index, layout.pieces.length];
    return { piece: scopedId("jigsaw-pencil-piece", key), raised: scopedId("jigsaw-pencil-raised", key), lowered: scopedId("jigsaw-pencil-lowered", key) };
  });
  const { ferrule, eraserFacets: cap } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      <linearGradient id={metalId} x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor={mixHex(metal, colors.strong, 0.22)} />
        <stop offset={0.28} stopColor={mixHex(metal, colors.surface, 0.7)} />
        <stop offset={0.6} stopColor={metal} />
        <stop offset={1} stopColor={mixHex(metal, colors.strong, 0.3)} />
      </linearGradient>
      {layout.pieces.map((piece, index) => <React.Fragment key={index}>
        <clipPath id={clips[index].piece}><path d={piece.outline} /></clipPath>
        <clipPath id={clips[index].raised}><path d={piece.outline} transform={`translate(0 ${BEVEL.rim})`} /></clipPath>
        <clipPath id={clips[index].lowered}><path d={piece.outline} transform={`translate(0 ${-BEVEL.rim})`} /></clipPath>
      </React.Fragment>)}
    </defs>
    <g transform={`translate(${SHADOW.x} ${SHADOW.y})`} fill={mixHex(colors.soft, colors.strong, SHADOW.depth)}>
      {layout.shadow.map((d, index) => <path key={index} d={d} />)}
    </g>
    <path d={layout.cone} fill={wood} />
    <path d={layout.coneLit} fill={mixHex(wood, colors.surface, BODY.light)} />
    <path d={layout.coneShaded} fill={mixHex(wood, colors.strong, BODY.shade)} />
    <path d={layout.lead} fill={colors.strong} />
    <path d={layout.leadLit} fill={mixHex(colors.strong, colors.surface, 0.25)} />
    {layout.pieces.map((piece, index) => <Piece key={index} piece={piece} fill={fills[index]} layout={layout} clip={clips[index]} />)}
    {layout.seams.map((d, index) => <path key={index} d={d} fill="none" stroke={colors.soft} strokeWidth={SEAM.width} strokeLinejoin="round" />)}
    <path d={layout.eraser} fill={eraser} />
    <rect x={roundCoordinate(cap.x)} y={cap.y} width={roundCoordinate(cap.facet)} height={cap.height} fill={mixHex(eraser, colors.surface, BODY.light)} opacity={0.5} />
    <rect x={roundCoordinate(cap.x + cap.width - cap.facet)} y={cap.y} width={roundCoordinate(cap.facet)} height={cap.height} fill={mixHex(eraser, colors.strong, BODY.shade)} opacity={0.6} />
    <rect x={ferrule.x} y={ferrule.y} width={ferrule.width} height={ferrule.height} rx={2} fill={`url(#${metalId})`} />
    {ferrule.ridges.map((y) => <g key={y}>
      <rect x={ferrule.x} y={y - CAP.ridge} width={ferrule.width} height={CAP.ridge} fill={mixHex(metal, colors.strong, 0.28)} />
      <rect x={ferrule.x} y={y} width={ferrule.width} height={1} fill={mixHex(metal, colors.surface, 0.75)} />
    </g>)}
    {layout.pieces.map((piece, index) => <g key={index}>
      <Badge icon={piece.part.icon} size={BADGE.size} x={piece.badgeX} y={piece.badgeY} radius="full" color={fills[index]} />
      <Callout callout={piece.callout} x={piece.calloutX} y={piece.calloutY} side={piece.side} anchorX={piece.anchorX} anchorY={piece.anchorY} marker color={fills[index]} />
    </g>)}
  </g>;
}
