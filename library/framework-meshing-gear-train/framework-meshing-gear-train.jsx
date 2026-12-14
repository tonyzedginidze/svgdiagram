import React from "react";
import {
  BADGE_SIZES, Badge, Connector, TYPE_SCALE, TextFitError, TextLines, TitleBlock, evenCeil, itemColors, mixHex, pointOnCircle, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Every gear shares one module (pitch diameter per tooth, px) so any pair meshes. Teeth are involute at a 20 degree
// pressure angle with a standard addendum and dedendum (in modules); thickness is the share of the pitch a tooth takes
// at the pitch circle, leaving a little backlash; flank is how many points sample each involute flank.
const GEAR = Object.freeze({ module: 7, pressure: 20, addendum: 1, dedendum: 1.25, thickness: 0.94, flank: 5, depth: 6, outline: 1 });
// Each driver has teeth teeth; its boss holds a badge of badge size inside a ring of collar px; the raised rim is rim
// px wide inside the tooth root.
const DRIVER = Object.freeze({ teeth: 15, badge: "lg", collar: 6, rim: 7 });
// The hub's collar holds its badge, gap px above its title wrapped to text px; pad keeps the block off the collar's
// edge, ring is the boss ring around the collar, web the recessed band holding holes lightening holes of hole radius,
// rim the raised band inside the tooth root, and minTeeth the hub's smallest tooth count.
const HUB = Object.freeze({ badge: "lg", gap: 6, text: 116, pad: 10, ring: 7, web: 22, holes: 6, hole: 7, rim: 8, minTeeth: 30 });
// Drivers on one side spread across spread degrees around the horizontal; clearance is the least gap between two
// drivers' tooth tips, so drivers never touch each other.
const RING = Object.freeze({ spread: { 1: 0, 2: 60, 3: 120 }, clearance: 14 });
// Driver faces mix their accent lighten of the way toward the theme's surface, so the hub in the full accent leads.
const DRIVER_FACE = Object.freeze({ lighten: 0.3 });
// Labels sit in a column text px wide, at least leader px past the farthest driver on their side, separated by rowGap.
const LABEL = Object.freeze({ text: 196, leader: 30, inset: 8, tipGap: 5, rowGap: 14, margin: styleGeometry({ spacing: "compact" }).padding });

const RADIANS = Math.PI / 180;
const involute = (angle) => Math.tan(angle) - angle;

// The radii of a gear of teeth teeth on the shared module.
function gearRadii(teeth) {
  const pitch = (teeth * GEAR.module) / 2;
  return { teeth, pitch, base: pitch * Math.cos(GEAR.pressure * RADIANS), tip: pitch + GEAR.addendum * GEAR.module, root: pitch - GEAR.dedendum * GEAR.module };
}

// The closed outline of a gear centered at cx, cy with a tooth centered at phase degrees clockwise from 12 o'clock: each
// tooth rises from the root circle along an involute flank, crosses the tip circle and returns along the mirrored flank.
function gearPath({ cx, cy, phase, radii }) {
  const { teeth, pitch, base, tip, root } = radii;
  const halfAtPitch = (Math.PI / teeth / 2) * GEAR.thickness + involute(GEAR.pressure * RADIANS);
  const halfAt = (radius) => halfAtPitch - involute(Math.acos(Math.min(1, base / radius)));
  const start = Math.max(base, root);
  const flank = Array.from({ length: GEAR.flank + 1 }, (_, index) => start + ((tip - start) * index) / GEAR.flank);
  const point = (radius, angle) => {
    const [x, y] = pointOnCircle({ cx, cy, radius, angle: angle / RADIANS });
    return `${roundCoordinate(x)} ${roundCoordinate(y)}`;
  };
  const step = (2 * Math.PI) / teeth;
  if (!(halfAt(tip) > 0) || !(pitch > 0)) throw new Error("A gear needs teeth with a positive tip land");
  let d = "";
  for (let index = 0; index < teeth; index += 1) {
    const center = phase * RADIANS + index * step;
    const rise = [[root, center - halfAt(start)], ...flank.map((radius) => [radius, center - halfAt(radius)])];
    const fall = [...flank].reverse().map((radius) => [radius, center + halfAt(radius)]).concat([[root, center + halfAt(start)]]);
    d += `${index ? "L" : "M"}${point(...rise[0])}`;
    d += rise.slice(1).map(([radius, angle]) => `L${point(radius, angle)}`).join("");
    d += `A${roundCoordinate(tip)} ${roundCoordinate(tip)} 0 0 1 ${point(...fall[0])}`;
    d += fall.slice(1).map(([radius, angle]) => `L${point(radius, angle)}`).join("");
    d += `A${roundCoordinate(root)} ${roundCoordinate(root)} 0 0 1 ${point(root, center + step - halfAt(start))}`;
  }
  return `${d}Z`;
}

// The driver's phase that puts a tooth gap exactly where the hub's nearest tooth enters at the contact angle: the hub
// tooth sits an arc s clockwise of the contact, and on the driver's side the same arc runs counterclockwise.
function meshPhase(angle, hub, driver) {
  const hubPitch = 360 / hub.teeth, driverPitch = 360 / driver.teeth;
  const offset = Math.round(angle / hubPitch) * hubPitch - angle;
  return angle + 180 - (offset * hub.teeth) / driver.teeth + driverPitch / 2;
}

// Angles of count drivers on one side (side 1 right, -1 left), listed top to bottom.
function sideAngles(count, side) {
  const spread = RING.spread[count];
  const angles = Array.from({ length: count }, (_, index) => 90 - spread / 2 + (count > 1 ? (spread * index) / (count - 1) : 0));
  return side > 0 ? angles : angles.map((angle) => 360 - angle);
}

export function layoutGearTrain({ hub, satellites }, measureText, options) {
  const style = styleText(options);
  const hubBadge = BADGE_SIZES[HUB.badge].badgeSize, driverBadge = BADGE_SIZES[DRIVER.badge].badgeSize;
  const hubTitle = wrapLines(hub.title, { style: style.title, maxWidth: HUB.text, wordCap: Infinity, measureText });
  const hubBlock = { width: Math.max(hubBadge, hubTitle.width), height: hubBadge + HUB.gap + hubTitle.height };
  const collar = evenCeil(Math.hypot(hubBlock.width / 2, hubBlock.height / 2) + HUB.pad);
  const hubTeeth = Math.max(HUB.minTeeth, Math.ceil((2 * (collar + HUB.ring + HUB.web + HUB.rim + GEAR.dedendum * GEAR.module)) / GEAR.module));
  const hubRadii = gearRadii(hubTeeth), driverRadii = gearRadii(DRIVER.teeth);
  const distance = hubRadii.pitch + driverRadii.pitch;

  const leftCount = Math.ceil(satellites.length / 2);
  const sides = [{ side: -1, members: satellites.slice(0, leftCount).map((_, index) => index) }, { side: 1, members: satellites.slice(leftCount).map((_, index) => leftCount + index) }];
  const blocks = satellites.map((satellite) => wrapTitleBlock(satellite, {
    maxWidth: LABEL.text, wordCap: Infinity, measureText, style: { title: style.title, description: TYPE_SCALE.small, gap: 3 },
  }));
  const drivers = sides.flatMap(({ side, members }) => {
    const angles = sideAngles(members.length, side);
    return members.map((index, order) => {
      const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: distance, angle: angles[order] });
      return { index, side, angle: angles[order], x, y, phase: meshPhase(angles[order], hubRadii, driverRadii), block: blocks[index], icon: satellites[index].icon };
    });
  });
  const ordered = [...drivers].sort((a, b) => a.angle - b.angle);
  ordered.forEach((driver, index) => {
    const next = ordered[(index + 1) % ordered.length];
    if (Math.hypot(driver.x - next.x, driver.y - next.y) < 2 * driverRadii.tip + RING.clearance) throw new Error("Driver gears must stand clear of each other");
  });

  const columns = sides.map(({ side, members }) => {
    const reach = Math.max(...members.map((index) => {
      const driver = drivers.find((entry) => entry.index === index);
      return side * driver.x + driverRadii.tip;
    }));
    return { side, x: side * (reach + LABEL.leader) };
  });
  const labels = drivers.map((driver) => {
    const column = columns.find((entry) => entry.side === driver.side);
    const top = driver.y - driver.block.height / 2;
    return {
      ...driver,
      textX: column.x, top, anchor: driver.side > 0 ? "start" : "end",
      leader: { x1: column.x - driver.side * LABEL.inset, x2: driver.x + driver.side * (driverRadii.tip + LABEL.tipGap), y: driver.y },
      left: driver.side > 0 ? column.x : column.x - driver.block.width, right: driver.side > 0 ? column.x + driver.block.width : column.x,
    };
  });
  sides.forEach(({ members }) => members.slice(1).forEach((index, order) => {
    const above = labels.find((label) => label.index === members[order]), below = labels.find((label) => label.index === index);
    if (above.top + above.block.height + LABEL.rowGap > below.top) throw new TextFitError(`Driver descriptions "${satellites[members[order]].title}" and "${satellites[index].title}" are too long to stack beside their gears`);
  }));

  const gearReach = (driver) => ({ left: driver.x - driverRadii.tip, right: driver.x + driverRadii.tip, top: driver.y - driverRadii.tip, bottom: driver.y + driverRadii.tip + GEAR.depth });
  const boxes = [
    { left: -hubRadii.tip, right: hubRadii.tip, top: -hubRadii.tip, bottom: hubRadii.tip + GEAR.depth },
    ...drivers.map(gearReach),
    ...labels.map((label) => ({ left: label.left, right: label.right, top: label.top, bottom: label.top + label.block.height })),
  ];
  const left = Math.min(...boxes.map((box) => box.left)), right = Math.max(...boxes.map((box) => box.right));
  const top = Math.min(...boxes.map((box) => box.top)), bottom = Math.max(...boxes.map((box) => box.bottom));
  const cx = roundCoordinate(LABEL.margin - left), cy = roundCoordinate(LABEL.margin - top);
  const at = (x, y) => [roundCoordinate(cx + x), roundCoordinate(cy + y)];

  const webOuter = hubRadii.root - HUB.rim, ringOuter = collar + HUB.ring;
  const holeRadius = (ringOuter + webOuter) / 2;
  return {
    width: evenCeil(right - left + LABEL.margin * 2),
    height: evenCeil(bottom - top + LABEL.margin * 2),
    hub: {
      cx, cy, outline: gearPath({ cx, cy, phase: 0, radii: hubRadii }), collar, ring: ringOuter, web: webOuter,
      holes: Array.from({ length: HUB.holes }, (_, index) => at(...pointOnCircle({ cx: 0, cy: 0, radius: holeRadius, angle: (360 / HUB.holes) * (index + 0.5) }))),
      badgeX: roundCoordinate(cx - hubBadge / 2), badgeY: roundCoordinate(cy - hubBlock.height / 2), title: hubTitle,
      titleY: roundCoordinate(cy - hubBlock.height / 2 + hubBadge + HUB.gap), icon: hub.icon,
    },
    drivers: labels.map((label) => {
      const [x, y] = at(label.x, label.y);
      return {
        index: label.index, x, y, icon: label.icon, block: label.block, anchor: label.anchor,
        outline: gearPath({ cx: x, cy: y, phase: label.phase, radii: driverRadii }),
        boss: driverBadge / 2 + DRIVER.collar, web: driverRadii.root - DRIVER.rim,
        badgeX: roundCoordinate(x - driverBadge / 2), badgeY: roundCoordinate(y - driverBadge / 2),
        textX: roundCoordinate(cx + label.textX), titleY: roundCoordinate(cy + label.top),
        leader: { x1: roundCoordinate(cx + label.leader.x1), x2: roundCoordinate(cx + label.leader.x2), y },
      };
    }),
  };
}

