import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, DASHES, LegendItem, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, evenCeil, extrusionFaces, interiorLabelPoint,
  intersectParts, measureLegendItem, mixHex, prismFaceFills, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, unionParts, useTheme, visibleParts,
  wrapLines,
} from "svgdiagram-ai/kit";

// The view looks down on the floor from the front, squashing depth (v) by squash and sliding it shear px left per unit,
// so pieces show their front and right walls under a lit top.
const VIEW = Object.freeze({ squash: 0.74, shear: 0.2 });
// The cloud on the floor, v negative upward: a flat-bottomed base from u base[0] to base[1], base[2] tall, and round
// lobes [u, v, radius] that give its silhouette, each circle sampled samples times. The horizontal cut runs at v seam;
// cells reach this far past the cloud on every side.
const CLOUD = Object.freeze({
  base: [-170, 175, 120],
  lobes: [[-170, -62, 62], [175, -66, 66], [-95, -130, 78], [25, -175, 108], [130, -125, 80]],
  samples: 96, seam: -119, reach: 420,
});
// A jigsaw tab: a round head (radius head) whose centre stands rise from its cut, joined to the cut by fillets (radius
// fillet), with at least margin of straight cut left on each side of it inside the cloud.
const TAB = Object.freeze({ head: 15, rise: 18, fillet: 6, headSamples: 14, filletSamples: 5, margin: 6 });
// Pieces are thickness tall; a missing piece floats lift above the floor, slid outward until it stands clear of the
// cloud by clear, stepping step at a time. Colors lean pastel toward the surface, a missing piece missingPastel.
const PIECE = Object.freeze({ thickness: 20, lift: 46, clear: 22, step: 4, pastel: 0.06, missingPastel: 0.4, seam: 1.5 });
// Labels: a badge then text up to text px wide, textGap from the badge, gap px clear of the drawing, spread apart;
// a piece whose anchor sits within center of the cloud's middle labels above or below it. The key sits keyGap below.
const LABEL = Object.freeze({ badge: "md", text: 184, textGap: 10, titleGap: 2, gap: 34, spread: 14, center: 48, stackGap: 6, dot: 3, keyGap: 22, keyItemGap: 28, keyText: 220 });
// A wall edge belongs to the piece whose projected outline passes within this many px of its middle.
const OWNER_TOLERANCE = 0.08;

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

const circle = ([u, v, radius]) => Array.from({ length: CLOUD.samples }, (_, index) => {
  const angle = (index * 2 * Math.PI) / CLOUD.samples;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
});

function cloudRing() {
  const [left, right, height] = CLOUD.base;
  const parts = unionParts([[[left, -height], [right, -height], [right, 0], [left, 0]], ...CLOUD.lobes.map(circle)]);
  if (parts.length !== 1 || parts[0].length !== 1) throw new Error("The cloud outline must be one solid region");
  return parts[0][0];
}

// Where a vertical line at u crosses the ring: the topmost and bottommost v.
function verticalSpan(ring, u) {
  const hits = ring.flatMap(([u0, v0], index) => {
    const [u1, v1] = ring[(index + 1) % ring.length];
    if ((u - u0) * (u - u1) > 0 || u0 === u1) return [];
    return [v0 + ((u - u0) / (u1 - u0)) * (v1 - v0)];
  });
  return [Math.min(...hits), Math.max(...hits)];
}

function horizontalSpan(ring, v) {
  const hits = ring.flatMap(([u0, v0], index) => {
    const [u1, v1] = ring[(index + 1) % ring.length];
    if ((v - v0) * (v - v1) > 0 || v0 === v1) return [];
    return [u0 + ((v - v0) / (v1 - v0)) * (u1 - u0)];
  });
  return [Math.min(...hits), Math.max(...hits)];
}

// A tab's outline in [along, across] cut coordinates, centred at along 0 and bulging toward +across.
function tabProfile() {
  const { head, rise, fillet } = TAB;
  const reach = Math.sqrt((head + fillet) ** 2 - (rise - fillet) ** 2), tilt = Math.atan2(rise - fillet, reach);
  const arc = (centerX, centerY, radius, from, to, count) => Array.from({ length: count + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / count;
    return [centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle)];
  });
  return {
    span: reach + fillet,
    points: [
      ...arc(-reach, fillet, fillet, -Math.PI / 2, tilt, TAB.filletSamples),
      ...arc(0, rise, head, Math.PI + tilt, -tilt, TAB.headSamples).slice(1, -1),
      ...arc(reach, fillet, fillet, Math.PI - tilt, 1.5 * Math.PI, TAB.filletSamples),
    ],
  };
}

