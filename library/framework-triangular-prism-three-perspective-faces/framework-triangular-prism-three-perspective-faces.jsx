import React from "react";
import {
  SolidShadow,
  StyleSolid,
  TitleBlock,
  TextLines,
  TITLE_BLOCK_STYLE,
  TYPE_SCALE,
  contactShadow,
  wrapTitleBlock,
  wrapLines,
  evenCeil,
  isometricProjection,
  prismFaces,
  itemColors,
  mixHex,
  styleGeometry,
  useTheme,
} from "svgdiagram-ai/kit";

const PRISM = Object.freeze({
  // Clearance between a text block and the edges of the face it sits on.
  inset: 10,
  // Thickness of each plate in plan units, thin enough that the court between them holds the shared subject.
  plate: 24,
  // Room around the solid for the lit rim on its silhouette.
  margin: 2,
  // How far the contact shadow reaches past the footprint on the floor, in plan units.
  contact: 4,
});
const TEXT = Object.freeze({
  // Widest line of a front plate's name and description.
  wall: 130,
  // Widest line on the back plate's inner wall, which faces the viewer across the court.
  back: 240,
  // Widest line of the shared subject on the court floor.
  center: 150,
});
// How far each plate's palette color moves toward the card surface, keeping the solid pastel.
const PASTEL = 0.5;

// Plan axes of the prism: across (left to right) and back (away from the viewer), turned 45 degrees to the isometric
// grid so the triangle's back edge lies level and both front walls face the viewer equally.
const toGrid = ([across, back], up) => [(across - back) / Math.SQRT2, (-across - back) / Math.SQRT2, up];
const isometric = { unitX: Math.sqrt(3) / 2, unitZ: 1 };
// Screen size of one plan unit: across runs level, back runs straight up the page.
const ACROSS_SCALE = Math.sqrt(3) / Math.SQRT2;
const BACK_SCALE = 1 / Math.SQRT2;
// Screen half-width and depth of an equilateral plan triangle per unit of its side; its front edges fall at this ratio.
const HALF_WIDTH = ACROSS_SCALE / 2;
const DEPTH = (Math.sqrt(3) / 2) * BACK_SCALE;
const EDGE_SLOPE = DEPTH / HALF_WIDTH;
// How much shorter each side of the court is than the prism's side per unit of plate thickness.
const SIDE_LOSS = 2 * Math.sqrt(3);

// A standing triangular prism of three plates around a sunken court: the two front plates show their outer walls, the
// back plate shows its inner wall across the court, and the court floor holds the shared subject.
export function layoutPrism(parameters, measureText) {
  const block = (group, maxWidth) =>
    wrapTitleBlock(
      { title: group.name, description: group.description },
      { maxWidth, wordCap: 44 * TYPE_SCALE.title.size, measureText, style: TITLE_BLOCK_STYLE },
    );
  const walls = parameters.groups.slice(0, 2).map((group) => block(group, TEXT.wall));
  const back = block(parameters.groups[2], TEXT.back);
  const center = wrapLines(parameters.center, {
    maxWidth: TEXT.center,
    wordCap: 30 * TYPE_SCALE.bodyStrong.size,
    style: TYPE_SCALE.title,
    measureText,
  });

  const { inset, plate } = PRISM;
  const wallWidth = Math.max(...walls.map((wall) => wall.width));
  const wallHeight = Math.max(...walls.map((wall) => wall.height));
  const sink = evenCeil(back.height + inset * 2);
  const courtHalfWidth = Math.max(
    back.width / 2 + inset + (inset + back.height) / EDGE_SLOPE,
    center.width / 2 + inset + (sink + inset * 2 + center.height) / EDGE_SLOPE,
  );
  const side = evenCeil(Math.max((wallWidth + inset * 2) / HALF_WIDTH, courtHalfWidth / HALF_WIDTH + SIDE_LOSS * plate));
  const height = evenCeil(wallHeight + wallWidth * EDGE_SLOPE + inset * 2);
  const model = { walls, back, center, side, height, sink };

  const draft = placePrism(model, isometricProjection({ x: 0, y: 0, ...isometric }));
  const points = [...draft.solids.flatMap((solid) => [solid.faces.top, ...solid.faces.sides.map((face) => face.points)]), draft.shadow].flat();
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  return {
    ...placePrism(model, isometricProjection({ x: PRISM.margin - minX, y: PRISM.margin - minY, ...isometric })),
    width: evenCeil(maxX - minX + PRISM.margin * 2),
    height: evenCeil(maxY - minY + PRISM.margin * 2),
  };
}

