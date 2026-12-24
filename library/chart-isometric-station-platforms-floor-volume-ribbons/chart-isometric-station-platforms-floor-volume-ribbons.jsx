import React from "react";
import {
  englishLabels,
  PlotAnnotation,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  boxFaces,
  castShadow,
  contactShadow,
  evenCeil,
  flatFaceTransform,
  intersectParts,
  isometricPaintOrder,
  isometricProjection,
  measureLines,
  mixHex,
  orderColumns,
  plotAnnotationCorners,
  roundCoordinate,
  shadowFootprint,
  styleGeometry,
  styleText,
  sumAmounts,
  uprightFaceTransform,
  useTheme,
  valuePosition,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The floor plane: v runs left and down from one stage's row to the next, toward the viewer; u runs right and down along
// the stations of one row. A station is a slim bar whose front (+v) face carries its name and total and is at least as
// long as its band of volume; ribbons leave that lit front at floor level and run in view down to the next row, where
// they pass behind the receiving station's back.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const STATION = Object.freeze({
  // Room around the name and total sharing one line on the front face, and between the two.
  padX: 12,
  padY: 6,
  textGap: 10,
  // Widest a station name wraps to, and how far one long word may widen it.
  nameWidth: 140,
  wordCap: 200,
  // The bar's depth along v: a slim top, so the front face and the ribbons carry the reading.
  depth: 26,
  // Floor kept beyond a station's band at each end of its front.
  bandPad: 8,
  // Floor between neighboring stations of a row, beyond what a station hides behind it.
  gap: 14,
  // How far a station moves from the accent toward the theme's surface.
  tint: 0.45,
});
const FLOW = Object.freeze({
  // Floor units the whole volume of one stage spans across its stations' bands.
  band: 120,
  // Floor run between neighboring stage rows, where ribbons bend.
  gap: 96,
  // Points sampled along each ribbon edge.
  samples: 28,
  // How far a ribbon moves from the accent toward the theme's surface: paler than the stations it joins.
  tint: 0.7,
});
// The plinth's margin around everything standing on it, and the room around the stage names on its end.
const FLOOR = Object.freeze({ margin: 18, padY: 7 });
// Where along a ribbon its volume label may sit, best first, and the clearance it keeps from stations and other labels.
const LABEL = Object.freeze({ stations: [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82], clearance: 4 });
const CAPTION = Object.freeze({ gap: 12, maxWidth: 640 });
const CONTACT_SPREAD = 2;

// The point at t on the ribbon edge that leaves u = a on row line vA and reaches u = b on row line vB, square to both rows.
function edgePoint(a, vA, b, vB, t) {
  const s = 1 - t, bend = (vB - vA) / 2;
  return [(s ** 3 + 3 * s ** 2 * t) * a + (3 * s * t ** 2 + t ** 3) * b, s ** 3 * vA + 3 * s ** 2 * t * (vA + bend) + 3 * s * t ** 2 * (vB - bend) + t ** 3 * vB];
}

const overlaps = ([[ax1, ay1], [ax2, ay2]], [[bx1, by1], [bx2, by2]], gap) => ax1 < bx2 + gap && bx1 < ax2 + gap && ay1 < by2 + gap && by1 < ay2 + gap;
const grown = ([[x1, y1], [x2, y2]], gap) => [[x1 - gap, y1 - gap], [x2 + gap, y1 - gap], [x2 + gap, y2 + gap], [x1 - gap, y2 + gap]];
const bounds = (points) => [[Math.min(...points.map(([x]) => x)), Math.min(...points.map(([, y]) => y))], [Math.max(...points.map(([x]) => x)), Math.max(...points.map(([, y]) => y))]];

