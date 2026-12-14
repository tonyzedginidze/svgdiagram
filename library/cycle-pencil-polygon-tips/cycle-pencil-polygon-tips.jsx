import React from "react";
import {
  Badge, BADGE_SIZES, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, evenCeil, measureBadgeLabel, mixHex, paletteColor, placeRadialLabel, prismFaceFills, roundCoordinate, roundedPolygonPath, seriesColors, styleGeometry, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// One pencil, drawn along its own axis from the eraser end: an eraser, a ridged ferrule, a hexagonal barrel of width
// across its corners whose facets show in the projected shares of a hexagon (a quarter, a half, a quarter), and a wooden
// cone whose last lead share is the colored lead. The barrel is the widest title plus titlePad each end, at least minBody;
// facet ends scallop scallop px into the cone, the side facets sideScallop.
const PENCIL = Object.freeze({ width: 44, eraser: 16, eraserRadius: 6, ferrule: 24, rings: [0.3, 0.7], ring: 2, cone: 56, lead: 0.32, titlePad: 26, minBody: 120, scallop: 12, sideScallop: 6, titleWidth: 260 });
// Pencils lie on the sides of a regular polygon. The rear clears the previous pencil's corner by gap past the point where
// two pencils of this width meet at the polygon's corner; the tip stops gap short of the corner.
const CYCLE = Object.freeze({ gap: 8 });
// The optional center sits on a plate inset plateGap inside the pencils, its text at least platePad from the plate's edge.
const PLATE = Object.freeze({ gap: 16, pad: 18, radius: 14, text: 200, wordCap: 240 });
// Each description stands labelGap outside its pencil, behind its number disc.
const LABEL = Object.freeze({ gap: 14, disc: "sm", discGap: 8, text: 190, wordCap: 230, clearance: 6 });
// The light falls from above and slightly left; shadows fall shadow px away from it on the panel.
const LIGHT = Object.freeze({ x: -0.35, y: -1 });
const SHADOW = Object.freeze({ dx: 2, dy: 5, opacity: 0.1 });

const point = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const polygonPath = (points) => `M${points.map(point).join("L")}Z`;

function pencilParts(body) {
  const half = PENCIL.width / 2;
  const bodyStart = PENCIL.eraser + PENCIL.ferrule, bodyEnd = bodyStart + body, tipX = bodyEnd + PENCIL.cone;
  const leadStart = tipX - PENCIL.cone * PENCIL.lead, leadHalf = half * PENCIL.lead;
  const facet = (top, bottom, scallop) => `M${point([bodyStart, top])}L${point([bodyEnd, top])}Q${point([bodyEnd + scallop, (top + bottom) / 2])} ${point([bodyEnd, bottom])}L${point([bodyStart, bottom])}Z`;
  const ferruleHeight = PENCIL.width + 2, band = ferruleHeight / 4, eraserHeight = PENCIL.width - 4;
  return {
    half, bodyStart, bodyEnd, tipX, titleX: roundCoordinate((bodyStart + bodyEnd) / 2),
    facets: { lit: facet(-half, -half / 2, PENCIL.sideScallop), front: facet(-half / 2, half / 2, PENCIL.scallop), shaded: facet(half / 2, half, PENCIL.sideScallop) },
    wood: { lit: polygonPath([[bodyEnd - 2, -half], [tipX, 0], [bodyEnd - 2, 0]]), shaded: polygonPath([[bodyEnd - 2, half], [tipX, 0], [bodyEnd - 2, 0]]) },
    lead: { lit: polygonPath([[leadStart, -leadHalf], [tipX, 0], [leadStart, 0]]), shaded: polygonPath([[leadStart, leadHalf], [tipX, 0], [leadStart, 0]]) },
    ferrule: { x: PENCIL.eraser, y: -half - 1, width: PENCIL.ferrule, height: ferruleHeight, band, rings: PENCIL.rings.map((share) => roundCoordinate(PENCIL.eraser + PENCIL.ferrule * share)) },
    eraser: { x: 0, y: -half + 2, width: PENCIL.eraser + 4, height: eraserHeight, band: eraserHeight / 4 },
    outline: [[0, -half - 1], [bodyEnd, -half - 1], [tipX, 0], [bodyEnd, half + 1], [0, half + 1]],
  };
}

export function layoutPencilPolygon({ stages, center }, measureText, options) {
  const { padding } = styleGeometry(options);
  const count = stages.length, half = PENCIL.width / 2, turn = Math.PI * 2 / count;
  const titles = stages.map((stage, index) => {
    const title = wrapLines(stage.title, { style: TYPE_SCALE.bodyStrong, maxWidth: PENCIL.titleWidth, measureText });
    if (title.lines.length > 1) throw new TextFitError(`stages[${index}].title must fit on one line of a pencil`);
    return title;
  });
  const centerText = center ? wrapLines(center, { style: TYPE_SCALE.title, maxWidth: PLATE.text, wordCap: PLATE.wordCap, measureText }) : null;

  const rearInset = half / Math.tan((Math.PI - turn) / 2) + CYCLE.gap, tipInset = CYCLE.gap;
  const fixedLength = PENCIL.eraser + PENCIL.ferrule + PENCIL.cone + rearInset + tipInset;
  const titleBody = Math.max(PENCIL.minBody, Math.ceil(Math.max(...titles.map((title) => title.width))) + PENCIL.titlePad * 2);
  const halfTan = Math.tan(Math.PI / count);
  const centerApothem = centerText ? Math.hypot(centerText.width / 2, centerText.height / 2) + PLATE.pad + PLATE.gap + half : 0;
  const apothem = Math.max((titleBody + fixedLength) / (2 * halfTan), centerApothem);
  const side = 2 * apothem * halfTan;
  const parts = pencilParts(Math.round(side - fixedLength));

  const pencils = stages.map((stage, index) => {
    const angle = index * turn, degrees = index * 360 / count;
    const along = [Math.cos(angle), Math.sin(angle)], outward = [Math.sin(angle), -Math.cos(angle)];
    const middle = [outward[0] * apothem, outward[1] * apothem];
    const origin = [middle[0] - along[0] * (side / 2 - rearInset), middle[1] - along[1] * (side / 2 - rearInset)];
    const world = ([x, y]) => [origin[0] + along[0] * x - outward[0] * y, origin[1] + along[1] * x - outward[1] * y];
    const outline = parts.outline.map(world);
    return {
      index, degrees, middle, world, outline,
      litOutside: outward[0] * LIGHT.x + outward[1] * LIGHT.y >= 0,
      upsideDown: Math.cos(angle) < -1e-9,
      title: titles[index], origin: origin.map(roundCoordinate),
    };
  });

  const discSize = BADGE_SIZES[LABEL.disc].badgeSize;
  const discs = pencils.flatMap((pencil) => Array.from({ length: Math.ceil(parts.tipX / half) + 1 }, (_, step) => {
    const [x, y] = pencil.world([Math.min(parts.tipX, step * half), 0]);
    return { x, y, radius: half + LABEL.clearance };
  }));
  const labels = pencils.map((pencil, index) => {
    const description = wrapLines(stages[index].description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const textTop = (discSize - TYPE_SCALE.small.lineSpacing) / 2;
    const width = Math.ceil(discSize + LABEL.discGap + description.width), height = Math.ceil(Math.max(discSize, textTop + description.height));
    const box = placeRadialLabel({ x: pencil.middle[0], y: pencil.middle[1], angle: pencil.degrees, offset: half + LABEL.gap, width, height, discs });
    const discLeft = box.anchor === "end";
    return {
      box, description, number: measureBadgeLabel(String(index + 1), { size: LABEL.disc, measureText }),
      discX: roundCoordinate(discLeft ? box.right - discSize : box.left), discY: box.top,
      textX: roundCoordinate(discLeft ? box.right - discSize - LABEL.discGap : box.left + discSize + LABEL.discGap),
      textY: roundCoordinate(box.top + textTop), anchor: discLeft ? "end" : "start",
    };
  });

  const plateApothem = apothem - half - PLATE.gap, plateRadius = plateApothem / Math.cos(Math.PI / count);
  const plate = centerText ? roundedPolygonPath(pencils.map((pencil) => {
    const corner = pencil.degrees * Math.PI / 180 - Math.PI / 2 - Math.PI / count;
    return [roundCoordinate(plateRadius * Math.cos(corner)), roundCoordinate(plateRadius * Math.sin(corner))];
  }), PLATE.radius) : null;

  const painted = [
    ...pencils.flatMap((pencil) => pencil.outline.flatMap(([x, y]) => [[x, y], [x + SHADOW.dx, y + SHADOW.dy]])),
    ...labels.flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]]),
  ];
  const left = Math.min(...painted.map(([x]) => x)), top = Math.min(...painted.map(([, y]) => y));
  const right = Math.max(...painted.map(([x]) => x)), bottom = Math.max(...painted.map(([, y]) => y));
  return {
    width: evenCeil(right - left + padding * 2), height: evenCeil(bottom - top + padding * 2),
    shift: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    parts, pencils, labels, plate, centerText, discSize,
    shadows: pencils.map((pencil) => polygonPath(pencil.outline.map(([x, y]) => [x + SHADOW.dx, y + SHADOW.dy]))),
  };
}

