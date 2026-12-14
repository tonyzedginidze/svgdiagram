import React from "react";
import {
  SolidShadow,
  StyleSolid,
  TextLines,
  Connector,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  useTheme,
  mixHex,
  evenCeil,
  roundCoordinate,
  boxFaces,
  contactShadow,
  isometricProjection,
  uprightFaceTransform,
} from "svgdiagram-ai/kit";

// Each slab is a solid plate: its end cap carries the layer label, its front face is split into one block per component.
const SLAB = Object.freeze({
  // Widest a layer label wraps to on its end cap, and how far one long word may widen it.
  labelWidth: 132,
  labelCap: 180,
  // Widest a component name wraps to inside its block, and how far one long word may widen it.
  componentWidth: 96,
  componentCap: 150,
  // How far each slab is inset from the one below on every side, exposing a lit ledge of the lower slab's top.
  setback: 14,
  // Thinnest a slab is drawn, so a one-line stack still reads as plates rather than sheets.
  minThickness: 44,
  // How much of a palette color a slab keeps; the rest is the theme's surface, giving pastel solids.
  tint: 0.42,
  // Width of the surface-colored groove between neighboring component blocks.
  seam: 2,
  // How far the contact band under the bottom slab reaches past its footprint.
  contactSpread: 3,
});
// Room around the stack for the faces' rounded corners and the seams' line caps.
const MARGIN = 2;

const footprint = ({ at: [u, v], size: [du, dv] }) => [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];

export function layoutSlabStack(p, measureText, options) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    padX = evenCeil(geometry.padding * 0.75),
    padY = evenCeil(geometry.padding * 0.6),
    count = p.layers.length,
    layers = p.layers.map((layer, index) => ({
      level: count - 1 - index,
      label: wrapLines(layer.label, { style: text.title, maxWidth: SLAB.labelWidth, wordCap: Math.max(SLAB.labelCap, 22 * text.title.size), measureText }),
      components: layer.components.map((component) =>
        wrapLines(component, { style: text.description, maxWidth: SLAB.componentWidth, wordCap: Math.max(SLAB.componentCap, 18 * text.description.size), measureText }),
      ),
    })),
    blocks = layers.flatMap((layer) => [layer.label, ...layer.components]),
    thickness = evenCeil(Math.max(SLAB.minThickness, ...blocks.map((block) => block.height + padY * 2))),
    cell = evenCeil(Math.max(0, ...layers.flatMap((layer) => layer.components.map((block) => block.width))) + padX * 2),
    inset = (layer) => SLAB.setback * layer.level,
    width = evenCeil(Math.max(...layers.map((layer) => Math.max(1, layer.components.length) * cell + inset(layer) * 2))),
    depth = evenCeil(Math.max(...layers.map((layer) => layer.label.width + padX * 2 + inset(layer) * 2))),
    slabs = layers.map((layer) => {
      const at = [inset(layer), inset(layer), layer.level * thickness],
        size = [width - inset(layer) * 2, depth - inset(layer) * 2, thickness];
      return { ...layer, at, size };
    }),
    unit = { unitX: 1, unitZ: 1 },
    base = slabs[slabs.length - 1],
    draft = isometricProjection({ x: 0, y: 0, ...unit }),
    points = [
      ...slabs.flatMap((slab) => Object.values(boxFaces(draft, slab.at, slab.size)).flat()),
      ...contactShadow(draft, footprint(base), 0, SLAB.contactSpread),
    ],
    minX = Math.min(...points.map(([x]) => x)),
    minY = Math.min(...points.map(([, y]) => y)),
    maxX = Math.max(...points.map(([x]) => x)),
    maxY = Math.max(...points.map(([, y]) => y)),
    project = isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unit });
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    slabs: slabs.map((slab, index) => placeSlab(slab, project, slabs[index - 1])),
    contact: contactShadow(project, footprint(base), 0, SLAB.contactSpread),
    geometry,
  };
}

// A slab's faces, the seams between its component blocks, and where its label and components sit on their faces.
function placeSlab(slab, project, above) {
  const [u0, v0, z0] = slab.at,
    [du, dv, dz] = slab.size,
    u1 = u0 + du,
    v1 = v0 + dv,
    top = z0 + dz,
    blocks = Math.max(1, slab.components.length),
    pitch = du / blocks,
    ledgeBack = above ? above.at[1] + above.size[1] : v0,
    seams = Array.from({ length: blocks - 1 }, (_, index) => {
      const u = u0 + pitch * (index + 1);
      return [project([u, v1, z0]), project([u, v1, top]), project([u, ledgeBack, top])];
    });
  return {
    faces: boxFaces(project, slab.at, slab.size),
    seams,
    front: uprightFaceTransform(project, [u0, v1, top], [1, 0]),
    end: uprightFaceTransform(project, [u1, v1, top], [0, -1]),
    label: { textLines: slab.label, x: roundCoordinate(dv / 2), y: roundCoordinate((dz - slab.label.height) / 2) },
    components: slab.components.map((textLines, index) => ({
      textLines,
      x: roundCoordinate(pitch * (index + 0.5)),
      y: roundCoordinate((dz - textLines.height) / 2),
    })),
  };
}

// A layer's label in the strongest ink its end cap's card theme gives.
function LayerLabel(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}

export function SlabStackBody({ layout, options }) {
  const theme = useTheme(),
    colors = itemColors(layout.slabs.length, { colors: "palette", palette: options.palette || theme.colors.palette }),
    paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      <SolidShadow kind="contact" points={layout.contact} />
      {layout.slabs
        .map((slab, index) => ({ slab, color: mixHex(colors[index], theme.colors.surface, SLAB.tint) }))
        .reverse()
        .map(({ slab, color }, index) => (
          <g key={index}>
            <StyleSolid
              faces={slab.faces}
              color={color}
              treatment={paint}
              labels={{
                left: (
                  <g transform={slab.front}>
                    {slab.components.map((component, componentIndex) => (
                      <TextLines key={componentIndex} textLines={component.textLines} x={component.x} y={component.y} anchor="middle" />
                    ))}
                  </g>
                ),
                right: (
                  <g transform={slab.end}>
                    <LayerLabel textLines={slab.label.textLines} x={slab.label.x} y={slab.label.y} />
                  </g>
                ),
              }}
            />
            {slab.seams.map(([bottom, edge, back], seamIndex) => (
              <g key={seamIndex}>
                <Connector x1={bottom[0]} y1={bottom[1]} x2={edge[0]} y2={edge[1]} color={theme.colors.surface} lineWidth={SLAB.seam} />
                <Connector x1={edge[0]} y1={edge[1]} x2={back[0]} y2={back[1]} color={theme.colors.surface} lineWidth={SLAB.seam} />
              </g>
            ))}
          </g>
        ))}
    </g>
  );
}