// Shades of a gear's tone toward the theme's darkest role, which on Dark is its surface.
function gearShade(tone, theme) {
  return (amount) => mixHex(tone, theme.mode === "dark" ? theme.colors.surface : theme.colors.strong, amount);
}

// A gear's thickness: its outline dropped by the depth in a shaded tone. Every gear's thickness is painted before any
// face, so a meshing neighbour's wall never lands on a face.
function GearWall({ outline, tone }) {
  const shade = gearShade(tone, useTheme());
  return <path d={outline} transform={`translate(0 ${GEAR.depth})`} fill={shade(0.34)} />;
}

// A gear's face: the toothed outline, a recessed web inside the raised rim, and the boss at the middle.
function GearFace({ outline, cx, cy, web, boss, tone, children }) {
  const shade = gearShade(tone, useTheme());
  return <g>
    <path d={outline} fill={tone} stroke={shade(0.22)} strokeWidth={GEAR.outline} strokeLinejoin="round" />
    <circle cx={cx} cy={cy} r={web} fill={shade(0.16)} />
    <circle cx={cx} cy={cy + 1.5} r={boss} fill={shade(0.3)} />
    <circle cx={cx} cy={cy} r={boss} fill={tone} stroke={shade(0.22)} strokeWidth={GEAR.outline} />
    {children?.(shade)}
  </g>;
}

