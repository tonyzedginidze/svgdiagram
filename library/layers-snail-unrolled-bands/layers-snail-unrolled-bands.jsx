import React from "react";
import {
  Badge, SOLID_FACE_RADIUS, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextLines, badgeDimensions, evenCeil, extrudedWalls, measureLines, mixHex,
  offsetBand, pointOnCircle, prismFaceFills, rampColors, roundCoordinate, styleGeometry, styleText, useTheme,
} from "svgdiagram-ai/kit";

// Every band is a strip of material lying on the floor: width is its narrowest across (grown to hold the title line with
// textPad above and below), gap the floor left between neighbours, depth the thickness its down-facing edges show
// (kept under gap so a wall never reaches the next band), coreHole the radius left open inside the core band. Each band
// starts at 3 o'clock (startAngle, clockwise from 12) and winds counterclockwise three quarters round to 6 o'clock,
// sampled every sampleStep degrees, where it leaves tangentially as its lane.
const BAND = Object.freeze({ width: 36, textPad: 8, gap: 6, depth: 4, coreHole: 10, startAngle: 90, endAngle: -180, sampleStep: 3 });
// The one-hue ramp, as the surface share mixed into the accent: the outer band faintest, the core deepest.
const RAMP = Object.freeze({ faintest: 0.8 });
// How much the walls darken their band, toward the theme's shading role.
const WALL = Object.freeze({ shade: 0.24 });
// Each lane keeps its title and description on one line, separated by a gap between the measured columns.
const LANE = Object.freeze({ inset: 14, columnGap: 14 });
// The numbered tab past each lane's crease, folded up off the floor and turned away from the light, so a shade darker than its
// lane: its projected width, how far its far edge rises on
// the page, and the clearance its crease keeps right of the coil's outer edge.
const TAB = Object.freeze({ width: 40, rise: 9, clearance: 12 });
// Icon badges sit where every band crosses one spoke, in the coil's lower left.
const SPOKE = Object.freeze({ badge: "sm", angle: 225, margin: 4 });
const PANEL = Object.freeze({ padding: 24 });

const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

export function layoutSnail({ levels }, measureText, options) {
  const titleStyle = styleText(options).title;
  const descriptionStyle = TYPE_SCALE.small;
  const badge = badgeDimensions(SPOKE.badge).badgeSize;
  const texts = levels.map((level, index) => ({
    title: measureLines([level.title], { style: titleStyle, measureText }),
    description: level.description && measureLines([level.description], { style: descriptionStyle, measureText }),
    number: measureLines([String(index + 1)], { style: TYPE_SCALE.smallStrong, measureText }),
  }));
  const width = evenCeil(Math.max(BAND.width, titleStyle.lineSpacing + BAND.textPad * 2, badge + SPOKE.margin * 2));
  const half = width / 2;
  const pitch = width + BAND.gap;
  const radii = levels.map((_, index) => BAND.coreHole + half + pitch * index);
  const outer = radii.at(-1) + half;
  const cx = PANEL.padding + outer;
  const cy = PANEL.padding + outer;

  const titleColumn = Math.max(...texts.map((text) => text.title.width));
  const descriptionColumn = Math.max(0, ...texts.map((text) => text.description?.width ?? 0));
  const titleX = roundCoordinate(cx + LANE.inset);
  const descriptionX = roundCoordinate(titleX + titleColumn + LANE.columnGap);
  const textEnd = descriptionColumn ? descriptionX + descriptionColumn : titleX + titleColumn;
  const crease = evenCeil(Math.max(textEnd + LANE.inset, cx + outer + TAB.clearance));
  const slope = TAB.rise / TAB.width;
  const tabEnd = crease + TAB.width;

  const bands = levels.map((level, index) => {
    const radius = radii[index];
    const laneY = cy + radius;
    const top = laneY - half;
    const bottom = laneY + half;
    const centerline = [];
    for (let angle = BAND.startAngle; angle > BAND.endAngle; angle -= BAND.sampleStep) centerline.push(pointOnCircle({ cx, cy, radius, angle }));
    centerline.push([roundCoordinate(cx), roundCoordinate(laneY)], [crease, roundCoordinate(laneY)]);
    const outline = offsetBand(centerline, half).points;
    const walls = extrudedWalls(outline, [0, BAND.depth]).map((wall) => wall.points);
    const [badgeX, badgeY] = pointOnCircle({ cx, cy, radius, angle: SPOKE.angle });
    const raised = (x, y) => [roundCoordinate(x), roundCoordinate(y - slope * (x - crease))];
    const tab = {
      face: [raised(crease, top), raised(tabEnd, top), raised(tabEnd, bottom), raised(crease, bottom)],
      wall: [raised(crease, bottom), raised(tabEnd, bottom), raised(tabEnd, bottom + BAND.depth), raised(crease, bottom + BAND.depth)],
      shadow: [[crease, roundCoordinate(top + BAND.depth)], [tabEnd, roundCoordinate(top + BAND.depth)], [tabEnd, roundCoordinate(bottom + BAND.depth)], [crease, roundCoordinate(bottom + BAND.depth)]],
      shear: `matrix(1 ${roundCoordinate(-slope)} 0 1 0 ${roundCoordinate(slope * crease)})`,
      numberX: roundCoordinate(crease + TAB.width / 2),
      numberY: roundCoordinate(laneY - texts[index].number.height / 2),
      number: texts[index].number,
    };
    return {
      index, icon: level.icon, outline, walls, tab,
      badge: { x: roundCoordinate(badgeX - badge / 2), y: roundCoordinate(badgeY - badge / 2) },
      title: { block: texts[index].title, x: titleX, y: roundCoordinate(laneY - texts[index].title.height / 2) },
      description: texts[index].description && { block: texts[index].description, x: descriptionX, y: roundCoordinate(laneY - texts[index].description.height / 2) },
    };
  });

  return {
    width: evenCeil(tabEnd + PANEL.padding),
    height: evenCeil(cy + outer + BAND.depth + PANEL.padding),
    bands,
  };
}

// Lane text reads its colors inside the band's own contrast context.
function LaneText({ title, description }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={title.block} x={title.x} y={title.y} textColor={colors.strong} />
    {description && <TextLines textLines={description.block} x={description.x} y={description.y} textColor={colors.body} />}
  </g>;
}

export function SnailBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const fills = rampColors(accent, layout.bands.length, { faintest: RAMP.faintest, theme }).reverse();
  const shading = theme.mode === "dark" ? colors.surface : colors.strong;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.bands.map((band) => {
      const fill = fills[band.index];
      const wall = mixHex(fill, shading, WALL.shade);
      return <g key={band.index}>
        {band.walls.map((points, index) => <polygon key={index} points={toPoints(points)} fill={wall} />)}
        <StyleShape points={band.outline} color={fill} treatment={paint} radius={SOLID_FACE_RADIUS}>
          <LaneText title={band.title} description={band.description} />
        </StyleShape>
        <SolidShadow kind="contact" points={band.tab.shadow} />
        <polygon points={toPoints(band.tab.wall)} fill={wall} />
        <StyleShape points={band.tab.face} color={prismFaceFills(fill, theme).right} treatment={paint} radius={SOLID_FACE_RADIUS}>
          <g transform={band.tab.shear}>
            <TextLines textLines={band.tab.number} x={band.tab.numberX} y={band.tab.numberY} anchor="middle" />
          </g>
        </StyleShape>
      </g>;
    })}
    {layout.bands.map((band) => <Badge key={band.index} icon={band.icon} size={SPOKE.badge} x={band.badge.x} y={band.badge.y} color={accent} />)}
  </g>;
}