// The tab's points laid along a straight cut from a toward b, centred at distance middle from a, bulging to side.
function tabAlong(a, b, middle, side, profile) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length], across = [-along[1] * side, along[0] * side];
  return profile.points.map(([s, t]) => [a[0] + along[0] * (middle + s) + across[0] * t, a[1] + along[1] * (middle + s) + across[1] * t]);
}

function requireTabRoom(length, profile) {
  if (length < 2 * (profile.span + TAB.margin)) throw new Error("A jigsaw cut is too short inside the cloud to hold its tab");
}

// The cloud cut into two rows of pieces: the upper row holds the extra piece of an odd count. Each cut carries one tab,
// alternating sides, so neighbours lock by tab and socket. Pieces are listed upper row first, left to right.
function cutCloud(cloud, count) {
  const profile = tabProfile(), { seam, reach } = CLOUD;
  const rows = [Math.ceil(count / 2), Math.floor(count / 2)];
  const upperSpan = extentOf(cloud.filter(([, v]) => v <= seam)), wholeSpan = extentOf(cloud);
  const cutsOf = (columns, { minX, maxX }) => Array.from({ length: columns - 1 }, (_, index) => minX + ((maxX - minX) * (index + 1)) / columns);
  // Equal rows share their cuts, a four-way crossing; an odd count staggers the lower cuts between the upper ones.
  const upperCuts = cutsOf(rows[0], rows[0] === rows[1] ? wholeSpan : upperSpan);
  const cuts = [upperCuts, rows[0] === rows[1] ? upperCuts : upperCuts.slice(1).map((u, index) => (u + upperCuts[index]) / 2)];

  const across = horizontalSpan(cloud, seam);
  const breaks = [...new Set([...cuts[0], ...cuts[1]])].sort((a, b) => a - b);
  const stops = [across[0], ...breaks, across[1]];
  const seamLine = [[-reach, seam]];
  stops.slice(0, -1).forEach((from, index) => {
    const to = stops[index + 1];
    requireTabRoom(to - from, profile);
    if (index > 0) seamLine.push([from, seam]);
    seamLine.push(...tabAlong([from, seam], [to, seam], (to - from) / 2, index % 2 ? 1 : -1, profile));
  });
  seamLine.push([reach, seam]);
  const seamBetween = (from, to) => {
    const start = from === -reach ? 0 : seamLine.findIndex(([u, v]) => u === from && v === seam);
    const end = to === reach ? seamLine.length - 1 : seamLine.findIndex(([u, v]) => u === to && v === seam);
    return seamLine.slice(start, end + 1);
  };

  // A vertical cut through one row, from the far edge to the seam, its tab centred inside the cloud.
  const verticalCut = (u, upper, side) => {
    const [top, bottom] = verticalSpan(cloud, u);
    const [near, far] = upper ? [seam, top] : [seam, bottom];
    requireTabRoom(Math.abs(near - far), profile);
    const outer = [u, upper ? -reach : reach], inner = [u, seam];
    return [outer, ...tabAlong(outer, inner, Math.abs(outer[1] - (near + far) / 2), side, profile), inner];
  };
  const cells = [true, false].flatMap((upper, row) => {
    const edges = [-reach, ...cuts[row], reach];
    const lines = cuts[row].map((u, index) => verticalCut(u, upper, (index + row) % 2 ? 1 : -1));
    const lineAt = (index) => (index === 0 ? [[-reach, upper ? -reach : reach], [-reach, seam]] : index === edges.length - 1 ? [[reach, upper ? -reach : reach], [reach, seam]] : lines[index - 1]);
    return edges.slice(0, -1).map((left, index) => {
      const right = edges[index + 1], leftCut = lineAt(index), rightCut = lineAt(index + 1);
      return [...leftCut, ...seamBetween(left, right).slice(1, -1), ...[...rightCut].reverse()];
    });
  });
  return cells.map((cell, index) => {
    const parts = intersectParts(cloud, cell);
    if (parts.length !== 1 || parts[0].length !== 1) throw new Error(`Jigsaw piece ${index + 1} must be one solid region`);
    return { ring: parts[0][0], upper: index < rows[0] };
  });
}

