import React from "react";
import {
  englishLabels,
  Connector, DASHES, Surface, TYPE_SCALE, TextLines, evenCeil, layoutLinkedGraph, measureLines, mixHex, offsetBand, pathLength, pointAlongPath, rampColors,
  roundCoordinate, smoothPath, styleGeometry, styleText, textOn, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// A concept capsule: how wide its label may run before wrapping, how far one long word may widen it, the room around the
// label, the narrowest capsule, and its largest corner radius.
const NODE = Object.freeze({ maxWidth: 136, wordCap: Infinity, paddingX: 16, paddingY: 9, minWidth: 76, radius: 18 });
// A tier's band: how far it reaches past its capsules above and below, and its corner radius.
const BAND = Object.freeze({ inset: 12, radius: 10 });
// The general-to-specific rail in the bands' left gutter: the room between a caption and the arrow, and from the gutter
// to the map.
const RAIL = Object.freeze({ captionGap: 8, gap: 20 });
// A link's arrowhead, the straight run kept before it so the head points squarely at its concept, the faintest tier's mix
// toward the surface, a branch's half width where it leaves its concept and where it reaches the approach, how finely its
// outline is sampled, and how far its fill is mixed toward the surface.
const LINK = Object.freeze({ head: Object.freeze({ length: 10, halfWidth: 6 }), approach: 16, faintest: 0.84, root: 4.5, tip: 1, sample: 7, tint: 0.35 });
// The key under the map: its sample line, the room between sample and text, between entries, and above the key.
const KEY = Object.freeze({ sample: 30, textGap: 8, itemGap: 24, gap: 14 });

const PHRASE_STYLE = TYPE_SCALE.smallStrong;

// A routed link as one tapering branch: each piece is a smooth line drawn toward the router's corners without leaving
// the channel they bound, so it keeps the clearances the router found, and the branch narrows steadily from its source
// to the short straight approach that carries the arrowhead. Returns each piece's centerline path, for a dashed
// cross-link, and its tapered outline.
function branchPieces(routes) {
  const end = routes.at(-1).at(-1), before = routes.at(-1).at(-2), run = Math.hypot(end[0] - before[0], end[1] - before[1]);
  const back = Math.min(LINK.approach, run / 2), from = [roundCoordinate(end[0] - ((end[0] - before[0]) / run) * back), roundCoordinate(end[1] - ((end[1] - before[1]) / run) * back)];
  const paths = routes.map((points, piece) => smoothPath(piece === routes.length - 1 ? [...points.slice(0, -1), from] : points, { curve: "basis" }));
  const lengths = paths.map((path) => pathLength(path)), total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  let travelled = 0;
  const pieces = paths.map((path, piece) => {
    const samples = Math.max(2, Math.ceil(lengths[piece] / LINK.sample));
    const line = [], halfWidths = [];
    for (let step = 0; step <= samples; step++) {
      const { x, y } = pointAlongPath(path, step / samples), last = line.at(-1);
      if (last && last[0] === x && last[1] === y) continue;
      line.push([x, y]);
      halfWidths.push(roundCoordinate(LINK.root - ((LINK.root - LINK.tip) * (travelled + (lengths[piece] * step) / samples)) / total));
    }
    travelled += lengths[piece];
    return { path, outline: line.length > 1 ? offsetBand(line, halfWidths).points : null };
  });
  return { pieces, approach: [from, end] };
}

export async function layoutTieredConceptMap({ nodes, edges }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), text = styleText(options);
  const labels = nodes.map((node) => wrapLines(node.label, { style: text.title, maxWidth: NODE.maxWidth, wordCap: NODE.wordCap, measureText }));
  const nodeHeight = evenCeil(Math.max(...labels.map((label) => label.height)) + NODE.paddingY * 2);
  const boxes = nodes.map((node, index) => ({ id: node.id, width: evenCeil(Math.max(NODE.minWidth, labels[index].width + NODE.paddingX * 2)), height: nodeHeight }));
  const graph = await layoutLinkedGraph({ nodes: boxes, edges, measureText, direction: "DOWN" });

  const rows = [...new Set(boxes.map((box) => graph.place.get(box.id).y))].sort((first, second) => first - second);
  const tierOf = new Map(boxes.map((box) => [box.id, rows.indexOf(graph.place.get(box.id).y)]));
  const general = wrapEyebrow(localize("General"), { maxWidth: 120, measureText }), specific = wrapEyebrow(localize("Specific"), { maxWidth: 120, measureText });
  const gutter = Math.ceil(Math.max(general.width, specific.width));
  const pad = geometry.padding;
  const originX = pad + BAND.inset + gutter + RAIL.gap, originY = pad + BAND.inset - Math.min(0, rows[0] - BAND.inset);
  const bandWidth = BAND.inset + gutter + RAIL.gap + graph.width + BAND.inset;
  const bands = rows.map((y) => ({ x: pad, y: originY + y - BAND.inset, width: bandWidth, height: nodeHeight + BAND.inset * 2 }));
  const railX = roundCoordinate(pad + BAND.inset + gutter / 2);
  const captionY = (band, caption) => roundCoordinate(band.y + (band.height - caption.height) / 2);
  const rail = {
    general: { textLines: general, x: railX, y: captionY(bands[0], general) },
    ...(rows.length > 1 && {
      specific: { textLines: specific, x: railX, y: captionY(bands.at(-1), specific) },
      arrow: { x: railX, y1: captionY(bands[0], general) + general.height + RAIL.captionGap, y2: captionY(bands.at(-1), specific) - RAIL.captionGap },
    }),
  };

  const links = edges.map((edge, index) => {
    const link = graph.links[index];
    const phrase = measureLines([link.label.pill.label], { style: PHRASE_STYLE, measureText });
    const routes = link.routes.map((route) => route.map(([x, y]) => [x + originX, y + originY]));
    return {
      cross: tierOf.get(edge.to) - tierOf.get(edge.from) !== 1,
      ...branchPieces(routes),
      phrase: {
        textLines: phrase,
        x: roundCoordinate(originX + link.label.x + link.label.pill.width / 2),
        y: roundCoordinate(originY + link.label.y + (link.label.pill.height - phrase.height) / 2),
      },
    };
  });
  const placed = boxes.map((box, index) => {
    const { x, y } = graph.place.get(box.id);
    return {
      x: originX + x, y: originY + y, width: box.width, height: box.height, tier: tierOf.get(box.id),
      label: { textLines: labels[index], x: roundCoordinate(originX + x + box.width / 2), y: roundCoordinate(originY + y + (box.height - labels[index].height) / 2) },
    };
  });

  const graphBottom = Math.max(originY + graph.height, bands.at(-1).y + bands.at(-1).height);
  const hasCross = links.some((link) => link.cross);
  const keyTexts = [localize("Proposition"), localize("Cross-link")].map((entry) => measureLines([entry], { style: TYPE_SCALE.small, measureText }));
  const keyY = graphBottom + KEY.gap;
  let keyX = pad + BAND.inset;
  const key = hasCross ? keyTexts.map((textLines, index) => {
    const entry = { cross: index === 1, x: keyX, y: keyY, textLines };
    keyX += KEY.sample + KEY.textGap + Math.ceil(textLines.width) + KEY.itemGap;
    return entry;
  }) : [];
  const keyHeight = hasCross ? KEY.gap + keyTexts[0].height : 0;
  return {
    width: evenCeil(Math.max(pad * 2 + bandWidth, keyX - KEY.itemGap + pad)),
    height: evenCeil(graphBottom + keyHeight + pad),
    tiers: rows.length, bands, rail, links, nodes: placed, key,
    lineWidth: geometry.lineWidth, dash: geometry.dash,
  };
}

