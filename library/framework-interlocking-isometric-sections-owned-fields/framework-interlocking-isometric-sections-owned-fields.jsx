import React from "react";
import {
  TitleBlock,
  TextLines,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  SolidShadow,
  StyleSolid,
  styleGeometry,
  useTheme,
  itemColors,
  mixHex,
  boxFaces,
  contactShadow,
  isometricPaintOrder,
  isometricProjection,
} from "svgdiagram-ai/kit";
const ASSEMBLY = Object.freeze({ margin: 18, cellX: 130, cellY: 75 });
// How far the contact band under the assembly reaches past its footprint, in cells.
const CONTACT_SPREAD = 0.02;
// How far each group's palette color is mixed toward the card surface: a pastel deep enough that its faces separate.
const GROUP_TINT = 0.62;
export function layoutDiagram(p, measureText) {
  const roles = ["upper-a", "upper-b", "lower-a", "lower-b"],
    groups = roles.map((id) => {
      const g = p.groups.find((g) => g.id === id);
      return {
        ...g,
        text: wrapTitleBlock(
          { title: g.name, description: g.description },
          {
            maxWidth: 96,
            wordCap: 26 * TYPE_SCALE.smallStrong.size,
            measureText,
            style: {
              title: TYPE_SCALE.smallStrong,
              description: TYPE_SCALE.small,
              gap: 6,
            },
          },
        ),
      };
    }),
    textWidth = Math.max(...groups.map((g) => g.text.width)),
    textHeight = Math.max(...groups.map((g) => g.text.height)),
    cellX = Math.max(ASSEMBLY.cellX, textWidth + 30),
    cellY = Math.max(ASSEMBLY.cellY, textHeight / 2 + textWidth / 2 + 18),
    cellZ = Math.max(130, textHeight + (textWidth * cellY) / cellX + 24),
    cx = ASSEMBLY.margin + cellX * 2,
    top = ASSEMBLY.margin + cellZ * 2,
    width = cellX * 4 + ASSEMBLY.margin * 2,
    note = wrapLines(p.footnote, {
      maxWidth: width - 36,
      wordCap: width - 36,
      style: TYPE_SCALE.small,
      measureText,
    }),
    bottom = top + cellY * 4;
  const project = isometricProjection({ x: cx, y: top, unitX: cellX, unitY: cellY, unitZ: cellZ });
  // Each group owns one block of the 2 x 2 x 2 assembly and is labelled on the face of it that stays in view.
  const blocks = isometricPaintOrder([
    { group: 0, at: [0, 0, 1], size: [1, 2, 1], face: "top", label: [0.5, 1, 2] },
    { group: 1, at: [1, 0, 1], size: [1, 2, 1], face: "top", label: [1.5, 1, 2] },
    { group: 2, at: [0, 0, 0], size: [2, 1, 1], face: "right", label: [2, 0.5, 0.5] },
    { group: 3, at: [0, 1, 0], size: [2, 1, 1], face: "left", label: [1, 2, 0.5] },
  ]).map((block) => ({ ...block, faces: boxFaces(project, block.at, block.size), label: project(block.label) }));
  const footprint = [[0, 0], [2, 0], [2, 2], [0, 2]];
  return {
    groups,
    blocks,
    contact: contactShadow(project, footprint, 0, CONTACT_SPREAD),
    note,
    noteY: bottom + 24,
    width,
    height: bottom + 24 + note.height + 18,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(4, {
      colors: "palette",
      palette: theme.colors.palette,
    }),
    treatment = { ...styleGeometry({}), options: { cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      <SolidShadow kind="contact" points={l.contact} />
      {l.blocks.map((block) => {
        const text = l.groups[block.group].text;
        return (
          <StyleSolid
            key={block.group}
            faces={block.faces}
            color={mixHex(colors[block.group], theme.colors.surface, GROUP_TINT)}
            treatment={treatment}
            labels={{
              [block.face]: (
                <TitleBlock
                  titleBlock={text}
                  x={block.label[0]}
                  y={block.label[1] - text.height / 2}
                  anchor="middle"
                />
              ),
            }}
          />
        );
      })}
      <TextLines
        textLines={l.note}
        x={l.width / 2}
        y={l.noteY}
        anchor="middle"
        textColor={theme.colors.muted}
      />
    </g>
  );
}