export function layoutStationFlows({ stages, nodes, edges, valueLabel, unit }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), text = styleText(options);
  const stageIndex = new Map(stages.map((stage, index) => [stage.name, index]));
  const stageOf = new Map(nodes.map((node) => [node.id, stageIndex.get(node.stage)]));
  const totals = new Map(nodes.map((node) => [node.id, sumAmounts(edges.filter((edge) => (stageOf.get(node.id) === 0 ? edge.from : edge.to) === node.id).map((edge) => edge.value))]));
  const format = amountFormatter([...edges.map((edge) => edge.value), ...totals.values()], unit ? { suffix: unit } : {}, localize.language);
  const order = orderColumns(stages.map((stage) => nodes.filter((node) => node.stage === stage.name).map((node) => node.id)), edges.map(({ from, to }) => [from, to])).columns;

  const names = new Map(nodes.map((node) => [node.id, wrapLines(node.label, { style: text.title, maxWidth: STATION.nameWidth, wordCap: STATION.wordCap, measureText })]));
  const amounts = new Map(nodes.map((node) => [node.id, measureLines([format(totals.get(node.id))], { style: text.description, measureText })]));
  const rise = evenCeil(Math.max(...nodes.map((node) => Math.max(names.get(node.id).height, amounts.get(node.id).height))) + STATION.padY * 2);
  const cohort = sumAmounts(order[0].map((id) => totals.get(id)));
  const widthOf = volume => valuePosition(volume, 0, cohort) * FLOW.band;
  const bandOf = (id) => widthOf(totals.get(id));
  const lengthOf = (id) => evenCeil(Math.max(names.get(id).width + STATION.textGap + amounts.get(id).width + STATION.padX * 2, bandOf(id) + STATION.bandPad * 2));
  // A station hides the floor behind it up to rise * sqrt(3) / 2 beyond its back corner, so neighbors stand clear of the
  // ribbons arriving behind each other.
  const stationGap = evenCeil((rise * Math.sqrt(3)) / 2) + STATION.gap;
  const rowLengths = order.map((ids) => sumAmounts(ids.map(lengthOf)) + stationGap * (ids.length - 1));
  const widest = Math.max(...rowLengths);
  const flowLabels = edges.map(edge => measureLines([format(edge.value)], { style: TYPE_SCALE.smallStrong, measureText }));
  const labelReach = Math.max(...flowLabels.map(label => (label.width + label.height) / 2 + LABEL.clearance * 2));
  const flowGap = evenCeil(Math.max(FLOW.gap, rise * Math.sqrt(3) + labelReach * Math.sqrt(3) * 2));
  const pitch = STATION.depth + flowGap;

  const stations = new Map();
  order.forEach((ids, row) => {
    let u = (widest - rowLengths[row]) / 2;
    ids.forEach((id) => {
      stations.set(id, { id, at: [roundCoordinate(u), row * pitch], length: lengthOf(id) });
      u += lengthOf(id) + stationGap;
    });
  });
  const middle = (id) => stations.get(id).at[0] + stations.get(id).length / 2;
  const bandStart = (id) => middle(id) - bandOf(id) / 2;
  const leaving = new Map(), arriving = new Map();
  for (const node of nodes) {
    edges.filter((edge) => edge.from === node.id).sort((a, b) => middle(a.to) - middle(b.to)).reduce((u, edge) => (leaving.set(edge, u), u + widthOf(edge.value)), bandStart(node.id));
    edges.filter((edge) => edge.to === node.id).sort((a, b) => middle(a.from) - middle(b.from)).reduce((u, edge) => (arriving.set(edge, u), u + widthOf(edge.value)), bandStart(node.id));
  }
  const ribbons = edges.map((edge, index) => {
    const vA = stations.get(edge.from).at[1] + STATION.depth, vB = stations.get(edge.to).at[1];
    const a = leaving.get(edge), b = arriving.get(edge), width = widthOf(edge.value);
    if (width < 0.02 || roundCoordinate(a) === roundCoordinate(a + width) || roundCoordinate(b) === roundCoordinate(b + width)) {
      throw new TextFitError(`The positive volume of flow ${edge.from} → ${edge.to} is below the drawable floor resolution`);
    }
    const side = (offset) => Array.from({ length: FLOW.samples + 1 }, (_, step) => edgePoint(a + offset, vA, b + offset, vB, step / FLOW.samples));
    return {
      outline: [...side(0), ...side(width).reverse()].map(([u, v]) => [roundCoordinate(u), roundCoordinate(v)]),
      centerAt: (t) => edgePoint(a + width / 2, vA, b + width / 2, vB, t),
      label: flowLabels[index],
    };
  });

  const stageLabels = stages.map((stage) => wrapEyebrow(stage.name, { maxWidth: pitch - FLOOR.padY * 2, wordCap: pitch * 1.5, measureText }));
  const thickness = evenCeil(Math.max(...stageLabels.map((label) => label.height)) + FLOOR.padY * 2);
  const footprints = nodes.map((node) => {
    const { at: [u, v], length } = stations.get(node.id);
    return [[u, v], [u + length, v], [u + length, v + STATION.depth], [u, v + STATION.depth]];
  });
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  const shadowBack = Math.min(0, ...footprints.flatMap((footprint) => shadowFootprint(draft, footprint, rise).map(([, v]) => v)));
  const plinth = {
    at: [-FLOOR.margin, shadowBack - FLOOR.margin, 0],
    size: [widest + FLOOR.margin * 2, (stages.length - 1) * pitch + STATION.depth - shadowBack + FLOOR.margin * 2, thickness],
  };
  const caption = wrapLines(localize("Ribbon width: {0}, on one shared scale · each station total adds up its ribbons", [valueLabel]), { style: TYPE_SCALE.small, maxWidth: CAPTION.maxWidth, measureText });

  const place = (project) => {
    const [pu, pv] = plinth.at, [du, dv] = plinth.size;
    const boxes = isometricPaintOrder(nodes.map((node) => ({ id: node.id, at: [...stations.get(node.id).at, thickness], size: [stations.get(node.id).length, STATION.depth, rise] })));
    const platforms = boxes.map((box) => {
      const [u, v, z] = box.at, name = names.get(box.id), amount = amounts.get(box.id);
      return {
        faces: boxFaces(project, box.at, box.size),
        front: uprightFaceTransform(project, [u, v + STATION.depth, z + rise], [1, 0]),
        name: { textLines: name, x: STATION.padX, y: roundCoordinate((rise - name.height) / 2) },
        amount: { textLines: amount, x: box.size[0] - STATION.padX, y: roundCoordinate((rise - amount.height) / 2) },
      };
    });
    const faces = platforms.flatMap((platform) => Object.values(platform.faces));
    const placed = [];
    const labels = ribbons.map((ribbon, index) => {
      const { width, height } = ribbon.label;
      for (const t of LABEL.stations) {
        const [u, v] = ribbon.centerAt(t), [x, y] = project([u, v, thickness]);
        const box = { x: roundCoordinate(x - width / 2), y: roundCoordinate(y - height / 2), width, height };
        const corners = plotAnnotationCorners(box), area = grown(corners, LABEL.clearance);
        if (faces.every((face) => !intersectParts(area, face).length) && placed.every((other) => !overlaps(corners, other, LABEL.clearance))) {
          placed.push(corners);
          return { ...box, textLines: ribbon.label };
        }
      }
      throw new TextFitError(`The volume label of flow ${edges[index].from} → ${edges[index].to} finds no clear place beside its ribbon; shorten station names or use fewer flows`);
    });
    const plinthFaces = boxFaces(project, plinth.at, plinth.size);
    return {
      plinth: plinthFaces,
      stageEnd: uprightFaceTransform(project, [pu + du, pv + dv, thickness], [0, -1]),
      stages: stageLabels.map((label, row) => ({ textLines: label, x: roundCoordinate(pv + dv - (row * pitch + STATION.depth / 2)), y: FLOOR.padY })),
      floor: flatFaceTransform(project, [0, 0, thickness]),
      ribbons: ribbons.map((ribbon) => ribbon.outline),
      shadows: footprints.flatMap((footprint) => [
        { kind: "cast", points: castShadow(project, footprint, thickness, rise) },
        { kind: "contact", points: contactShadow(project, footprint, thickness, CONTACT_SPREAD) },
      ]),
      platforms,
      labels,
      bottom: Math.max(...Object.values(plinthFaces).flat().map(([, y]) => y)),
    };
  };

  const first = place(draft);
  const [[minX, minY], [maxX]] = bounds([
    ...Object.values(first.plinth).flat(),
    ...first.platforms.flatMap((platform) => Object.values(platform.faces).flat()),
    ...first.labels.flatMap((label) => plotAnnotationCorners(label)),
  ]);
  const pad = geometry.padding;
  const placed = place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT }));
  const captionY = roundCoordinate(placed.bottom + CAPTION.gap);
  return {
    width: evenCeil(Math.max(maxX - minX, caption.width) + pad * 2),
    height: evenCeil(captionY + caption.height + pad),
    ...placed,
    caption: { textLines: caption, x: pad, y: captionY },
  };
}