const translate = (ring, [du, dv]) => ring.map(([u, v]) => [u + du, v + dv]);

// A missing piece slid outward from the cloud's middle along its own direction until it stands clear of the cloud.
function liftOut(cloud, ring, center) {
  const anchor = interiorLabelPoint([[ring]]);
  const length = Math.hypot(anchor.x - center[0], anchor.y - center[1]);
  const direction = [(anchor.x - center[0]) / length, (anchor.y - center[1]) / length];
  let distance = 0;
  while (intersectParts(cloud, translate(ring, direction.map((value) => value * distance))).length) distance += PIECE.step;
  return translate(ring, direction.map((value) => value * (distance + PIECE.clear)));
}

const segmentDistance = ([x, y], [x0, y0], [x1, y1]) => {
  const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - (x0 + t * dx), y - (y0 + t * dy));
};


// The drawing under one projection. The pieces in place stand as one solid whose exposed walls (the cloud's outline
// and every empty socket) come from extrusionFaces back to front, each wall split where it passes from one piece to
// the next so it takes its owner's color; every top paints after every wall, which it always stands in front of.
function sceneAt(project, { pieces, remaining, lifted }) {
  const floor = (ring, z) => ring.map(([u, v]) => project([u, v, z]));
  const owners = pieces.flatMap((piece, index) => (piece.placed ? [{ index, outline: floor(piece.ring, 0) }] : []));
  const ownerOf = (a, b) => {
    const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const owner = owners.find(({ outline }) => outline.some((point, at) => segmentDistance(middle, point, outline[(at + 1) % outline.length]) < OWNER_TOLERANCE));
    if (!owner) throw new Error("A jigsaw wall lies on no piece in place");
    return owner.index;
  };
  const splitWall = (side) => {
    if (side.points.length % 2) throw new Error("A jigsaw wall must pair every floor point with its top point");
    const half = side.points.length / 2, bottom = side.points.slice(0, half), top = side.points.slice(half).reverse();
    const walls = [];
    bottom.slice(0, -1).forEach((point, index) => {
      const owner = ownerOf(point, bottom[index + 1]), last = walls.at(-1);
      if (last && last.owner === owner && last.to === index) last.to = index + 1;
      else walls.push({ owner, facing: side.facing, from: index, to: index + 1 });
    });
    return walls.map(({ owner, facing, from, to }) => ({ owner, facing, points: [...bottom.slice(from, to + 1), ...top.slice(from, to + 1).reverse()] }));
  };
  const back = (rings) => Math.max(...floor(rings[0], 0).map(([, y]) => y));
  const walls = [...remaining].sort((a, b) => back(a) - back(b))
    .flatMap((rings) => extrusionFaces(project, rings, 0, PIECE.thickness).sides.flatMap(splitWall));
  const tops = owners.map(({ index }) => ({ index, points: floor(pieces[index].ring, PIECE.thickness), sides: walls.filter((wall) => wall.owner === index) }));
  const sockets = pieces.flatMap((piece, index) => (piece.placed ? [] : [{ index, points: floor(piece.ring, 0) }]));
  const floating = lifted.map(({ index, ring }) => ({ index, shadow: floor(ring, 0), faces: extrusionFaces(project, [ring], PIECE.lift, PIECE.thickness) }))
    .sort((a, b) => Math.max(...a.shadow.map(([, y]) => y)) - Math.max(...b.shadow.map(([, y]) => y)));
  const grown = unionParts(remaining.flatMap((rings) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv]) => translate(rings[0], [su * 4, sv * 4]))));
  const contact = grown.map((rings) => floor(rings[0], 0));
  const covers = floating.flatMap(({ faces }) => [faces.top, ...faces.sides.map((side) => side.points)]);
  const anchors = pieces.map((piece, index) => {
    const own = floating.find((solid) => solid.index === index);
    if (own) return interiorLabelPoint([[own.faces.top]]);
    const top = tops.find((entry) => entry.index === index).points;
    const parts = covers.length ? visibleParts(top, covers) : [[top]];
    return interiorLabelPoint(parts);
  });
  const extent = extentOf([
    ...contact.flat(), ...sockets.flatMap((socket) => socket.points), ...walls.flatMap((wall) => wall.points), ...tops.flatMap((top) => top.points),
    ...floating.flatMap(({ shadow, faces }) => [...shadow, ...faces.top, ...faces.sides.flatMap((side) => side.points)]),
  ]);
  return { walls, tops, sockets, floating, contact, anchors, extent };
}

const viewAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];

export function layoutCloudJigsaw({ components, placedLabel, missingLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const cloud = cloudRing();
  const cut = cutCloud(cloud, components.length);
  const pieces = cut.map((piece, index) => ({ ...piece, placed: components[index].placed }));
  const bounds = extentOf(cloud), center = [(bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2];
  const missing = pieces.flatMap((piece) => (piece.placed ? [] : [piece.ring]));
  const remaining = missing.length ? visibleParts(cloud, missing) : [[cloud]];
  const lifted = pieces.flatMap((piece, index) => (piece.placed ? [] : [{ index, ring: liftOut(cloud, piece.ring, center) }]));
  lifted.forEach((one, at) => lifted.slice(at + 1).forEach((other) => {
    if (intersectParts(one.ring, other.ring).length) throw new Error("Lifted jigsaw pieces must stand clear of each other");
  }));
  const geometry = { pieces, remaining, lifted };

  const texts = components.map((component) => {
    const title = wrapLines(component.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(component.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LABEL.titleGap + description.height };
  });
  const sideOf = (index) => {
    const anchor = interiorLabelPoint([[pieces[index].ring]]);
    if (Math.abs(anchor.x - center[0]) < LABEL.center) return pieces[index].upper ? "top" : "bottom";
    return anchor.x < center[0] ? "left" : "right";
  };
  const sides = components.map((_, index) => sideOf(index));
  const block = (index) => (sides[index] === "top" || sides[index] === "bottom"
    ? { width: Math.max(badgeSize, texts[index].width), height: badgeSize + LABEL.stackGap + texts[index].height }
    : { width: badgeSize + LABEL.textGap + texts[index].width, height: Math.max(badgeSize, texts[index].height) });
  const columnWidth = (side) => Math.max(0, ...sides.flatMap((entry, index) => (entry === side ? [block(index).width + LABEL.gap] : [])));
  const stackHeight = (side) => Math.max(0, ...sides.flatMap((entry, index) => (entry === side ? [block(index).height + LABEL.gap] : [])));

  const draft = sceneAt(viewAt(0, 0), geometry).extent;
  const scene = sceneAt(viewAt(padding + columnWidth("left") - draft.minX, padding + stackHeight("top") - draft.minY), geometry);
  const { extent, anchors } = scene;

  const labels = [];
  ["left", "right"].forEach((side) => {
    const members = sides.flatMap((entry, index) => (entry === side ? [index] : []));
    const tops = spreadLabels(members.map((index) => ({ center: anchors[index].y, height: block(index).height })), { top: padding, gap: LABEL.spread });
    members.forEach((index, order) => {
      const height = block(index).height, middle = tops[order] + height / 2, text = texts[index];
      const badgeX = side === "left" ? extent.minX - LABEL.gap - badgeSize : extent.maxX + LABEL.gap;
      labels.push({
        index, text, anchor: side === "left" ? "end" : "start",
        badge: [roundCoordinate(badgeX), roundCoordinate(middle - badgeSize / 2)],
        textX: roundCoordinate(side === "left" ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap),
        titleY: roundCoordinate(middle - text.height / 2),
        leader: [[anchors[index].x, anchors[index].y], [roundCoordinate(side === "left" ? badgeX + badgeSize : badgeX), roundCoordinate(middle)]],
        bottom: tops[order] + height,
      });
    });
  });
  ["top", "bottom"].forEach((side) => sides.forEach((entry, index) => {
    if (entry !== side) return;
    const text = texts[index], { height } = block(index), x = anchors[index].x;
    const top = side === "top" ? extent.minY - LABEL.gap - height : extent.maxY + LABEL.gap;
    const badgeY = side === "top" ? top + text.height + LABEL.stackGap : top;
    labels.push({
      index, text, anchor: "middle",
      badge: [roundCoordinate(x - badgeSize / 2), roundCoordinate(badgeY)],
      textX: roundCoordinate(x), titleY: roundCoordinate(side === "top" ? top : top + badgeSize + LABEL.stackGap),
      leader: [[x, anchors[index].y], [x, roundCoordinate(side === "top" ? badgeY + badgeSize : badgeY)]],
      bottom: top + height, left: x - block(index).width / 2, right: x + block(index).width / 2,
    });
  }));

  const placedCount = components.filter((component) => component.placed).length;
  const keyItems = [
    measureLegendItem({ label: localize("{0} · {1} of {2}", [placedLabel, placedCount, components.length]) }, { size: "sm", shape: "square", maxWidth: LABEL.keyText, wordCap: Infinity, measureText }),
    measureLegendItem({ label: `${missingLabel} · ${components.length - placedCount}` }, { size: "sm", shape: "line", maxWidth: LABEL.keyText, wordCap: Infinity, measureText }),
  ];
  const keyWidth = keyItems[0].width + LABEL.keyItemGap + keyItems[1].width;
  const keyY = roundCoordinate(Math.max(extent.maxY, ...labels.map((label) => label.bottom)) + LABEL.keyGap);
  const right = Math.max(extent.maxX + columnWidth("right"), ...labels.map((label) => label.right ?? 0));
  const width = evenCeil(Math.max(right + padding, keyWidth + padding * 2));
  const keyX = roundCoordinate((width - keyWidth) / 2);
  return {
    scene, labels,
    key: { items: keyItems, x: [keyX, roundCoordinate(keyX + keyItems[0].width + LABEL.keyItemGap)], y: keyY },
    width, height: evenCeil(keyY + Math.max(...keyItems.map((item) => item.height)) + padding),
    placed: components.map((component) => component.placed), icons: components.map((component) => component.icon),
  };
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

// A top repaints its own walls clipped to itself, so StyleSolid's lit rim forms along its edge without covering
// any wall a neighbour's top has already left in view.
function PieceTop({ top, color, treatment }) {
  const clipId = scopedId("cloud-jigsaw-top", [pointsText(top.points)]);
  return <g>
    <defs><clipPath id={clipId}><polygon points={pointsText(top.points)} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <StyleSolid faces={{ top: top.points, sides: top.sides }} color={color} treatment={treatment} />
    </g>
  </g>;
}

export function CloudJigsawBody({ layout, options }) {
  const theme = useTheme();
  const { scene } = layout;
  const tones = seriesColors(layout.placed.length, { palette: options.palette || theme.colors.palette, theme });
  const colors = tones.map((tone, index) => mixHex(tone, theme.colors.surface, layout.placed[index] ? PIECE.pastel : PIECE.missingPastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {scene.contact.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    {scene.sockets.map((socket) => <polygon key={socket.index} points={pointsText(socket.points)} fill={theme.colors.soft} stroke={theme.colors.muted} strokeWidth={1.5} strokeDasharray={DASHES.dashed} strokeLinejoin="round" />)}
    {scene.floating.map((solid) => <SolidShadow key={solid.index} points={solid.shadow} kind="cast" />)}
    {scene.walls.map((wall, index) => {
      const fills = prismFaceFills(colors[wall.owner], theme);
      return <StyleShape key={index} points={wall.points} color={wall.facing === "right" ? fills.right : fills.left} treatment={paint} radius={0} light="upright" />;
    })}
    {scene.tops.map((top) => <PieceTop key={top.index} top={top} color={colors[top.index]} treatment={paint} />)}
    {scene.tops.map((top) => <polygon key={top.index} points={pointsText(top.points)} fill="none" stroke={theme.colors.surface} strokeWidth={PIECE.seam} strokeLinejoin="round" />)}
    {scene.floating.map((solid) => <StyleSolid key={solid.index} faces={solid.faces} color={colors[solid.index]} treatment={paint} />)}
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader[0][0]} y1={label.leader[0][1]} x2={label.leader[1][0]} y2={label.leader[1][1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.leader[0][0]} cy={label.leader[0][1]} r={LABEL.dot} fill={theme.colors.surface} stroke={theme.colors.muted} strokeWidth={1.5} />)}
    {layout.labels.map((label) => {
      const tone = tones[label.index];
      return <g key={label.index}>
        <Badge icon={layout.icons[label.index]} size={LABEL.badge} x={label.badge[0]} y={label.badge[1]} color={tone} />
        <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tone, theme)} />
        <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} anchor={label.anchor} textColor={theme.colors.muted} />
      </g>;
    })}
    <LegendItem legendItem={layout.key.items[0]} x={layout.key.x[0]} y={layout.key.y} color={theme.colors.muted} />
    <LegendItem legendItem={layout.key.items[1]} x={layout.key.x[1]} y={layout.key.y} color={theme.colors.muted} swatchBorder={false} dash={DASHES.dashed} />
  </g>;
}
