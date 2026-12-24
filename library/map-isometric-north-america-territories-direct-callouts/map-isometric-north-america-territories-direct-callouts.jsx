import React from "react";
import {
  englishLabels,
  CALLOUT,
  Callout,
  PlotAnnotation,
  StyleCard,
  TextFitError,
  TYPE_SCALE,
  anyBoxesOverlap,
  diagonalFloorPoint,
  evenCeil,
  floorChannelOutline,
  intersectParts,
  isometricProjection,
  measureCallout,
  mixHex,
  prismFaceFills,
  prismFaces,
  roundedPolygonPath,
  scopedId,
  seriesColors,
  styleGeometry,
  useTheme,
  wordFitWidth,
  styleText,
} from "svgdiagram-ai/kit";
import { MAP_COUNTRIES } from "./geography.js";

// The licensed low-resolution geography is fixed; one continuous material per country/facing avoids edge-quad seams.
const MAP = Object.freeze({ thickness: 3, margin: 22, labelGap: 34, labelWidth: 178, captionGap: 12, materialOverscan: 24, leaderWidth: 1.25 });
const TREATMENT = Object.freeze({ cardFill: "solid", borderWeight: "none", shadow: "none", spacing: "compact", cardShape: "square" });

function rightBoundary(polygons, y) {
  const crossings = polygons.flatMap((polygon) => polygon.flatMap(([x1, y1], index) => {
    const [x2, y2] = polygon[(index + 1) % polygon.length];
    if (y1 === y2) return Math.abs(y - y1) < 0.01 ? [x1, x2] : [];
    if (y < Math.min(y1, y2) || y > Math.max(y1, y2)) return [];
    return [x1 + (x2 - x1) * (y - y1) / (y2 - y1)];
  }));
  if (!crossings.length) throw new TextFitError("The fixed geographic label latitude must intersect its owned country outline");
  return Math.max(...crossings);
}

function compoundPath(polygons) {
  return polygons.map((polygon) => {
    const area = polygon.reduce((sum, [x, y], index) => {
      const [nextX, nextY] = polygon[(index + 1) % polygon.length];
      return sum + x * nextY - nextX * y;
    }, 0);
    return roundedPolygonPath(area < 0 ? polygon.toReversed() : polygon, 0);
  }).join(" ");
}

