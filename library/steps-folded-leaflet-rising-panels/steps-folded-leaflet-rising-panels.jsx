import React from "react";
import {
  SOLID_FACE_RADIUS, SolidShadow, StableIcon, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentTint, evenCeil, isometricProjection, mixHex, prismFaceFills, roundCoordinate,
  seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks at the panels straight on from above: a unit along the sheet is a page pixel across, a unit of depth
// toward the viewer depth px down the page.
const VIEW = Object.freeze({ depth: 0.5 });
// The paper is thickness thick; each fold face runs fold units right and fold units back at 45 degrees, and each panel
// stands rise units higher than the one before.
const SHEET = Object.freeze({ thickness: 4, fold: 36, rise: 26, pastel: 0.06 });
// Panel text sits pad inside the panel, descriptions at most text wide (never under minText); the band holds an icon of
// icon px, iconGap before the title, bandPad above and below the taller of the two.
const PANEL = Object.freeze({ pad: 12, text: 144, minText: 120, icon: 18, iconGap: 8, bandPad: 9 });
// The numbered tab stands inset from the panel's left edge, height tall, its number pad from each side.
const TAB = Object.freeze({ inset: 12, height: 20, pad: 9 });
// The flap's contact shadow on the panel below it.
const SHADE = 3;

// Sheet coordinates [s, d]: s runs along the front of the panels, d toward the viewer. The floor of the shared
// projection turns them 45 degrees so panels face front and fold faces turn toward +u, away from the light.
const floor = ([s, d]) => [(s + d) * Math.SQRT1_2, (d - s) * Math.SQRT1_2];

// The polyline offset by distance toward each segment's left (+d for a run along +s), mitred at every fold.
function offsetPolyline(points, distance) {
  const normals = points.slice(1).map(([s, d], index) => {
    const [ps, pd] = points[index], length = Math.hypot(s - ps, d - pd);
    return [-(d - pd) / length, (s - ps) / length];
  });
  return points.map(([s, d], index) => {
    const before = normals[Math.max(0, index - 1)], after = normals[Math.min(normals.length - 1, index)];
    const scale = distance / (1 + before[0] * after[0] + before[1] * after[1]);
    return [s + (before[0] + after[0]) * scale, d + (before[1] + after[1]) * scale];
  });
}

const bounds = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

export function layoutFoldedLeaflet({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const texts = steps.map((step, index) => ({
    icon: step.icon,
    title: wrapLines(step.title, { style: style.title, maxWidth: PANEL.text - PANEL.icon - PANEL.iconGap, wordCap: Infinity, measureText }),
    description: wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: PANEL.text, wordCap: Infinity, measureText }),
    number: wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.smallStrong, maxWidth: PANEL.text, measureText }),
  }));
  const inner = Math.ceil(Math.max(PANEL.minText, ...texts.flatMap((text) => [text.description.width, PANEL.icon + PANEL.iconGap + text.title.width])));
  const width = inner + PANEL.pad * 2;
  const band = Math.ceil(Math.max(PANEL.icon, ...texts.map((text) => text.title.height)) + PANEL.bandPad * 2);
  // The flap stands a thickness in front of the panel, hiding depth × thickness of it below the band.
  const lip = Math.ceil(SHEET.thickness * VIEW.depth);
  const height = band + lip + PANEL.pad * 2 + Math.ceil(Math.max(...texts.map((text) => text.description.height)));
  const tabWidths = texts.map((text) => Math.ceil(text.number.width) + TAB.pad * 2);

  const panels = steps.map((_, index) => ({ s: index * (width + SHEET.fold), d: -index * SHEET.fold, top: index * SHEET.rise }));
  const front = panels.flatMap((panel) => [[panel.s, panel.d], [panel.s + width, panel.d]]);
  const back = offsetPolyline(front, -SHEET.thickness), flap = offsetPolyline(front, SHEET.thickness);
  // Each piece of the sheet, a panel or the fold face after it, with the height of its top at either end.
  const pieces = front.slice(1).map((_, index) => {
    const from = panels[Math.floor(index / 2)], to = panels[Math.ceil(index / 2)];
    return { index, panel: index % 2 === 0 ? index / 2 : undefined, ends: [index, index + 1], tops: [from.top, to.top] };
  });

  const sheetAt = (project) => {
    const at = (point, z) => project([...floor(point), z]);
    return pieces.map((piece) => {
      const [a, b] = piece.ends, [za, zb] = piece.tops;
      const facing = piece.panel === undefined ? "right" : "left";
      const paper = [at(front[a], za - height), at(front[b], zb - height), at(front[b], zb - band), at(front[a], za - band)];
      const fold = {
        top: [at(flap[a], za), at(flap[b], zb), at(back[b], zb), at(back[a], za)],
        sides: [{ facing, points: [at(flap[a], za - band), at(flap[b], zb - band), at(flap[b], zb), at(flap[a], za)] }],
      };
      const [edgeA, edgeB] = [fold.sides[0].points[0], fold.sides[0].points[1]];
      const shade = [edgeA, edgeB, [edgeB[0], edgeB[1] + SHADE], [edgeA[0], edgeA[1] + SHADE]];
      if (piece.panel === undefined) return { ...piece, paper, fold, shade };
      const panel = panels[piece.panel], left = panel.s + TAB.inset, right = left + tabWidths[piece.panel], z = panel.top;
      const tab = {
        top: [[left, panel.d], [right, panel.d], [right, panel.d - SHEET.thickness], [left, panel.d - SHEET.thickness]].map((point) => at(point, z + TAB.height)),
        sides: [{ facing: "left", points: [at([left, panel.d], z), at([right, panel.d], z), at([right, panel.d], z + TAB.height), at([left, panel.d], z + TAB.height)] }],
      };
      return { ...piece, paper, fold, shade, tab };
    });
  };
  const extentOf = (sheet) => bounds(sheet.flatMap((piece) => [...piece.paper, ...piece.fold.top, ...piece.shade, ...(piece.tab ? piece.tab.top : [])]));
  const view = { unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * VIEW.depth, unitZ: 1 };
  const draft = extentOf(sheetAt(isometricProjection({ x: 0, y: 0, ...view })));
  const originX = padding - draft.minX, originY = padding - draft.minY;
  const sheet = sheetAt(isometricProjection({ x: originX, y: originY, ...view }));
  const extent = extentOf(sheet);
  // Front-facing faces show sheet coordinates undistorted: s across, depth × d down, height up.
  const page = (s, d, z) => [roundCoordinate(originX + s), roundCoordinate(originY + VIEW.depth * d - z)];

  const labels = panels.map((panel, index) => {
    const text = texts[index];
    const [bandX, bandY] = page(panel.s, panel.d + SHEET.thickness, panel.top);
    const [, paperY] = page(panel.s, panel.d + SHEET.thickness, panel.top - band);
    const [, tabY] = page(panel.s, panel.d, panel.top + TAB.height);
    const [tabX] = page(panel.s + TAB.inset + tabWidths[index] / 2, panel.d, 0);
    return {
      index, text,
      icon: { x: roundCoordinate(bandX + PANEL.pad), y: roundCoordinate(bandY + (band - PANEL.icon) / 2) },
      title: { x: roundCoordinate(bandX + PANEL.pad + PANEL.icon + PANEL.iconGap), y: roundCoordinate(bandY + (band - text.title.height) / 2) },
      description: { x: roundCoordinate(bandX + PANEL.pad), y: roundCoordinate(paperY + PANEL.pad) },
      number: { x: tabX, y: roundCoordinate(tabY + (TAB.height - text.number.height) / 2) },
    };
  });
  return { width: evenCeil(extent.maxX + padding), height: evenCeil(extent.maxY + padding), sheet, labels };
}

