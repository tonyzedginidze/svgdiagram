import React from "react";
import {
  englishLabels,
  Badge, Connector, TextLines, TYPE_SCALE, amountFormatter, badgeDimensions, evenCeil, measureBadgeLabel, measureLines,
  roundCoordinate, styleText, sumAmountProducts, useTheme,
} from "svgdiagram-ai/kit";

const LEFT = 16;
const TOP = 35;
const AISLE_LABEL_Y = 3;
const BADGE_SIZE = badgeDimensions("xs").badgeSize;
const RECORD_PITCH = BADGE_SIZE + 5;

export function layoutWarehousePickPath({ aisles, bays, aisleSpacing, baySpacing, stops }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const route = [[0, 0]];
  let previousAisle = 0, previousBay = 0;
  for (const { aisle, bay } of [...stops, { aisle: 0, bay: 0 }]) {
    if (previousAisle !== aisle) {
      if (previousBay) route.push([previousAisle, 0]);
      route.push([aisle, 0]);
      previousBay = 0;
    }
    if (previousBay !== bay) route.push([aisle, bay]);
    previousAisle = aisle;
    previousBay = bay;
  }
  const meters = sumAmountProducts(route.slice(1).flatMap(([aisle, bay], index) => [
    [Math.abs(aisle - route[index][0]), aisleSpacing], [Math.abs(bay - route[index][1]), baySpacing],
  ]));
  const format = amountFormatter([meters, aisleSpacing, baySpacing], undefined, localize.language);
  const distance = line(localize("{0} m round trip", [format(meters)]), styleText(options).title);
  const spacing = line(localize("{0} m between aisles · {1} m between bays", [format(aisleSpacing), format(baySpacing)]), TYPE_SCALE.small);
  const scale = Math.min(274 / (aisles * aisleSpacing), 180 / (bays * baySpacing));
  const dx = aisleSpacing * scale, dy = baySpacing * scale;
  const rackRise = dy * 0.41;
  const rackStroke = Math.min(dx * 0.05, dy * 0.05, 0.8);
  const aisleLabels = Array.from({ length: aisles }, (_, index) => line(`A${index + 1}`, TYPE_SCALE.small));
  const showAisleLabels = dx >= Math.max(...aisleLabels.map(({ width }) => width)) + 6;
  const labelBottom = showAisleLabels ? AISLE_LABEL_Y + Math.max(...aisleLabels.map(({ height }) => height)) : 0;
  const top = Math.max(TOP, Math.ceil(labelBottom + 3 + Math.max(rackRise + rackStroke / 2, BADGE_SIZE / 2)));
  const x = (aisle) => roundCoordinate(LEFT + aisle * dx);
  const y = (bay) => roundCoordinate(top + (bays - bay) * dy);
  const dispatch = line(localize("Dispatch"), TYPE_SCALE.small);
  const points = stops.map(({ aisle, bay }) => ({ x: x(aisle), y: y(bay) }));
  const records = stops.map(({ label, aisle, bay }, index) => {
    const point = points[index];
    const nearAnother = points.some(({ x, y }, j) => index !== j && Math.hypot(point.x - x, point.y - y) < BADGE_SIZE + 2);
    const nearDispatch = Math.hypot(point.x - LEFT, point.y - y(0)) < BADGE_SIZE / 2 + 5;
    return {
      ...point, name: line(label), loc: line(`A${aisle} · B${bay}`, TYPE_SCALE.small),
      badge: measureBadgeLabel(String(index + 1), { size: "xs", measureText }),
      numberOnFloor: !nearAnother && !nearDispatch,
    };
  });
  const floorNote = records.some(({ numberOnFloor }) => !numberOnFloor)
    ? line(localize("Close or repeated stops use points and the numbered list"), TYPE_SCALE.small)
    : null;
  const register = Math.ceil(Math.max(
    x(aisles) + dx * 0.4 + 26, LEFT + spacing.width + 24, LEFT + (floorNote?.width ?? 0) + 24,
  ));
  const nameX = register + BADGE_SIZE + 9;
  const locationX = nameX + Math.max(...records.map(({ name }) => name.width)) + 14;
  const right = Math.max(locationX + Math.max(...records.map(({ loc }) => loc.width)), register + distance.width);
  const listY = distance.height + 17;
  const footerY = y(0) + 13 + dispatch.height + 5;
  return {
    aisles, bays, dx, dy, rackRise, rackStroke, x, y, records, register, nameX, locationX, right, listY, spacing, footerY, floorNote,
    coordinates: route.map(([aisle, bay]) => [x(aisle), y(bay)]), distance, dispatch, aisleLabels, showAisleLabels,
    width: evenCeil(right + 8),
    height: evenCeil(Math.max(listY + records.length * RECORD_PITCH, footerY + spacing.height + (floorNote?.height ?? 0) + 3) + 8),
  };
}