function Link({ link, layout, accent }) {
  const theme = useTheme(), branch = mixHex(theme.colors.muted, theme.colors.surface, LINK.tint);
  return <g className="concept-link">
    {link.pieces.map((piece, index) => (link.cross || !piece.outline
      ? <path key={index} d={piece.path} fill="none" stroke={link.cross ? accent : branch} strokeWidth={layout.lineWidth} strokeDasharray={link.cross ? DASHES.dashed : undefined} strokeLinecap="round" />
      : <polygon key={index} points={piece.outline.map((point) => point.join(",")).join(" ")} fill={branch} />))}
    <Connector x1={link.approach[0][0]} y1={link.approach[0][1]} x2={link.approach[1][0]} y2={link.approach[1][1]} lineWidth={link.cross ? layout.lineWidth : LINK.tip * 2} color={link.cross ? accent : branch} head={LINK.head} />
    <TextLines textLines={link.phrase.textLines} x={link.phrase.x} y={link.phrase.y} anchor="middle" textColor={theme.colors.body} />
  </g>;
}

export function TieredConceptMapBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const fills = layout.tiers > 1 ? rampColors(accent, layout.tiers, { faintest: LINK.faintest, theme }).reverse() : [accent];
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    {layout.bands.map((band, index) => <Surface key={index} x={band.x} y={band.y} width={band.width} height={band.height} radius={BAND.radius} fill={theme.colors.surface} border={false} lift={false} finish="flat" />)}
    <TextLines textLines={layout.rail.general.textLines} x={layout.rail.general.x} y={layout.rail.general.y} anchor="middle" textColor={theme.colors.muted} />
    {layout.rail.specific && <TextLines textLines={layout.rail.specific.textLines} x={layout.rail.specific.x} y={layout.rail.specific.y} anchor="middle" textColor={theme.colors.muted} />}
    {layout.rail.arrow && <Connector x1={layout.rail.arrow.x} y1={layout.rail.arrow.y1} x2={layout.rail.arrow.x} y2={layout.rail.arrow.y2} lineWidth={1.5} head={LINK.head} />}
    {layout.links.map((link, index) => <Link key={index} link={link} layout={layout} accent={accent} />)}
    {layout.nodes.map((node, index) => {
      const fill = fills[node.tier];
      return <g key={index}>
        <Surface x={node.x} y={node.y} width={node.width} height={node.height} radius={Math.min(NODE.radius, node.height / 2)} fill={fill} border={false} lift={false} />
        <TextLines textLines={node.label.textLines} x={node.label.x} y={node.label.y} anchor="middle" textColor={textOn(fill)} />
      </g>;
    })}
    {layout.key.map((entry, index) => {
      const middle = roundCoordinate(entry.y + entry.textLines.height / 2);
      return <g key={index}>
        <Connector x1={entry.x} y1={middle} x2={entry.x + KEY.sample} y2={middle} lineWidth={layout.lineWidth} dash={entry.cross ? DASHES.dashed : undefined} color={entry.cross ? accent : mixHex(theme.colors.muted, theme.colors.surface, LINK.tint)} head={LINK.head} />
        <TextLines textLines={entry.textLines} x={entry.x + KEY.sample + KEY.textGap} y={entry.y} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