// The solids back to front (back plate, court, front plates) and the floor shadow under them. Each plate's sides that
// face a neighbour lie behind a solid painted later, so only the outer walls, the back plate's inner wall above the
// court floor and the tops stay in view.
function placePrism({ walls, back, center, side, height, sink }, project) {
  const at = (point, up = height) => project(toGrid(point, up));
  const plan = (points) => points.map((point) => toGrid(point, 0).slice(0, 2));
  const backLeft = [-side / 2, 0], backRight = [side / 2, 0], front = [0, (-Math.sqrt(3) / 2) * side];
  const incenter = [0, (-Math.sqrt(3) / 6) * side];
  const courtScale = (side - SIDE_LOSS * PRISM.plate) / side;
  const inner = ([across, depth]) => [
    incenter[0] + (across - incenter[0]) * courtScale,
    incenter[1] + (depth - incenter[1]) * courtScale,
  ];
  const [innerLeft, innerRight, innerFront] = [backLeft, backRight, front].map(inner);
  const floor = height - sink;
  const wallLabels = walls.map((text, index) => {
    const [x, y] = at([((index === 0 ? -1 : 1) * side) / 4, (-Math.sqrt(3) / 4) * side], height / 2);
    return { text, x, y: y - text.height / 2 };
  });
  const [, courtBack] = at(innerLeft);
  const [centerX] = at([0, 0]);
  const floorRoom = (side * courtScale * HALF_WIDTH - center.width / 2 - PRISM.inset) * EDGE_SLOPE - sink;
  const label = (text, x, y) => ({ text, x, y });
  return {
    solids: [
      { plate: 2, faces: prismFaces(project, plan([backRight, backLeft, innerLeft, innerRight]), 0, height), labels: { left: label(back, centerX, courtBack + PRISM.inset) } },
      { faces: prismFaces(project, plan([innerLeft, innerRight, innerFront]), 0, floor), labels: { top: { center, x: centerX, y: courtBack + sink + Math.max(PRISM.inset, (floorRoom - center.height) / 2) } } },
      { plate: 0, faces: prismFaces(project, plan([backLeft, front, innerFront, innerLeft]), 0, height), labels: { left: wallLabels[0] } },
      { plate: 1, faces: prismFaces(project, plan([front, backRight, innerRight, innerFront]), 0, height), labels: { right: wallLabels[1] } },
    ],
    shadow: contactShadow(project, plan([backLeft, backRight, front]), 0, PRISM.contact),
  };
}

// A perspective's name and description on its face, its description in the face's body text color.
function FaceTitleBlock({ text, x, y }) {
  const theme = useTheme();
  return <TitleBlock titleBlock={text} x={x} y={y} anchor="middle" mutedColor={theme.colors.body} />;
}

export function PrismBody({ layout }) {
  const theme = useTheme();
  const colors = itemColors(3, { colors: "palette", palette: theme.colors.palette }).map((color) => mixHex(color, theme.colors.surface, PASTEL));
  const treatment = { ...styleGeometry({}), options: { cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      <SolidShadow kind="contact" points={layout.shadow} />
      {layout.solids.map((solid, index) => (
        <StyleSolid
          key={index}
          faces={solid.faces}
          color={solid.plate === undefined ? theme.colors.edge : colors[solid.plate]}
          treatment={treatment}
          labels={Object.fromEntries(Object.entries(solid.labels).map(([facing, label]) => [
            facing,
            label.center ? <TextLines textLines={label.center} x={label.x} y={label.y} anchor="middle" /> : <FaceTitleBlock {...label} />,
          ]))}
        />
      ))}
    </g>
  );
}