function BandText({ label }) {
  const { colors } = useTheme();
  return <g>
    <StableIcon icon={label.text.icon} x={label.icon.x} y={label.icon.y} size={PANEL.icon} color={colors.strong} />
    <TextLines textLines={label.text.title} x={label.title.x} y={label.title.y} textColor={colors.strong} />
  </g>;
}

function TabNumber({ label }) {
  const { colors } = useTheme();
  return <TextLines textLines={label.text.number} x={label.number.x} y={label.number.y} anchor="middle" textColor={colors.strong} />;
}

export function FoldedLeafletBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.labels.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  // Back to front: every fold face stands in front of the panel after it and behind the panel before it.
  return <g>
    {[...layout.sheet].reverse().map((piece) => {
      const owner = piece.panel ?? (piece.index - 1) / 2, tone = mixHex(tones[owner], theme.colors.surface, SHEET.pastel);
      const paper = prismFaceFills(accentTint(tones[owner], theme), theme), label = piece.panel === undefined ? undefined : layout.labels[piece.panel];
      return <g key={piece.index}>
        <StyleShape points={piece.paper} color={piece.panel === undefined ? paper.right : paper.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
          {label && <TextLines textLines={label.text.description} x={label.description.x} y={label.description.y} />}
        </StyleShape>
        <SolidShadow points={piece.shade} kind="contact" />
        <StyleSolid faces={piece.fold} color={tone} treatment={paint} labels={label ? { left: <BandText label={label} /> } : {}} />
        {piece.tab && <StyleSolid faces={piece.tab} color={tone} treatment={paint} labels={{ left: <TabNumber label={label} /> }} />}
      </g>;
    })}
  </g>;
}