export function GearTrainBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const tones = itemColors(layout.drivers.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const faces = tones.map((tone) => mixHex(tone, theme.colors.surface, DRIVER_FACE.lighten));
  const { hub } = layout;
  return <g>
    {layout.drivers.map((driver) => <Connector key={`leader-${driver.index}`} x1={driver.leader.x1} y1={driver.leader.y} x2={driver.leader.x2} y2={driver.leader.y} head headStyle="dot" />)}
    <GearWall outline={hub.outline} tone={accent} />
    {layout.drivers.map((driver) => <GearWall key={`wall-${driver.index}`} outline={driver.outline} tone={faces[driver.index]} />)}
    <GearFace outline={hub.outline} cx={hub.cx} cy={hub.cy} web={hub.web} boss={hub.ring} tone={accent}>
      {(shade) => <>
        {hub.holes.map(([x, y], index) => <g key={index}>
          <circle cx={x} cy={y} r={HUB.hole} fill={shade(0.5)} />
          <circle cx={x} cy={y + 1.5} r={HUB.hole - 1.5} fill={shade(0.62)} />
        </g>)}
        <circle cx={hub.cx} cy={hub.cy} r={hub.collar} fill={theme.colors.surface} stroke={shade(0.3)} strokeWidth={GEAR.outline} />
      </>}
    </GearFace>
    {layout.drivers.map((driver) => <GearFace key={driver.index} outline={driver.outline} cx={driver.x} cy={driver.y} web={driver.web} boss={driver.boss} tone={faces[driver.index]} />)}
    <Badge icon={hub.icon} size={HUB.badge} x={hub.badgeX} y={hub.badgeY} radius="full" color={accent} />
    <TextLines textLines={hub.title} x={hub.cx} y={hub.titleY} anchor="middle" />
    {layout.drivers.map((driver) => <g key={`label-${driver.index}`}>
      <Badge icon={driver.icon} size={DRIVER.badge} x={driver.badgeX} y={driver.badgeY} radius="full" color={tones[driver.index]} />
      <TitleBlock titleBlock={driver.block} x={driver.textX} y={driver.titleY} anchor={driver.anchor} />
    </g>)}
  </g>;
}