export function layoutTerritoryMap(parameters, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const captionStyle = { title: textStyle.title, description: TYPE_SCALE.body, gap: 5 };
  const captions = MAP_COUNTRIES.map((country) => {
    const entry = parameters.entries.find(({ id }) => id === country.id);
    const content = { title: localize(country.name), description: entry.description };
    const wordCap = Math.max(...Object.entries(content).map(([part, text]) => wordFitWidth(text, captionStyle[part], { maxWidth: MAP.labelWidth, wordCap: Infinity, measureText })));
    return measureCallout(content, { maxWidth: MAP.labelWidth, wordCap, measureText, style: captionStyle });
  });

  function place(project) {
    const countries = MAP_COUNTRIES.map((country, index) => {
      const faces = country.polygons.map((polygon) => prismFaces(project, polygon.map(diagonalFloorPoint), 0, MAP.thickness));
      const footprints = country.polygons.map((polygon) => polygon.map((point) => project([...diagonalFloorPoint(point), 0])));
      const [, referenceY] = project([...diagonalFloorPoint(country.label), 0]);
      const anchorY = country.id === "MEX" ? Math.max(...footprints.flat().map(([, y]) => y)) : referenceY;
      const anchor = [rightBoundary(footprints, anchorY), anchorY];
      return {
        id: country.id,
        index,
        faces,
        footprints,
        anchor,
        callout: captions[index],
        roofs: faces.map(({ top }) => top),
        walls: {
          left: faces.flatMap(({ sides }) => sides.filter(({ facing }) => facing === "left").map(({ points }) => points)),
          right: faces.flatMap(({ sides }) => sides.filter(({ facing }) => facing === "right").map(({ points }) => points)),
        },
      };
    });
    const right = Math.max(...countries.flatMap(({ roofs }) => roofs.flat().map(([x]) => x)));
    countries.forEach((country) => {
      country.x = right + MAP.labelGap;
      country.y = country.anchor[1] - country.callout.lineY;
      const left = country.x + MAP.captionGap;
      country.rectangle = [[left, country.y], [country.x + country.callout.width, country.y], [country.x + country.callout.width, country.y + country.callout.height], [left, country.y + country.callout.height]];
      country.leader = [[country.x, country.anchor[1]], country.anchor];
    });
    const boxes = countries.map(({ rectangle }) => ({ left: rectangle[0][0], right: rectangle[1][0], top: rectangle[0][1], bottom: rectangle[2][1] }));
    if (anyBoxesOverlap(boxes, 12)) throw new TextFitError("Complete country facts must remain separate at their owned geographic positions");
    for (const country of countries) {
      const stroke = floorChannelOutline(country.leader, MAP.leaderWidth);
      for (const other of countries) {
        if (intersectParts(stroke, other.rectangle).length) throw new TextFitError("A geographic leader crosses a complete country caption");
        for (const face of [...other.roofs, ...other.walls.left, ...other.walls.right]) {
          if (intersectParts(country.rectangle, face).length) throw new TextFitError("A country caption crosses the actual geographic silhouette");
          if (other !== country && intersectParts(stroke, face).length) throw new TextFitError("A country leader crosses an unrelated territory");
        }
      }
    }
    return countries;
  }
  const sketch = place(isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 }));
  const points = sketch.flatMap(({ roofs, walls, rectangle, leader }) => [...roofs.flat(), ...walls.left.flat(), ...walls.right.flat(), ...rectangle, ...leader]);
  const minX = Math.min(...points.map(([x]) => x));
  const maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y));
  const maxY = Math.max(...points.map(([, y]) => y));
  return {
    countries: place(isometricProjection({ x: MAP.margin - minX, y: MAP.margin - minY, unitX: 1, unitZ: 1 })),
    thickness: MAP.thickness,
    width: evenCeil(maxX - minX + MAP.margin * 2),
    height: evenCeil(maxY - minY + MAP.margin * 2),
  };
}

function GeographicFace({ polygons, color, treatment, identity }) {
  if (!polygons.length) return null;
  const path = compoundPath(polygons);
  const points = polygons.flat();
  const left = Math.min(...points.map(([x]) => x));
  const right = Math.max(...points.map(([x]) => x));
  const top = Math.min(...points.map(([, y]) => y));
  const bottom = Math.max(...points.map(([, y]) => y));
  const clipId = scopedId("geographic-face", [identity, left, top, right, bottom]);
  return <g>
    <defs><clipPath id={clipId}><path d={path} clipRule="nonzero" /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <StyleCard x={left - MAP.materialOverscan} y={top - MAP.materialOverscan} width={right - left + MAP.materialOverscan * 2} height={bottom - top + MAP.materialOverscan * 2} color={color} treatment={treatment} />
    </g>
  </g>;
}

export function TerritoryMapBody({ layout, options }) {
  const theme = useTheme();
  const treatment = styleGeometry(TREATMENT);
  const colors = seriesColors(layout.countries.length, { palette: options.palette ?? theme.colors.palette, theme });
  const fills = colors.map((color) => prismFaceFills(mixHex(color, theme.colors.surface, 0.32), theme));
  return <g>
    {layout.countries.flatMap((country) => ["left", "right"].map((facing) => <GeographicFace key={`${country.id}-${facing}`} identity={`${country.id}-${facing}`} polygons={country.walls[facing]} color={fills[country.index][facing]} treatment={treatment} />))}
    {layout.countries.map((country) => <GeographicFace key={country.id} identity={`${country.id}-roof`} polygons={country.roofs} color={fills[country.index].top} treatment={treatment} />)}
    {layout.countries.map((country) => <PlotAnnotation key={country.id} x={country.x + CALLOUT.gap} y={country.y} width={country.callout.text.width} height={country.callout.height}>
      <Callout callout={country.callout} x={country.x} y={country.y} side="right" anchorX={country.anchor[0]} anchorY={country.anchor[1]} lineWidth={MAP.leaderWidth} lineColor={theme.colors.muted} />
    </PlotAnnotation>)}
  </g>;
}
