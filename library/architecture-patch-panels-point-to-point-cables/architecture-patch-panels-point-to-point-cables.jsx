import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, SolidShadow, StyleCard, StyleSolid, TYPE_SCALE, TextLines, boxFaces, cardShadowReach, contactShadow, evenCeil, measureBadgeLabel, mixHex,
  roundCoordinate, roundedRectPath, seriesColors, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Cabinet view: fronts face the viewer square on, and each unit of depth recedes this far right and up.
const VIEW = Object.freeze({ depthX: 0.5, depthY: 0.35 });
// Each panel is depth deep with inset margins, a gap under its heading and between port rows, and the panels stand span
// apart; the contact shadow spreads spread past each footprint.
const PANEL = Object.freeze({ depth: 34, inset: 14, headingGap: 10, rowGap: 10, span: 300, spread: 3 });
// Port names wrap at width, with gap between name, count badge and socket.
const LABEL = Object.freeze({ width: 150, gap: 10, badge: "sm" });
// A socket is width wide with pad above and below its plugs, its corners rounded by radius.
const SOCKET = Object.freeze({ width: 26, pad: 5, radius: 4 });
// A plug sticks out of its socket depth, width wide and height tall.
const PLUG = Object.freeze({ width: 18, height: 8, depth: 12 });
// Cables sit pitch apart in a socket and are width thick; each leaves its plug level for reach of the span and hangs sag
// lower at its middle; samples bound the curve; edge and shine mix the cable color toward the dark and light ink.
const CABLE = Object.freeze({ pitch: 11, width: 6, reach: 0.38, sag: 52, samples: 32, edge: 0.32, shine: 0.6, shineWidth: 1.6, shineLift: 1.4 });
// The note sits gap below the lowest cable, its text wrapped at width inside inset, lines lineGap apart.
const NOTE = Object.freeze({ width: 340, inset: 12, gap: 22, lineGap: 4 });

const obliqueProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.depthX), roundCoordinate(y - z + v * VIEW.depthY)];

const bezierPoint = ([p0, p1, p2, p3], t) => {
  const s = 1 - t;
  return [0, 1].map((axis) => s * s * s * p0[axis] + 3 * s * s * t * p1[axis] + 3 * s * t * t * p2[axis] + t * t * t * p3[axis]);
};

// Every cable runs between the same two plug columns with the same reach and sag, so any two share x at every t and
// their height difference blends the two end differences monotonically: they cross exactly when their port orders
// disagree, once.
function cableCrossings(cables) {
  return cables.reduce((sum, cable, index) => sum + cables.slice(index + 1).filter((other) => (cable.left - other.left) * (cable.right - other.right) < 0).length, 0);
}