function PlatformFront({ platform }) {
  const { colors } = useTheme();
  return (
    <g transform={platform.front}>
      <TextLines textLines={platform.name.textLines} x={platform.name.x} y={platform.name.y} textColor={colors.strong} />
      <TextLines textLines={platform.amount.textLines} x={platform.amount.x} y={platform.amount.y} anchor="end" textColor={colors.muted} />
    </g>
  );
}

export function StationFlowsBody({ layout, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
      <StyleSolid
        faces={layout.plinth}
        color={theme.colors.edge}
        treatment={paint}
        labels={{ right: <g transform={layout.stageEnd}>{layout.stages.map((stage, index) => <TextLines key={index} textLines={stage.textLines} x={stage.x} y={stage.y} anchor="middle" />)}</g> }}
      />
      <g transform={layout.floor}>
        {layout.ribbons.map((outline, index) => <polygon key={index} points={outline.join(" ")} fill={mixHex(accent, theme.colors.surface, FLOW.tint)} />)}
      </g>
      {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
      {layout.platforms.map((platform, index) => (
        <StyleSolid key={index} faces={platform.faces} color={mixHex(accent, theme.colors.surface, STATION.tint)} treatment={paint} labels={{ left: <PlatformFront platform={platform} /> }} />
      ))}
      {layout.labels.map((label, index) => (
        <PlotAnnotation key={index} x={label.x} y={label.y} width={label.width} height={label.height}>
          <TextLines textLines={label.textLines} x={label.x} y={label.y} textColor={theme.colors.strong} />
        </PlotAnnotation>
      ))}
      <TextLines textLines={layout.caption.textLines} x={layout.caption.x} y={layout.caption.y} textColor={theme.colors.muted} />
    </g>
  );
}
