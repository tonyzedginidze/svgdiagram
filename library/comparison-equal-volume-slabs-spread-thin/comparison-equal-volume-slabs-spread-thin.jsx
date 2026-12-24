import React from "react";
import {
  englishLabels,
  Connector, PlotAnnotation, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, castShadow, contactShadow, equalAmountSums, evenCeil,
  isometricPaintOrder, measureLines, mixHex, plotAnnotationCorners, roundCoordinate, roundedPolygonPath, shadowFootprint, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The floor is seen from its front, above: depth (v, toward the viewer) squashes by squash and each unit of depth toward
// the back moves shear px right, so the plinth's front edge runs straight across the page and its right end shows.
const VIEW = Object.freeze({ squash: 0.5, shear: 0.3 });
// Every allocation stands on one square tile size floor units wide, tiles gap units apart; printed cells round by radius px.
const TILE = Object.freeze({ size: 46, gap: 14, radius: 3 });
// The thickest amount (or the minimum, when larger) stands height px; slabs pale pastel toward the surface and their
// contact shadows spread contact floor units.
const SLAB = Object.freeze({ height: 128, pastel: 0.06, contact: 1.5 });
// Each option's grid keeps pad floor units of plinth around it, plus the room its longest cast shadow needs at the back.
const ZONE = Object.freeze({ pad: 18 });
// The plinth's front edge holds each option's name and derived figures, padX px from the zone's sides and padY px from
// top and bottom, gap px between lines, wrapping at text px; its own contact shadow spreads contact units; the
// floor sits plinth of the surface's tone into the edge role.
const APRON = Object.freeze({ padX: 14, padY: 9, gap: 2, text: 200, contact: 3, plinth: 0.55 });
// The minimum: a dashed waterline on slabs that reach it, a dashed ghost of the missing thickness on slabs below it.
const MARK = Object.freeze({ dash: "4 3", line: 1.25, ghostFill: 0.08, waterOpacity: 0.55 });
// The key row stands rowGap px above the floor: each entry a small solid tile floor units wide and height px thick,
// its text textGap px after it, entries itemGap px apart.
const KEY = Object.freeze({ rowGap: 18, tile: 16, height: 9, ghostBase: 3, textGap: 8, itemGap: 22 });

const viewAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];
const PITCH = TILE.size + TILE.gap;
const square = (u, v, size) => [[u, v], [u + size, v], [u + size, v + size], [u, v + size]];
const extent = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// The seven visible edges of a box outline from z to z + dz: its top's four sides and the three upright edges in view.
function boxEdges(project, [u, v, z], [du, dv, dz]) {
  const u1 = u + du, v1 = v + dv, z1 = z + dz;
  const top = [[u, v, z1], [u1, v, z1], [u1, v1, z1], [u, v1, z1]].map(project);
  return [
    ...top.map((point, index) => [point, top[(index + 1) % top.length]]),
    [project([u, v1, z]), top[3]], [project([u1, v1, z]), top[2]], [project([u1, v, z]), top[1]],
  ];
}

// The average allocation, exact when its decimals add back to the budget, otherwise rounded and marked approximate.
function averageText(budget, count, format, decimals) {
  const rounded = Number((budget / count).toFixed(decimals));
  return equalAmountSums(Array(count).fill(rounded), [budget]) ? format(rounded) : `~${format(rounded)}`;
}

const decimalsOf = (value) => (String(value).split(".")[1] ?? "").length;

