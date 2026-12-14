import React from "react";
import {
  TYPE_SCALE,
  SolidShadow,
  StyleSolid,
  TextLines,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  mixHex,
  useTheme,
  evenCeil,
  boxFaces,
  contactShadow,
  isometricProjection,
  isometricPaintOrder,
  uprightFaceTransform,
} from "svgdiagram-ai/kit";

// Screen drop per unit of horizontal run along a block edge: true isometric 30° edges.
const SLOPE = 1 / Math.sqrt(3);
// Widest wrapped tread title and riser description, and how far one long word may widen either.
const TEXT = Object.freeze({ titleWidth: 132, descriptionWidth: 196, wordCap: 260 });
// How far each level's palette color is mixed toward the card surface: a pastel deep enough that its three faces separate.
const LAYER_TINT = 0.62;
// How far the contact band under the bottom block reaches past its footprint.
const CONTACT_SPREAD = 3;
// Room kept between the body's bounds and the staircase's outermost edges: the contact band grows the footprint
// diagonally, so it reaches twice its spread across the page.
const EDGE = 1 + CONTACT_SPREAD * 2;

export function layoutStaircase(parameters, measureText, options) {
  const style = styleText(options),
    geometry = styleGeometry(options),
    count = parameters.levels.length;
  const levels = parameters.levels.map((level) => ({
    title: wrapLines(level.title, { style: style.title, maxWidth: TEXT.titleWidth, wordCap: TEXT.wordCap * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText }),
    description: wrapLines(level.description, { style: style.description, maxWidth: TEXT.descriptionWidth, wordCap: TEXT.wordCap * Math.max(1, style.title.size / TYPE_SCALE.title.size), measureText }),
  }));
  const titleWidth = Math.max(...levels.map((level) => level.title.width)),
    titleHeight = Math.max(...levels.map((level) => level.title.height)),
    descriptionWidth = Math.max(...levels.map((level) => level.description.width)),
    descriptionHeight = Math.max(...levels.map((level) => level.description.height));
  // A centered horizontal title fits a tread parallelogram when half its width plus its height across the slope fits the depth.
  const depth = evenCeil(titleWidth / 2 + titleHeight / (2 * SLOPE) + geometry.padding),
    run = evenCeil(Math.max(descriptionWidth + geometry.padding * 2, depth)),
    rise = evenCeil(descriptionHeight + geometry.padding * 2),
    span = run + count * depth,
    footprint = [[0, 0], [run, 0], [run, count * depth], [0, count * depth]];
  const project = isometricProjection({ x: EDGE + count * depth, y: EDGE + count * rise, unitX: 1, unitY: SLOPE, unitZ: 1 });
  const slabs = isometricPaintOrder(
    levels.map((level, index) => ({ index, at: [0, 0, index * rise], size: [run, (count - index) * depth, rise] })),
  ).map(({ index, at, size }) => {
    const front = (count - index) * depth,
      top = (index + 1) * rise;
    return {
      index,
      ...levels[index],
      faces: boxFaces(project, at, size),
      treadCenter: project([run / 2, front - depth / 2, top]),
      riser: uprightFaceTransform(project, [0, front, top], [1, 0]),
    };
  });
  return {
    slabs,
    contact: contactShadow(project, footprint, 0, CONTACT_SPREAD),
    count,
    rise,
    padding: geometry.padding,
    geometry,
    width: evenCeil(span + EDGE * 2),
    height: evenCeil(count * rise + span * SLOPE + EDGE * 2),
  };
}

// A level's title in the strongest ink its tread's card theme gives.
function TreadTitle(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}

export function StaircaseBody({ layout, options }) {
  const theme = useTheme(),
    treatment = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } },
    colors = itemColors(layout.count, { colors: "palette", palette: theme.colors.palette }).map((color) => mixHex(color, theme.colors.surface, LAYER_TINT));
  return (
    <g>
      <SolidShadow kind="contact" points={layout.contact} />
      {layout.slabs.map((slab) => {
        const [treadX, treadY] = slab.treadCenter;
        return (
          <StyleSolid
            key={slab.index}
            faces={slab.faces}
            color={colors[slab.index]}
            treatment={treatment}
            labels={{
              top: <TreadTitle textLines={slab.title} x={treadX} y={treadY - slab.title.height / 2} />,
              left: (
                <g transform={slab.riser}>
                  <TextLines textLines={slab.description} x={layout.padding} y={(layout.rise - slab.description.height) / 2} />
                </g>
              ),
            }}
          />
        );
      })}
    </g>
  );
}
