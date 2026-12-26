import React from "react";
import {
  englishLabels,
  amountFormatter,
  boxFaces,
  Connector,
  contactShadow,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  LegendItem,
  measureLegendItem,
  measurePill,
  mixHex,
  Pill,
  prismFaces,
  roundCoordinate,
  SolidShadow,
  spreadLabels,
  STATUS_TONES,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  TYPE_SCALE,
  useTheme,
  valuePosition,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Each risk is one tower standing corner-on along the floor's diagonal: three stacked tiers whose tops sit exactly at
// its appetite, tolerance and capacity on one shared scale, each tier inset from the one below so every limit is a
// visible ledge. Footprints are schematic; only heights carry values.
const TOWER = Object.freeze({ halfWidth: 26, plotHeight: 220, tierInset: 0.12, pastel: 0.3, contactSpread: 0.06 });
// The collar clamped round the tower at the current exposure: its top face is the exposure, it reaches margin footprint
// units past the base on every side, and it is thickness z units deep. Over capacity, a post of postWidth carries it.
const COLLAR = Object.freeze({ margin: 0.14, thickness: 8, postWidth: 0.16 });
// The label column right of each tower: the leader run from a level to its label, the gap after the label, the gap
// between stacked labels, and the pill size of the exposure.
const COLUMN = Object.freeze({ leader: 12, leaderInset: 2, trailing: 14, stackGap: 3, pillSize: "sm" });
// The floor's room around the towers and their label columns (footprint units), and the padding of its front band.
const FLOOR = Object.freeze({ margin: { back: 0.35, front: 0.6, side: 0.35 }, bandPadding: 8, bandGap: 5 });
// How wide a risk name runs before wrapping, how far one long word may widen it, and the key under the floor.
const LABEL = Object.freeze({ minWidth: 112, wordCap: 150 });
const KEY = Object.freeze({ gap: 14, itemGap: 18, maxWidth: 160 });

const LIMITS = Object.freeze(["appetite", "tolerance", "capacity"]);
const ZONE_TONES = Object.freeze({ appetite: STATUS_TONES.positive, tolerance: STATUS_TONES.warning, capacity: STATUS_TONES.negative });
const ZONE_NAMES = Object.freeze({ appetite: "Appetite", tolerance: "Tolerance", capacity: "Capacity" });

// Where an exposure stands against its own limits: the framework's zone it falls in, inclusive of each upper limit.
export function exposureStatus({ appetite, tolerance, capacity, exposure }, localize = englishLabels) {
  if (exposure <= appetite) return { label: localize("Within appetite"), tone: STATUS_TONES.positive };
  if (exposure <= tolerance) return { label: localize("Within tolerance"), tone: STATUS_TONES.warning };
  if (exposure <= capacity) return { label: localize("Beyond tolerance"), tone: STATUS_TONES.negative };
  return { label: localize("Over capacity"), tone: STATUS_TONES.negative };
}

// The solids of one tower bottom to top, split around the collar so painting in order hides what the collar encloses:
// tier parts below it, a post when the exposure is above capacity, the collar, then tier parts above it.
function towerPieces(levels, exposureZ) {
  const collarBase = Math.max(0, exposureZ - COLLAR.thickness);
  const tiers = LIMITS.map((limit, index) => ({ limit, inset: index * TOWER.tierInset, from: index ? levels[LIMITS[index - 1]] : 0, to: levels[limit] }));
  const below = tiers.filter((tier) => Math.min(tier.to, collarBase) > tier.from).map((tier) => ({ ...tier, to: Math.min(tier.to, collarBase) }));
  const above = tiers.filter((tier) => tier.to > Math.max(tier.from, exposureZ)).map((tier) => ({ ...tier, from: Math.max(tier.from, exposureZ) }));
  const post = collarBase > levels.capacity ? [{ kind: "post", from: levels.capacity, to: collarBase }] : [];
  return [...below.map((tier) => ({ kind: "tier", ...tier })), ...post, { kind: "collar", from: collarBase, to: exposureZ }, ...above.map((tier) => ({ kind: "tier", ...tier }))];
}

export function layoutRiskTowers({ exposureLabel, prefix, suffix, risks }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(risks.flatMap((risk) => [...LIMITS.map((limit) => risk[limit]), risk.exposure]), { prefix, suffix }, localize.language);
  const highest = Math.max(...risks.flatMap((risk) => [risk.capacity, risk.exposure]));
  const half = TOWER.halfWidth, reach = (1 + 2 * COLLAR.margin) * half;
  const limitLabels = risks.map((risk) => LIMITS.map((limit) => wrapLines(format(risk[limit]), { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.wordCap, measureText })));
  const statuses = risks.map((risk) => exposureStatus(risk, localize));
  const pills = risks.map((risk) => measurePill(format(risk.exposure), { size: COLUMN.pillSize, measureText }));
  const statusPills = statuses.map((status) => measurePill(status.label, { size: COLUMN.pillSize, measureText }));
  const statusWidth = Math.max(...statusPills.map((pill) => pill.width));
  const columnWidth = Math.max(...limitLabels.flat().map((label) => label.width), ...pills.map((pill) => pill.width));
  const columnPitch = 2 * reach + COLUMN.leader + columnWidth + COLUMN.trailing;
  const nameWidth = Math.max(LABEL.minWidth, columnPitch - FLOOR.bandPadding * 2, statusWidth);
  const names = risks.map((risk) => wrapLines(risk.label, { style: style.title, maxWidth: nameWidth, wordCap: Math.max(nameWidth, LABEL.wordCap), measureText }));
  const pitch = roundCoordinate(Math.max(columnPitch, statusWidth + FLOOR.bandGap, ...names.map((name) => name.width + FLOOR.bandPadding * 2)) / (2 * half));
  const nameHeight = Math.max(...names.map((name) => name.height));
  const bandHeight = evenCeil(FLOOR.bandPadding * 2 + nameHeight + FLOOR.bandGap + statusPills[0].height);

  const towers = risks.map((risk, index) => {
    const step = index * pitch;
    const levels = Object.fromEntries(LIMITS.map((limit) => [limit, roundCoordinate(valuePosition(risk[limit], 0, highest) * TOWER.plotHeight)]));
    const exposureZ = roundCoordinate(valuePosition(risk.exposure, 0, highest) * TOWER.plotHeight);
    const base = [[step, -step], [step + 1, -step], [step + 1, 1 - step], [step, 1 - step]];
    const collar = [[step - COLLAR.margin, -step - COLLAR.margin], [step + 1 + COLLAR.margin, -step - COLLAR.margin], [step + 1 + COLLAR.margin, 1 - step + COLLAR.margin], [step - COLLAR.margin, 1 - step + COLLAR.margin]];
    const columnEnd = 2 * step + (reach + COLUMN.leader + columnWidth + COLUMN.trailing) / half;
    return { step, levels, exposureZ, base, collar, columnEnd, pieces: towerPieces(levels, exposureZ) };
  });
  const standing = towers.flatMap((tower) => [...tower.collar, diagonalFloorPoint([tower.columnEnd, 1])]);
  // The pitch separates neighbors but never moves the first tower. Extend the floor at both ends
  // by the part of a centered status pill that reaches beyond the original label column.
  const bandReach = (reach + Math.max(0, statusWidth - LABEL.minWidth) / 2) / half;
  standing.push(diagonalFloorPoint([-bandReach, 1]), diagonalFloorPoint([2 * towers.at(-1).step + bandReach, 1]));
  const floorOutline = diagonalFloor(standing, [], FLOOR.margin);

  const unit = { unitX: half, unitY: half / Math.sqrt(3), unitZ: 1 };
  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -bandHeight, bandHeight);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const solid = (piece, tower) => {
      if (piece.kind === "collar") {
        const [u, v] = tower.collar[0], size = 1 + 2 * COLLAR.margin;
        return piece.to > piece.from ? boxFaces(project, [u, v, piece.from], [size, size, piece.to - piece.from]) : { top: tower.collar.map(([cu, cv]) => project([cu, cv, piece.to])), sides: [] };
      }
      const inset = piece.kind === "post" ? (1 - COLLAR.postWidth) / 2 : piece.inset, size = 1 - 2 * inset;
      return boxFaces(project, [tower.step + inset, -tower.step + inset, piece.from], [size, size, piece.to - piece.from]);
    };
    const placed = towers.map((tower, index) => {
      const [center] = project([tower.step + 0.5, 0.5 - tower.step, 0]);
      const anchors = [
        ...LIMITS.map((limit, order) => {
          const inset = order * TOWER.tierInset;
          return { kind: "limit", limit, point: project([tower.step + 1 - inset, -tower.step + inset, tower.levels[limit]]), block: limitLabels[index][order] };
        }),
        { kind: "exposure", point: project([tower.step + 1 + COLLAR.margin, -tower.step - COLLAR.margin, tower.exposureZ]), pill: pills[index] },
      ];
      const heights = anchors.map((anchor) => anchor.block?.height ?? anchor.pill.height);
      const tops = spreadLabels(anchors.map((anchor, order) => ({ center: anchor.point[1], height: heights[order] })), { top: -Infinity, gap: COLUMN.stackGap });
      const labelX = roundCoordinate(center + reach + COLUMN.leader);
      return {
        center,
        pieces: tower.pieces.map((piece) => ({ kind: piece.kind, limit: piece.limit, faces: solid(piece, tower) })),
        contact: contactShadow(project, tower.base, 0, TOWER.contactSpread),
        labels: anchors.map((anchor, order) => ({ ...anchor, x: labelX, y: tops[order], height: heights[order], width: anchor.block?.width ?? anchor.pill.width })),
        name: names[index],
        status: { ...statuses[index], pill: statusPills[index] },
      };
    });
    const nameY = roundCoordinate(frontY + FLOOR.bandPadding);
    return { floor, frontY, nameY, statusY: roundCoordinate(nameY + nameHeight + FLOOR.bandGap), towers: placed };
  };

  const keyHeading = wrapEyebrow(exposureLabel, { maxWidth: KEY.maxWidth, wordCap: KEY.maxWidth, measureText });
  const keyItems = [
    ...LIMITS.map((limit) => ({ limit, item: measureLegendItem({ label: localize(ZONE_NAMES[limit]) }, { maxWidth: KEY.maxWidth, measureText }) })),
    { limit: "exposure", item: measureLegendItem({ label: localize("Current exposure") }, { maxWidth: KEY.maxWidth, measureText }) },
  ];
  const keyWidth = keyHeading.width + keyItems.reduce((sum, { item }) => sum + KEY.itemGap + item.width, 0);
  const keyHeight = Math.max(keyHeading.height, ...keyItems.map(({ item }) => item.height));

  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const points = [
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.floor.top,
    ...draft.towers.flatMap((tower) => [
      ...tower.pieces.flatMap((piece) => [...piece.faces.top, ...(piece.faces.left ?? []), ...(piece.faces.right ?? [])]),
      ...tower.labels.flatMap((label) => [[label.x, label.y], [label.x + label.width, label.y + label.height]]),
    ]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  const width = evenCeil(Math.max(maxX - minX, keyWidth) + pad * 2);
  const keyY = roundCoordinate(maxY - minY + pad + KEY.gap);
  const layout = place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...unit }));
  let keyX = pad + keyHeading.width;
  const key = keyItems.map(({ limit, item }) => {
    const x = keyX + KEY.itemGap;
    keyX = x + item.width;
    return { limit, item, x: roundCoordinate(x), y: roundCoordinate(keyY + (keyHeight - item.height) / 2) };
  });
  return {
    width,
    height: evenCeil(keyY + keyHeight + pad),
    ...layout,
    key: { heading: keyHeading, x: pad, y: roundCoordinate(keyY + (keyHeight - keyHeading.height) / 2), items: key },
  };
}