function Pencil({ pencil, parts, fill, theme }) {
  const { colors } = theme;
  const barrel = prismFaceFills(fill, theme);
  const wood = prismFaceFills(mixHex(paletteColor("amber"), colors.surface, 0.55), theme);
  const lead = prismFaceFills(accentShade(fill, theme), theme);
  const metal = prismFaceFills(mixHex(colors.edge, colors.muted, 0.35), theme);
  const eraser = prismFaceFills(mixHex(fill, colors.surface, 0.55), theme);
  const groove = mixHex(metal.right, colors.contrast, 0.3);
  const { ferrule, eraser: rubber } = parts;
  const rotate = `translate(${point(pencil.origin)}) rotate(${roundCoordinate(pencil.degrees)})`;
  return <g>
    <g transform={`${rotate}${pencil.litOutside ? "" : " scale(1 -1)"}`}>
      <rect x={rubber.x} y={rubber.y} width={rubber.width} height={rubber.height} rx={PENCIL.eraserRadius} fill={eraser.left} />
      <rect x={rubber.x + 2} y={rubber.y} width={rubber.width - 2} height={rubber.band} rx={rubber.band / 2} fill={eraser.top} />
      <rect x={rubber.x + 2} y={rubber.y + rubber.height - rubber.band} width={rubber.width - 2} height={rubber.band} rx={rubber.band / 2} fill={eraser.right} />
      <path d={parts.wood.lit} fill={wood.top} />
      <path d={parts.wood.shaded} fill={wood.right} />
      <path d={parts.lead.lit} fill={lead.top} />
      <path d={parts.lead.shaded} fill={lead.left} />
      <path d={parts.facets.lit} fill={barrel.top} />
      <path d={parts.facets.front} fill={barrel.left} />
      <path d={parts.facets.shaded} fill={barrel.right} />
      <rect x={ferrule.x} y={ferrule.y} width={ferrule.width} height={ferrule.height} rx={2} fill={metal.left} />
      <rect x={ferrule.x} y={ferrule.y} width={ferrule.width} height={ferrule.band} rx={2} fill={metal.top} />
      <rect x={ferrule.x} y={ferrule.y + ferrule.height - ferrule.band} width={ferrule.width} height={ferrule.band} rx={2} fill={metal.right} />
      {ferrule.rings.map((x) => <g key={x}>
        <rect x={x - PENCIL.ring / 2} y={ferrule.y} width={PENCIL.ring} height={ferrule.height} fill={groove} />
        <rect x={x + PENCIL.ring / 2} y={ferrule.y} width={1} height={ferrule.height} fill={metal.top} />
      </g>)}
    </g>
    <g transform={`${rotate}${pencil.upsideDown ? ` rotate(180 ${parts.titleX} 0)` : ""}`}>
      <TextLines textLines={pencil.title} x={parts.titleX} y={roundCoordinate(-pencil.title.height / 2)} anchor="middle" textColor={textOn(barrel.left)} />
    </g>
  </g>;
}

export function PencilPolygonBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.pencils.length, { palette: options.palette || colors.palette, theme });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${point(layout.shift)})`}>
      {theme.mode === "dark" ? null : layout.shadows.map((shadow, index) => <path key={index} d={shadow} fill={colors.strong} fillOpacity={SHADOW.opacity} />)}
      {layout.plate ? <g>
        <path d={layout.plate} fill={colors.surface} stroke={colors.edge} strokeWidth={1} />
        <TextLines textLines={layout.centerText} x={0} y={roundCoordinate(-layout.centerText.height / 2)} anchor="middle" textColor={colors.strong} />
      </g> : null}
      {layout.pencils.map((pencil) => <Pencil key={pencil.index} pencil={pencil} parts={layout.parts} fill={fills[pencil.index]} theme={theme} />)}
      {layout.labels.map((label, index) => <g key={index}>
        <Badge label={label.number} size={LABEL.disc} x={label.discX} y={label.discY} radius="full" color={fills[index]} variant="solid" />
        <TextLines textLines={label.description} x={label.textX} y={label.textY} anchor={label.anchor} textColor={colors.body} />
      </g>)}
    </g>
  </g>;
}