function measureSide(side, counts, measureText, style) {
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const ports = side.nodes.map((node, index) => ({
    name: wrapLines(node, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    count: counts[index],
    number: measureBadgeLabel(String(counts[index]), { size: LABEL.badge, measureText }),
  }));
  const textWidth = Math.ceil(Math.max(...ports.map((port) => port.name.width)));
  const baseWidth = textWidth + LABEL.gap + badgeSize + LABEL.gap + SOCKET.width;
  const heading = wrapEyebrow(side.name, { maxWidth: baseWidth, wordCap: Infinity, measureText });
  return { ports, textWidth, innerWidth: Math.max(baseWidth, Math.ceil(heading.width)), heading };
}

export function layoutPatchPanels({ left, right, edges }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const cables = edges.map((edge, index) => ({ index, left: left.nodes.indexOf(edge.from), right: right.nodes.indexOf(edge.to) }));
  const leftCounts = left.nodes.map((_, node) => cables.filter((cable) => cable.left === node).length);
  const rightCounts = right.nodes.map((_, node) => cables.filter((cable) => cable.right === node).length);
  // A port's cables run top to bottom in their far ends' order, so cables sharing a port never cross each other.
  const slotOf = (cable, side, other) => cables.filter((peer) => peer[side] === cable[side] && peer[other] < cable[other]).length;
  cables.forEach((cable) => Object.assign(cable, { leftSlot: slotOf(cable, "left", "right"), rightSlot: slotOf(cable, "right", "left") }));
  const sides = [measureSide(left, leftCounts, measureText, style), measureSide(right, rightCounts, measureText, style)];
  const maxCount = Math.max(1, ...leftCounts, ...rightCounts);
  const socketHeight = (count) => Math.max(1, count) * CABLE.pitch + SOCKET.pad * 2;
  const rowHeight = Math.max(socketHeight(maxCount), badgeSize, ...sides.flatMap((side) => side.ports.map((port) => port.name.height)));
  const rows = Math.max(left.nodes.length, right.nodes.length);
  const headingHeight = Math.max(...sides.map((side) => side.heading.height));
  const height = PANEL.inset + headingHeight + PANEL.headingGap + rows * (rowHeight + PANEL.rowGap) - PANEL.rowGap + PANEL.inset;
  const widths = sides.map((side) => side.innerWidth + PANEL.inset * 2);
  const origins = [0, widths[0] + PANEL.span];

  const build = (project) => {
    const front = (u, z) => project([u, PANEL.depth, z]);
    const panels = sides.map((side, s) => {
      const u0 = origins[s], width = widths[s];
      const footprint = [[u0, 0], [u0 + width, 0], [u0 + width, PANEL.depth], [u0, PANEL.depth]];
      const [faceLeft, faceTop] = front(u0, height);
      const rowsTop = PANEL.inset + headingHeight + PANEL.headingGap + ((rows - side.ports.length) * (rowHeight + PANEL.rowGap)) / 2;
      const socketU = s === 0 ? u0 + width - PANEL.inset - SOCKET.width : u0 + PANEL.inset;
      const badgeU = s === 0 ? socketU - LABEL.gap - badgeSize : socketU + SOCKET.width + LABEL.gap;
      const nameU = s === 0 ? u0 + PANEL.inset : badgeU + badgeSize + LABEL.gap;
      const ports = side.ports.map((port, index) => {
        const centerZ = height - (rowsTop + index * (rowHeight + PANEL.rowGap) + rowHeight / 2);
        const [, centerY] = front(u0, centerZ);
        const socket = socketHeight(port.count);
        return {
          index, port, centerZ,
          socket: { x: front(socketU, 0)[0], y: roundCoordinate(centerY - socket / 2), width: SOCKET.width, height: socket },
          badge: { x: front(badgeU, 0)[0], y: roundCoordinate(centerY - badgeSize / 2) },
          name: { x: front(nameU, 0)[0], y: roundCoordinate(centerY - port.name.height / 2) },
        };
      });
      return {
        side: s, heading: side.heading, headingAt: [roundCoordinate(faceLeft + PANEL.inset), roundCoordinate(faceTop + PANEL.inset)],
        faces: boxFaces(project, [u0, 0, 0], [width, PANEL.depth, height]), shadow: contactShadow(project, footprint, 0, PANEL.spread),
        plugU: socketU + SOCKET.width / 2, ports,
      };
    });
    const plugAt = (panel, port, slot) => {
      const centerZ = panel.ports[port].centerZ + ((panel.ports[port].port.count - 1) / 2 - slot) * CABLE.pitch;
      return {
        z: centerZ,
        faces: boxFaces(project, [panel.plugU - PLUG.width / 2, PANEL.depth, centerZ - PLUG.height / 2], [PLUG.width, PLUG.depth, PLUG.height]),
        end: project([panel.plugU, PANEL.depth + PLUG.depth, centerZ]),
      };
    };
    const wired = cables.map((cable) => {
      const start = plugAt(panels[0], cable.left, cable.leftSlot), end = plugAt(panels[1], cable.right, cable.rightSlot);
      const reach = (end.end[0] - start.end[0]) * CABLE.reach;
      const controls = [start.end, [start.end[0] + reach, start.end[1] + CABLE.sag], [end.end[0] - reach, end.end[1] + CABLE.sag], end.end].map((point) => point.map(roundCoordinate));
      const samples = Array.from({ length: CABLE.samples + 1 }, (_, step) => bezierPoint(controls, step / CABLE.samples));
      return { ...cable, plugs: [start, end], controls, samples };
    });
    const solids = [...panels.flatMap((panel) => [panel.faces.top, panel.faces.left, panel.faces.right, panel.shadow]), ...wired.flatMap((cable) => cable.plugs.flatMap((plug) => [plug.faces.top, plug.faces.left, plug.faces.right]))].flat();
    const reach = CABLE.width / 2 + 1;
    const extent = {
      minX: Math.min(...solids.map(([x]) => x)), maxX: Math.max(...solids.map(([x]) => x)),
      minY: Math.min(...solids.map(([, y]) => y)), maxY: Math.max(...solids.map(([, y]) => y), ...wired.flatMap((cable) => cable.samples.map(([, y]) => y + reach))),
    };
    return { panels, wired, extent };
  };

  const draft = build(obliqueProjection(0, 0)).extent;
  const { panels, wired, extent } = build(obliqueProjection(padding - draft.minX, padding - draft.minY));

  const crossings = cableCrossings(cables);
  const headline = wrapLines(localize(edges.length === 1 ? crossings === 1 ? "{0} link · {1} crossing" : "{0} link · {1} crossings" : crossings === 1 ? "{0} links · {1} crossing" : "{0} links · {1} crossings", [edges.length, crossings]), { style: style.title, maxWidth: NOTE.width, measureText });
  const detail = wrapLines(localize("The number on each port counts its links. Crossings are counted with the ports in the order listed."), { style: TYPE_SCALE.small, maxWidth: NOTE.width, measureText });
  const shadowReach = cardShadowReach(options);
  const noteWidth = evenCeil(Math.max(headline.width, detail.width) + NOTE.inset * 2 + shadowReach);
  const noteHeight = evenCeil(headline.height + NOTE.lineGap + detail.height + NOTE.inset * 2 + shadowReach);
  const spanCenter = (panels[0].faces.right[1][0] + panels[1].faces.left[0][0]) / 2;
  const note = {
    x: roundCoordinate(Math.max(padding, spanCenter - noteWidth / 2)), y: roundCoordinate(extent.maxY + NOTE.gap), width: noteWidth, height: noteHeight,
    headline, detail,
  };
  return {
    width: evenCeil(Math.max(extent.maxX, note.x + noteWidth) + padding), height: evenCeil(note.y + noteHeight + padding),
    panels, cables: wired, plugs: wired.flatMap((cable) => cable.plugs.map((plug) => ({ ...plug, cable: cable.index, tone: cable.left }))).sort((a, b) => a.z - b.z), note,
  };
}

function PanelFace({ panel, tones }) {
  const theme = useTheme();
  return <g>
    <TextLines textLines={panel.heading} x={panel.headingAt[0]} y={panel.headingAt[1]} textColor={theme.colors.muted} />
    {panel.ports.map(({ index, port, socket, badge, name }) => <g key={index}>
      <path d={roundedRectPath({ ...socket, radius: SOCKET.radius })} fill={theme.colors.edge} stroke={theme.colors.line} strokeWidth={1} />
      <Badge label={port.number} size={LABEL.badge} x={badge.x} y={badge.y} color={panel.side === 0 ? tones[index] : theme.colors.muted} variant="tint" />
      <TextLines textLines={port.name} x={name.x} y={name.y} textColor={theme.colors.strong} />
    </g>)}
  </g>;
}

function NoteText({ note }) {
  const theme = useTheme();
  return <g>
    <TextLines textLines={note.headline} x={note.x + NOTE.inset} y={note.y + NOTE.inset} textColor={theme.colors.strong} />
    <TextLines textLines={note.detail} x={note.x + NOTE.inset} y={note.y + NOTE.inset + note.headline.height + NOTE.lineGap} textColor={theme.colors.muted} />
  </g>;
}

function Cable({ cable, tone }) {
  const theme = useTheme();
  const [dark, light] = theme.mode === "dark" ? [theme.colors.surface, theme.colors.strong] : [theme.colors.strong, theme.colors.surface];
  const [p0, p1, p2, p3] = cable.controls;
  const d = `M${p0.join(" ")}C${p1.join(" ")} ${p2.join(" ")} ${p3.join(" ")}`;
  return <g fill="none" strokeLinecap="round">
    <path d={d} stroke={mixHex(tone, dark, CABLE.edge)} strokeWidth={CABLE.width} />
    <path d={d} stroke={tone} strokeWidth={CABLE.width - 2} />
    <path d={d} transform={`translate(0 ${-CABLE.shineLift})`} stroke={mixHex(tone, light, CABLE.shine)} strokeWidth={CABLE.shineWidth} />
  </g>;
}

export function PatchPanelsBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.panels[0].ports.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { note } = layout;
  return <g>
    {layout.panels.map((panel) => <SolidShadow key={panel.side} kind="contact" points={panel.shadow} />)}
    {layout.panels.map((panel) => <StyleSolid key={panel.side} faces={panel.faces} color={theme.colors.edge} treatment={paint} labels={{ left: <PanelFace panel={panel} tones={tones} /> }} />)}
    {layout.plugs.map((plug, index) => <StyleSolid key={index} faces={plug.faces} color={tones[plug.tone]} treatment={paint} />)}
    {layout.cables.map((cable) => <Cable key={cable.index} cable={cable} tone={tones[cable.left]} />)}
    <StyleCard x={note.x} y={note.y} width={note.width} height={note.height} color={theme.colors.surface} treatment={styleGeometry(options)}>
      <NoteText note={note} />
    </StyleCard>
  </g>;
}