export function RiskTowersBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const zoneColor = (limit) => mixHex(ZONE_TONES[limit], theme.colors.surface, TOWER.pastel);
  const pieceColor = (piece) => piece.kind === "collar" ? accent : piece.kind === "post" ? theme.colors.line : zoneColor(piece.limit);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const bandLabels = <g>{layout.towers.map((tower, index) => <g key={index}>
    <TextLines textLines={tower.name} x={tower.center} y={layout.nameY} anchor="middle" textColor={theme.colors.strong} />
    <Pill pill={tower.status.pill} x={roundCoordinate(tower.center - tower.status.pill.width / 2)} y={layout.statusY} color={tower.status.tone} variant="tint" />
  </g>)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: bandLabels }} />
    {layout.towers.map((tower, index) => <SolidShadow key={index} kind="contact" points={tower.contact} />)}
    {layout.towers.map((tower, index) => <g key={index}>
      {tower.pieces.map((piece, order) => <StyleSolid key={order} faces={piece.faces} color={pieceColor(piece)} treatment={paint} />)}
    </g>)}
    {layout.towers.map((tower, index) => <g key={index}>
      {tower.labels.map((label, order) => {
        const middle = roundCoordinate(label.y + label.height / 2);
        return <g key={order}>
          <Connector x1={label.point[0] + COLUMN.leaderInset} y1={label.point[1]} x2={label.x - COLUMN.leaderInset} y2={middle} color={label.kind === "exposure" ? accent : undefined} />
          {label.kind === "exposure"
            ? <Pill pill={label.pill} x={label.x} y={label.y} color={accent} variant="solid" />
            : <TextLines textLines={label.block} x={label.x} y={label.y} textColor={theme.colors.strong} />}
        </g>;
      })}
    </g>)}
    <TextLines textLines={layout.key.heading} x={layout.key.x} y={layout.key.y} textColor={theme.colors.muted} />
    {layout.key.items.map(({ limit, item, x, y }) => <LegendItem key={limit} legendItem={item} x={x} y={y} color={limit === "exposure" ? accent : zoneColor(limit)} />)}
  </g>;
}
