import React from "react";
import {
  SolidShadow, StableIcon, StyleShape, TYPE_SCALE, TextLines, TitleBlock, evenCeil, measureLines, mixHex, offsetBand, roundCoordinate, scopedId, seriesColors,
  styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The view: an oblique projection, so front-facing planes keep their true shape and every panel's text stays upright and
// undistorted, while a unit of depth recedes DEPTH.x page pixels to the right and DEPTH.y up.
const DEPTH = Object.freeze({ x: 0.45, y: 0.54 });
// The strip's rolls: every roll is a half-cylinder of radius px with upright generators, sampled samples times on each
// side of its silhouette. A panel's right edge rolls back into a run of the paper's back backRun radii long, which rolls
// again onto the next panel, so each panel stands four radii deeper, and so higher on the page, than the one before.
const ROLL = Object.freeze({ radius: 26, samples: 16, backRun: 3 });
// How far an outer roll surface tucks under the flat run painted over its join, so no hairline of ground shows there.
const SEAM = 1;
// A step panel's content: the wrap width before typography scales it, the number row's icon and its gap from the number,
// and the gap between the number row and the title block.
const PANEL = Object.freeze({ textWidth: 124, iconSize: 28, iconGap: 12, headGap: 6 });
// The outcome panel: its icon above its title block, and its arrowhead tip as long as tip times the strip's height.
const OUTCOME = Object.freeze({ iconSize: 36, gap: 8, tip: 0.42 });
// The one light over the paper, from the front and the left, as horizontal [x, toward the viewer] components, since every
// surface of the strip is upright. A surface turned from the panels' facing darkens toward the strong ink by darken per
// unit of light it loses and lightens toward the surface by lighten per unit it gains; the inside of a curl darkens a
// further occlusion toward its fold. No surface is mixed past most.
const LIGHT = Object.freeze({ direction: [-0.5, 1], darken: 0.26, lighten: 2.4, occlusion: 0.3, most: 0.62 });
// The lit rim along the top of every roll's outer surface.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
// How far the floor's contact shadow reaches past the strip's footprint, in depth units.
const CONTACT_SPREAD = 9;
// Ink clearance at the body's outer edges.
const EDGE = 2;

const LIGHT_UNIT = LIGHT.direction.map((component) => component / Math.hypot(...LIGHT.direction));
// How far right of its join a roll reaches on the page: its silhouette, where its surface turns edge-on to the viewer.
const ROLL_REACH = ROLL.radius * (DEPTH.x + Math.hypot(1, DEPTH.x));
const SILHOUETTE = Math.atan(1 / DEPTH.x);

const project = (x, height, depth) => [roundCoordinate(x + depth * DEPTH.x), roundCoordinate(-height - depth * DEPTH.y)];
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

// One half-cylinder roll of the strip, from the nearer run it leaves at angle 0 (at plan x and depth) to the run two radii
// deeper it meets at angle π. side 1 rolls out to the right (a panel's right edge turning back), -1 to the left (the back
// run turning onto the next panel). Each visible region is an outline on the page plus its samples' page x, the normal of
// the surface the viewer sees there, and how deep in the curl it lies: the outer surface up to the silhouette, then the
// inner surface seen through the roll's open top.
function rollGeometry({ x, depth, side, height }) {
  const r = ROLL.radius, split = side > 0 ? Math.PI - SILHOUETTE : SILHOUETTE;
  const plan = (angle) => [x + side * r * Math.sin(angle), depth + r - r * Math.cos(angle)];
  const angles = (from, to) => Array.from({ length: ROLL.samples + 1 }, (_, index) => from + ((to - from) * index) / ROLL.samples);
  const region = (list, outer) => {
    const at = (level) => list.map((angle) => {
      const [planX, planDepth] = plan(angle);
      return project(planX, level, planDepth);
    });
    const top = at(height), bottom = at(0);
    const outline = [...top, ...[...bottom].reverse()];
    const tuck = -side * SEAM;
    return {
      points: outer ? [[top[0][0] + tuck, top[0][1]], ...outline, [bottom[0][0] + tuck, bottom[0][1]]] : outline,
      top,
      samples: list.map((angle, index) => {
        const normal = [side * Math.sin(angle), Math.cos(angle)];
        return { x: top[index][0], normal: outer ? normal : normal.map((value) => -value), occlusion: outer ? 0 : Math.sin(angle) };
      }),
    };
  };
  return {
    outer: region(angles(0, split), true),
    inner: region(angles(split, Math.PI), false),
    plan: angles(0, Math.PI).map((angle) => plan(angle).map(roundCoordinate)),
  };
}

function measureContent(steps, outcome, measureText, options) {
  const geometry = styleGeometry(options), typography = styleText(options);
  const wrap = (item) => wrapTitleBlock({ title: item.title, description: item.description }, {
    maxWidth: PANEL.textWidth * geometry.textScale, wordCap: Infinity, measureText, style: { title: typography.title, description: typography.description },
  });
  const blocks = steps.map((step, index) => {
    const number = measureLines([String(index + 1).padStart(2, "0")], { style: TYPE_SCALE.display, measureText });
    const text = wrap(step), head = Math.max(number.height, PANEL.iconSize);
    return { number, text, head, width: Math.max(text.width, number.width + PANEL.iconGap + PANEL.iconSize), height: head + PANEL.headGap + text.height };
  });
  const text = wrap(outcome);
  return {
    pad: geometry.padding,
    blocks,
    stepWidth: Math.max(...blocks.map((block) => block.width)),
    outcome: { text, width: Math.max(text.width, OUTCOME.iconSize), height: OUTCOME.iconSize + OUTCOME.gap + text.height },
  };
}

export function layoutRolledPaperAscent({ steps, outcome }, measureText, options) {
  const content = measureContent(steps, outcome, measureText, options);
  const { pad } = content, r = ROLL.radius, count = steps.length + 1;
  const height = evenCeil(Math.max(...content.blocks.map((block) => block.height), content.outcome.height) + pad * 2);

  // The front runs in plan: each panel's content starts pad clear of the previous roll's silhouette, so the panel is as
  // wide as its content wherever the nearer strip leaves it in view, and its hidden part reaches back to the curl.
  const runs = [];
  for (let index = 0; index < count; index++) {
    const depth = index * 4 * r, contentWidth = index < steps.length ? content.stepWidth : content.outcome.width;
    if (index === 0) {
      const firstWidth = Math.max(contentWidth + pad * 2, (ROLL.backRun + 1) * r + EDGE);
      runs.push({ left: 0, right: firstWidth, depth, contentLeft: pad });
      continue;
    }
    const previous = runs[index - 1];
    const contentLeft = previous.right + previous.depth * DEPTH.x + ROLL_REACH + pad;
    const left = previous.right - ROLL.backRun * r;
    if (left - r <= previous.left) throw new Error("The rolled strip's curl would pass the left end of the panel in front of it");
    runs.push({ left, right: contentLeft + contentWidth + pad - depth * DEPTH.x, depth, contentLeft });
  }

  const panels = runs.map((run, index) => {
    const [left, top] = project(run.left, height, run.depth), [right, bottom] = project(run.right, 0, run.depth);
    const tip = index === count - 1 ? [[roundCoordinate(right + height * OUTCOME.tip), roundCoordinate((top + bottom) / 2)]] : [];
    return { points: [[left, top], [right, top], ...tip, [right, bottom], [left, bottom]], top, contentLeft: roundCoordinate(run.contentLeft) };
  });

  const joins = runs.slice(0, -1).map((run, index) => {
    const next = runs[index + 1], back = run.depth + 2 * r;
    return {
      out: rollGeometry({ x: run.right, depth: run.depth, side: 1, height }),
      back: [project(next.left, height, back), project(run.right, height, back), project(run.right, 0, back), project(next.left, 0, back)],
      into: rollGeometry({ x: next.left, depth: back, side: -1, height }),
    };
  });

  const footprint = [[-CONTACT_SPREAD, 0]];
  runs.forEach((run, index) => {
    footprint.push([run.left, run.depth], [run.right, run.depth]);
    if (joins[index]) footprint.push(...joins[index].out.plan, ...joins[index].into.plan);
  });
  footprint.push([runs.at(-1).right + CONTACT_SPREAD, runs.at(-1).depth]);
  const centerline = footprint.map((point) => point.map(roundCoordinate)).filter((point, index, all) => !index || point[0] !== all[index - 1][0] || point[1] !== all[index - 1][1]);
  const shadow = offsetBand(centerline, CONTACT_SPREAD).points.map(([x, depth]) => project(x, 0, depth));

  const items = [
    ...content.blocks.map((block, index) => {
      const x = panels[index].contentLeft, y = panels[index].top + pad;
      return {
        number: { lines: block.number, x, y: roundCoordinate(y + (block.head - block.number.height) / 2) },
        icon: { x: roundCoordinate(x + content.stepWidth - PANEL.iconSize), y: roundCoordinate(y + (block.head - PANEL.iconSize) / 2), size: PANEL.iconSize },
        text: { block: block.text, x, y: roundCoordinate(y + block.head + PANEL.headGap) },
      };
    }),
    (() => {
      const panel = panels.at(-1), y = roundCoordinate(panel.top + (height - content.outcome.height) / 2);
      return {
        icon: { x: panel.contentLeft, y, size: OUTCOME.iconSize },
        text: { block: content.outcome.text, x: panel.contentLeft, y: y + OUTCOME.iconSize + OUTCOME.gap },
      };
    })(),
  ];

  const points = [
    ...shadow, ...panels.flatMap((panel) => panel.points),
    ...joins.flatMap((join) => [...join.back, ...[join.out, join.into].flatMap((roll) => [...roll.outer.points, ...roll.inner.points])]),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  return {
    width: evenCeil(maxX - minX + EDGE * 2),
    height: evenCeil(maxY - minY + EDGE * 2),
    origin: [roundCoordinate(EDGE - minX), roundCoordinate(EDGE - minY)],
    shadow, panels, joins, items,
  };
}

// The color the viewer sees on a surface with this normal under the shared light: the base where it faces the viewer like
// a panel, lighter where it turns toward the light, darker where it turns away, and darker still deep inside a curl.
function rollTone(base, { normal, occlusion }, { light, dark }) {
  const change = normal[0] * LIGHT_UNIT[0] + normal[1] * LIGHT_UNIT[1] - LIGHT_UNIT[1];
  const lifted = change > 0 ? mixHex(base, light, Math.min(LIGHT.most, change * LIGHT.lighten)) : base;
  return mixHex(lifted, dark, Math.min(LIGHT.most, Math.max(0, -change) * LIGHT.darken + occlusion * LIGHT.occlusion));
}

// One visible region of a roll, shaded across its width by the normal at each sample. Dark appearance leaves out solids'
// gradients, so there the region takes the tone at its middle.
function RollRegion({ region, base, rim }) {
  const theme = useTheme(), { colors } = theme, lit = theme.mode !== "dark";
  const tones = { light: lit ? colors.surface : colors.strong, dark: lit ? colors.strong : colors.surface };
  const colorsAt = region.samples.map((sample) => rollTone(base, sample, tones));
  if (!lit) return <polygon points={toPoints(region.points)} fill={colorsAt[Math.floor(colorsAt.length / 2)]} />;
  const first = region.samples[0].x, last = region.samples.at(-1).x;
  let reached = 0;
  const stops = region.samples.map((sample, index) => {
    reached = Math.max(reached, Number(((sample.x - first) / (last - first)).toFixed(4)));
    return [reached, colorsAt[index]];
  });
  const id = scopedId("rolled-paper-roll", [first, last, region.top[0][1], stops.map((stop) => stop.join(":")).join(" ")]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={first} y1="0" x2={last} y2="0">
        {stops.map(([offset, color], index) => <stop key={index} offset={offset} stopColor={color} />)}
      </linearGradient>
    </defs>
    <polygon points={toPoints(region.points)} fill={`url(#${id})`} />
    {rim && <polyline points={toPoints(region.top)} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />}
  </g>;
}

// Content on a panel reads its ink inside the panel's own contrast context.
function StepContent({ item, step }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={item.number.lines} x={item.number.x} y={item.number.y} textColor={colors.strong} />
    <StableIcon icon={step.icon} x={item.icon.x} y={item.icon.y} size={item.icon.size} color={colors.strong} />
    <TitleBlock titleBlock={item.text.block} x={item.text.x} y={item.text.y} textColor={colors.strong} mutedColor={colors.body} />
  </g>;
}

function OutcomeContent({ item, outcome }) {
  const { colors } = useTheme();
  return <g>
    <StableIcon icon={outcome.icon} x={item.icon.x} y={item.icon.y} size={item.icon.size} color={colors.strong} />
    <TitleBlock titleBlock={item.text.block} x={item.text.x} y={item.text.y} textColor={colors.strong} mutedColor={colors.body} />
  </g>;
}

export function RolledPaperAscentBody({ layout, steps, outcome, options }) {
  const theme = useTheme(), { colors } = theme;
  const fronts = seriesColors(layout.panels.length, { palette: options.palette || colors.palette, theme });
  const back = colors.rule;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const panel = (index) => (
    <StyleShape key={`panel-${index}`} points={layout.panels[index].points} color={fronts[index]} treatment={paint} radius={0}>
      {index < steps.length
        ? <StepContent item={layout.items[index]} step={steps[index]} />
        : <OutcomeContent item={layout.items[index]} outcome={outcome} />}
    </StyleShape>
  );
  // Back to front: the deepest panel first, then each join's rolls and back run before the nearer panel that covers them.
  const parts = [panel(layout.panels.length - 1)];
  for (let index = layout.joins.length - 1; index >= 0; index--) {
    const join = layout.joins[index];
    parts.push(
      <g key={`join-${index}`}>
        <RollRegion region={join.into.inner} base={fronts[index + 1]} />
        <RollRegion region={join.into.outer} base={back} rim />
        <polygon points={toPoints(join.back)} fill={back} />
        <RollRegion region={join.out.inner} base={back} />
        <RollRegion region={join.out.outer} base={fronts[index]} rim />
      </g>,
      panel(index),
    );
  }
  return <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
    <SolidShadow kind="contact" points={layout.shadow} />
    {parts}
  </g>;
}