export function WarehousePickPathBody({ layout }) {
  const { colors } = useTheme();
  const ink = colors.accent;
  const {
    aisles, bays, dx, dy, rackRise, rackStroke, x, y, records, coordinates, nameX, locationX, register, right, listY, spacing, footerY, floorNote,
    distance, dispatch, aisleLabels, showAisleLabels, height,
  } = layout;
  return <g>
    {aisleLabels.map((name, index) => {
      const center = x(index + 1);
      return <g key={index}>
        {showAisleLabels && <TextLines x={center} y={AISLE_LABEL_Y} textLines={name} anchor="middle" />}
        {[-1, 1].map((side) => Array.from({ length: bays }, (_, bay) => {
          const left = roundCoordinate(center + (side < 0 ? -0.37 : 0.19) * dx);
          const top = roundCoordinate(y(bay + 1) - rackRise);
          return <rect key={`${side}:${bay}`} x={left} y={top}
            width={roundCoordinate(dx * 0.18)} height={roundCoordinate(dy * 0.84)}
            fill={colors.soft} stroke={colors.edge} strokeWidth={rackStroke} />;
        }))}
      </g>;
    })}
    <Connector x1={LEFT} x2={x(aisles) + dx * 0.4} y1={y(0)} y2={y(0)} color={colors.rule} lineWidth={Math.min(dy * 0.42, 9)} cap="butt" />
    <polyline points={coordinates.map(([x, y]) => `${x},${y}`).join(" ")} stroke={ink} fill="none" strokeWidth={2.6} strokeLinejoin="round" />
    <rect x={LEFT - 4} y={y(0) - 4} width={8} height={8} fill={colors.strong} />
    <TextLines x={LEFT} y={y(0) + 13} textLines={dispatch} />
    {records.map(({ x, y, numberOnFloor, badge }, index) => numberOnFloor
      ? <Badge key={index} label={badge} x={x - BADGE_SIZE / 2} y={y - BADGE_SIZE / 2} size="xs" radius="full" variant="solid" color={ink} />
      : <circle key={index} cx={x} cy={y} r={3} fill={ink} stroke={colors.surface} strokeWidth={0.8} />)}
    <TextLines x={LEFT} y={footerY} textLines={spacing} textColor={colors.muted} />
    {floorNote && <TextLines x={LEFT} y={footerY + spacing.height + 2} textLines={floorNote} textColor={colors.muted} />}
    <Connector x1={register - 12} x2={register - 12} y1={2} y2={height - 7} lineWidth={0.75} />
    <TextLines x={register} y={5} textLines={distance} />
    {records.map(({ name, loc, badge }, index) => {
      const top = listY + index * RECORD_PITCH;
      return <g key={index}>
        <Badge label={badge} x={register} y={top} size="xs" radius="full" variant="solid" color={ink} />
        <TextLines x={nameX} y={top + 2} textLines={name} />
        <TextLines x={locationX} y={top + 2} textLines={loc} />
        <Connector x1={register} x2={right} y1={top + RECORD_PITCH - 2} y2={top + RECORD_PITCH - 2} lineWidth={0.7} />
      </g>;
    })}
  </g>;
}