export function layoutSpreadThinSlabs({ prefix, suffix, budget, referenceLine, options: choices }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const allValues = choices.flatMap((choice) => choice.values);
  const format = amountFormatter([budget, referenceLine.value, ...allValues], { prefix, suffix }, localize.language);
  const decimals = Math.max(...[budget, ...allValues].map(decimalsOf)) + 2;
  const scale = SLAB.height / Math.max(referenceLine.value, ...allValues);
  const minimum = referenceLine.value * scale;
  const maxCount = Math.max(...choices.map((choice) => choice.values.length));
  const columns = Math.ceil(Math.sqrt(maxCount)), rows = Math.ceil(maxCount / columns);
  const gridWidth = columns * PITCH - TILE.gap, gridDepth = rows * PITCH - TILE.gap;

  const headers = choices.map((choice) => {
    const below = choice.values.filter((value) => value < referenceLine.value).length;
    const name = wrapLines(choice.name, { style: style.title, maxWidth: APRON.text, wordCap: Infinity, measureText });
    const average = measureLines([localize("avg {0} across {1}", [averageText(budget, choice.values.length, format, decimals), choice.values.length])], { style: TYPE_SCALE.small, measureText });
    const split = wrapLines(`${choice.values.length - below} ${referenceLine.aboveLabel} · ${below} ${referenceLine.belowLabel}`, { style: TYPE_SCALE.small, maxWidth: APRON.text, wordCap: Infinity, measureText });
    return { name, average, split, below, width: Math.max(name.width, average.width, split.width), height: name.height + APRON.gap + average.height + APRON.gap + split.height };
  });
  const apronHeight = evenCeil(Math.max(...headers.map((header) => header.height)) + 2 * APRON.padY);

  let zoneStart = 0;
  const zones = choices.map((choice, index) => {
    const width = evenCeil(Math.max(gridWidth + 2 * ZONE.pad, headers[index].width + 2 * APRON.padX));
    const gridU = zoneStart + (width - gridWidth) / 2;
    const order = choice.values.map((value, at) => ({ value, at })).sort((a, b) => b.value - a.value || a.at - b.at);
    const used = Math.ceil(order.length / columns);
    // Thickest slabs stand at the back, so no thinner slab hides behind a thicker one; the used rows sit at the front.
    const slabs = order.map((item, rank) => {
      const row = Math.floor(rank / columns), inRow = Math.min(columns, order.length - row * columns);
      const u = gridU + ((columns - inRow) * PITCH) / 2 + (rank % columns) * PITCH;
      return { key: `${index}-${item.at}`, value: item.value, height: item.value * scale, u, row: rows - used + row, below: item.value < referenceLine.value };
    });
    const zone = { index, start: zoneStart, width, gridU, slabs, header: headers[index] };
    zoneStart += width;
    return zone;
  });
  const floorWidth = zoneStart;

  const origin = viewAt(0, 0);
  const reachBack = Math.max(0, ...zones.flatMap((zone) => zone.slabs.map((slab) => {
    const v = slab.row * PITCH;
    return v - Math.min(...shadowFootprint(origin, square(slab.u, v, TILE.size), slab.height).map(([, back]) => back));
  })));
  const gridV = ZONE.pad + reachBack;
  const depth = evenCeil(gridV + gridDepth + ZONE.pad);

  const build = (project) => {
    const plinth = boxFaces(project, [0, 0, -apronHeight], [floorWidth, depth, apronHeight]);
    const plinthShadow = contactShadow(project, [[0, 0], [floorWidth, 0], [floorWidth, depth], [0, depth]], -apronHeight, APRON.contact);
    const cells = zones.flatMap((zone) => Array.from({ length: rows * columns }, (_, cell) => {
      const u = zone.gridU + (cell % columns) * PITCH, v = gridV + Math.floor(cell / columns) * PITCH;
      return square(u, v, TILE.size).map(([cu, cv]) => project([cu, cv, 0]));
    }));
    const dividers = zones.slice(1).map((zone) => ({ floor: [project([zone.start, 0, 0]), project([zone.start, depth, 0])], apron: [project([zone.start, depth, 0]), project([zone.start, depth, -apronHeight])] }));
    const placed = zones.flatMap((zone) => zone.slabs.map((slab) => {
      const v = gridV + slab.row * PITCH, footprint = square(slab.u, v, TILE.size);
      return {
        ...slab, at: [slab.u, v, 0], size: [TILE.size, TILE.size, slab.height],
        faces: boxFaces(project, [slab.u, v, 0], [TILE.size, TILE.size, slab.height]),
        cast: castShadow(project, footprint, 0, slab.height), contact: contactShadow(project, footprint, 0, SLAB.contact),
        ghost: slab.below ? { faces: boxFaces(project, [slab.u, v, slab.height], [TILE.size, TILE.size, minimum - slab.height]), edges: boxEdges(project, [slab.u, v, slab.height], [TILE.size, TILE.size, minimum - slab.height]) } : null,
        waterline: slab.below ? null : [[slab.u, v + TILE.size], [slab.u + TILE.size, v + TILE.size], [slab.u + TILE.size, v]].map(([u, w]) => project([u, w, minimum])),
      };
    }));
    const apron = zones.map((zone) => {
      const [left, top] = project([zone.start, depth, 0]), [right] = project([zone.start + zone.width, depth, 0]);
      return { index: zone.index, x: roundCoordinate((left + right) / 2), y: roundCoordinate(top + (apronHeight - zone.header.height) / 2), header: zone.header };
    });
    return { plinth, plinthShadow, cells, dividers, slabs: isometricPaintOrder(placed), apron };
  };

  const pointsOf = (built) => [
    built.plinth.top, built.plinth.left, built.plinth.right, built.plinthShadow,
    ...built.slabs.flatMap((slab) => [slab.faces.top, slab.cast, ...(slab.ghost ? [slab.ghost.faces.top] : [])]),
  ].flat();
  const draft = extent(pointsOf(build(origin)));

  const keyTile = (base, height) => boxFaces(origin, [0, 0, base], [KEY.tile, KEY.tile, height]);
  const tileExtent = extent([...Object.values(keyTile(0, KEY.height)).flat(), ...Object.values(keyTile(KEY.ghostBase, KEY.height - KEY.ghostBase)).flat()]);
  const minimumText = measureLines([`${referenceLine.label}: ${format(referenceLine.value)}`], { style: TYPE_SCALE.smallStrong, measureText });
  const volumeText = measureLines([localize("Each option spreads {0} · thickness is the amount", [format(budget)])], { style: TYPE_SCALE.small, measureText });
  const tileWidth = tileExtent.maxX - tileExtent.minX, tileHeight = tileExtent.maxY - tileExtent.minY;
  const keyHeight = Math.max(tileHeight, minimumText.height, volumeText.height);
  const keyMiddle = padding + keyHeight / 2;
  const tileAt = (x) => [roundCoordinate(x - tileExtent.minX), roundCoordinate(keyMiddle - (tileExtent.minY + tileExtent.maxY) / 2)];
  const volumeX = padding + tileWidth + KEY.textGap;
  const minimumTile = volumeX + volumeText.width + KEY.itemGap;
  const key = {
    volume: { tile: tileAt(padding), text: volumeText, x: volumeX, y: roundCoordinate(keyMiddle - volumeText.height / 2) },
    minimum: { tile: tileAt(minimumTile), text: minimumText, x: minimumTile + tileWidth + KEY.textGap, y: roundCoordinate(keyMiddle - minimumText.height / 2) },
  };
  key.box = { x: padding, y: padding, width: key.minimum.x + minimumText.width - padding, height: keyHeight };
  const [, keyBottom] = plotAnnotationCorners(key.box)[1];

  const originX = padding - draft.minX, originY = keyBottom + KEY.rowGap - draft.minY;
  const placed = build(viewAt(originX, originY));
  return {
    width: evenCeil(Math.max(originX + draft.maxX, plotAnnotationCorners(key.box)[1][0]) + padding), height: evenCeil(originY + draft.maxY + padding),
    ...placed, key, keyTiles: { solid: keyTile(0, KEY.height), ghostBase: keyTile(0, KEY.ghostBase), ghost: { faces: keyTile(KEY.ghostBase, KEY.height - KEY.ghostBase), edges: boxEdges(origin, [0, 0, KEY.ghostBase], [KEY.tile, KEY.tile, KEY.height - KEY.ghostBase]) } },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

// The printed grid of equal tiles every option shares, and the seams between options, drawn inside the plinth's top.
function FloorMarks({ cells, dividers }) {
  const { colors } = useTheme();
  return <g>
    {cells.map((points, index) => <path key={index} d={roundedPolygonPath(points, TILE.radius)} fill="none" stroke={colors.line} strokeWidth={1} />)}
    {dividers.map((divider, index) => <Connector key={index} x1={divider.floor[0][0]} y1={divider.floor[0][1]} x2={divider.floor[1][0]} y2={divider.floor[1][1]} lineWidth={1} />)}
  </g>;
}

// Each option's name, average and effective/too-thin split on the plinth's front edge, with a quiet seam between options.
function ApronHeaders({ apron, dividers }) {
  const { colors } = useTheme();
  return <g>
    {dividers.map((divider, index) => <Connector key={index} x1={divider.apron[0][0]} y1={divider.apron[0][1]} x2={divider.apron[1][0]} y2={divider.apron[1][1]} lineWidth={1} />)}
    {apron.map((zone) => {
      const { name, average, split } = zone.header;
      const averageY = zone.y + name.height + APRON.gap;
      return <g key={zone.index}>
        <TextLines textLines={name} x={zone.x} y={zone.y} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={average} x={zone.x} y={averageY} anchor="middle" textColor={colors.body} />
        <TextLines textLines={split} x={zone.x} y={averageY + average.height + APRON.gap} anchor="middle" textColor={colors.body} />
      </g>;
    })}
  </g>;
}

function Ghost({ ghost, color }) {
  return <g>
    {Object.values(ghost.faces).map((points, index) => <polygon key={index} points={pointList(points)} fill={color} fillOpacity={MARK.ghostFill} />)}
    {ghost.edges.map(([from, to], index) => <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color} strokeWidth={MARK.line} strokeDasharray={MARK.dash} strokeLinecap="round" />)}
  </g>;
}

export function SpreadThinSlabsBody({ layout, options }) {
  const { colors } = useTheme();
  const slabColor = mixHex(options.accent ?? colors.accent, colors.surface, SLAB.pastel);
  const plinthColor = mixHex(colors.surface, colors.edge, APRON.plinth);
  const thin = STATUS_TONES.negative;
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { key, keyTiles } = layout;
  return <g>
    <SolidShadow kind="contact" points={layout.plinthShadow} />
    <StyleSolid faces={layout.plinth} color={plinthColor} treatment={treatment} labels={{ top: <FloorMarks cells={layout.cells} dividers={layout.dividers} />, left: <ApronHeaders apron={layout.apron} dividers={layout.dividers} /> }} />
    {layout.slabs.map((slab) => <SolidShadow key={`c${slab.key}`} kind="cast" points={slab.cast} />)}
    {layout.slabs.map((slab) => <SolidShadow key={`k${slab.key}`} kind="contact" points={slab.contact} />)}
    {layout.slabs.map((slab) => <g key={slab.key}>
      <StyleSolid faces={slab.faces} color={slabColor} treatment={treatment} />
      {slab.waterline && <polyline points={pointList(slab.waterline)} fill="none" stroke={colors.strong} strokeOpacity={MARK.waterOpacity} strokeWidth={MARK.line} strokeDasharray={MARK.dash} strokeLinecap="round" />}
      {slab.ghost && <Ghost ghost={slab.ghost} color={thin} />}
    </g>)}
    <PlotAnnotation {...key.box}>
      <g transform={`translate(${key.volume.tile[0]} ${key.volume.tile[1]})`}><StyleSolid faces={keyTiles.solid} color={slabColor} treatment={treatment} /></g>
      <TextLines textLines={key.volume.text} x={key.volume.x} y={key.volume.y} textColor={colors.body} />
      <g transform={`translate(${key.minimum.tile[0]} ${key.minimum.tile[1]})`}>
        <StyleSolid faces={keyTiles.ghostBase} color={slabColor} treatment={treatment} />
        <Ghost ghost={keyTiles.ghost} color={thin} />
      </g>
      <TextLines textLines={key.minimum.text} x={key.minimum.x} y={key.minimum.y} textColor={colors.strong} />
    </PlotAnnotation>
  </g>;
}
