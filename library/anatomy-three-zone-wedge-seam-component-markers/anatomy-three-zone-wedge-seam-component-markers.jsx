import React from "react";
import { BADGE_SIZES, Badge, Connector, Marker, StyleShape, Surface, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, markerExtent, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// Adjacent zones partition one subject; the spanning zone meets both left zones along the wedge seam, it does not enclose them.
const ZONE = Object.freeze({ gap: 12, titleInner: 176, componentInner: 142, spanningInner: 158, wordCap: 340, badgeGap: 10, marker: "sm", markerGap: 12, componentGap: 12, seam: 24, minRow: 130 });
const ZONE_ROLES = Object.freeze(["primary", "secondary", "spanning"]);

// The primary zone stays emphasized under every card fill: one step stronger than the supporting zones' neutral fill.
function zoneTreatments(treatment) {
  const primaryFill = treatment.options.cardFill === "neutral" ? "tinted" : treatment.options.cardFill;
  return { primary: { ...treatment, options: { ...treatment.options, cardFill: primaryFill } }, other: { ...treatment, options: { ...treatment.options, cardFill: "neutral" } } };
}

export function layoutZonedAnatomy({ subjectLabel, subject, nodes }, measureText, options) {
  const treatment = styleGeometry(options), style = { ...styleText(options), description: TYPE_SCALE.small, gap: 4 };
  const { padding, textScale } = treatment, wordCap = ZONE.wordCap * textScale;
  const badge = BADGE_SIZES[treatment.icon].badgeSize, shadow = cardShadowReach(options);
  const extent = markerExtent(ZONE.marker);
  const titleInner = ZONE.titleInner * textScale, spanningInner = ZONE.spanningInner * textScale;
  const roles = nodes.map((node, index) => {
    const kind = ZONE_ROLES[index];
    const block = wrapTitleBlock({ ...node, eyebrow: node.name }, { maxWidth: kind === "spanning" ? spanningInner : titleInner, wordCap, measureText, style });
    const components = (node.points ?? []).map(point => wrapLines(point, { maxWidth: kind === "spanning" ? spanningInner - ZONE.markerGap - extent * 2 : ZONE.componentInner, wordCap, measureText, style: TYPE_SCALE.smallStrong }));
    const componentHeight = components.reduce((sum, component) => sum + component.height, 0) + Math.max(0, components.length - 1) * ZONE.componentGap;
    return { ...node, kind, block, components, componentHeight };
  });
  const leftInner = evenCeil(Math.max(titleInner, ...roles.filter(role => role.kind !== "spanning").map(role => role.block.width)));
  const componentInner = evenCeil(Math.max(ZONE.componentInner, ...roles.filter(role => role.kind !== "spanning").flatMap(role => role.components.map(component => component.width))));
  const leftWidth = padding * 2 + badge + ZONE.badgeGap + leftInner + ZONE.gap + componentInner + extent * 2 + ZONE.markerGap + ZONE.seam;
  const rightWidth = evenCeil(Math.max(spanningInner, roles[2].block.width + badge + ZONE.badgeGap, ...roles[2].components.map(component => component.width + extent * 2 + ZONE.markerGap)) + padding * 2 + ZONE.seam);
  const width = leftWidth + rightWidth + padding * 2 + shadow;
  const promise = wrapTitleBlock({ ...subject, eyebrow: subjectLabel }, { maxWidth: width - padding * 4, wordCap: width - padding * 4, measureText, style });
  const headerHeight = promise.height + padding * 2;
  const spanningHeight = Math.max(badge, roles[2].block.height) + (roles[2].components.length ? ZONE.gap + roles[2].componentHeight : 0) + padding * 2;
  const rowHeight = evenCeil(Math.max(ZONE.minRow, ...roles.filter(role => role.kind !== "spanning").map(role => Math.max(badge, role.block.height, role.componentHeight) + padding * 2), spanningHeight / 2));
  const bodyY = headerHeight + ZONE.gap;
  const midY = bodyY + rowHeight + ZONE.gap / 2;
  const bottom = bodyY + rowHeight * 2 + ZONE.gap;
  const seamX = padding + leftWidth;
  const leftX = padding, rightX = width - padding - shadow;
  const shapes = {
    primary: [[leftX, bodyY], [seamX, bodyY], [seamX - ZONE.seam, midY - ZONE.gap / 2], [leftX, midY - ZONE.gap / 2]],
    secondary: [[leftX, midY + ZONE.gap / 2], [seamX - ZONE.seam, midY + ZONE.gap / 2], [seamX, bottom], [leftX, bottom]],
    spanning: [[seamX + ZONE.gap, bodyY], [rightX, bodyY], [rightX, bottom], [seamX + ZONE.gap, bottom], [seamX - ZONE.seam + ZONE.gap, midY]],
  };
  roles.forEach(role => {
    const spanning = role.kind === "spanning";
    role.x = spanning ? seamX + ZONE.gap + padding : leftX + padding;
    role.y = bodyY + (role.kind === "secondary" ? rowHeight + ZONE.gap : 0) + padding;
    role.badgeY = role.y + (Math.max(badge, role.block.height) - badge) / 2;
    role.blockX = role.x + badge + ZONE.badgeGap;
    role.blockY = role.y;
    role.markerX = spanning ? role.x + extent : role.blockX + leftInner + ZONE.gap + extent;
    role.componentX = role.markerX + extent + ZONE.markerGap;
    let componentY = spanning ? role.y + Math.max(badge, role.block.height) + ZONE.gap : role.y + (rowHeight - padding * 2 - role.componentHeight) / 2;
    role.placedComponents = role.components.map(component => { const placed = { block: component, y: componentY, markerY: componentY + component.height / 2 }; componentY += component.height + ZONE.componentGap; return placed; });
  });
  return { width, height: bottom + padding + shadow, padding, promise, roles, shapes, treatment };
}

export function ZonedAnatomyBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const { treatment } = layout, treatments = zoneTreatments(treatment);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <TitleBlock titleBlock={layout.promise} x={layout.padding * 2} y={layout.padding} />
    {layout.roles.map(role => <StyleShape key={role.kind} points={layout.shapes[role.kind]} treatment={role.kind === "primary" ? treatments.primary : treatments.other} color={accent}>
      <g data-zone={role.kind}>
        <Badge icon={role.icon} size={treatment.icon} x={role.x} y={role.badgeY} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={accent} />
        <TitleBlock titleBlock={role.block} x={role.blockX} y={role.blockY} />
        {role.placedComponents.map((component, index) => <g key={index} data-component-zone={role.kind}>
          <Marker x={role.markerX} y={component.markerY} size={ZONE.marker} color={accent} />
          <Connector x1={role.markerX + markerExtent(ZONE.marker)} y1={component.markerY} x2={role.componentX - 4} y2={component.markerY} lineWidth={1} />
          <TextLines textLines={component.block} x={role.componentX} y={component.y} />
        </g>)}
      </g>
    </StyleShape>)}
  </g>;
}
