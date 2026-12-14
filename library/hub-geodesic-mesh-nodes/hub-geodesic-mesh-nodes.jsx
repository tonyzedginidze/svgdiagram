import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  markerExtent,
  mixHex,
  pointOnCircle,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Geodesic wireframe sphere, concentric lattice tiers, central hub, and outer numbered medallions.
const MESH = Object.freeze({
  outerRadius: 142,
  interstitialRadius: 148,
  midRadius: 103,
  innerRadius: 68,
  hubOuterR: 48,
  hubInnerR: 41,
  hubIconSize: 22,
  hubLabelGap: 4,
  nodeOuterR: 22,
  nodeInnerR: 17.5,
  nodeHalo: 4.5,
  vertexDotR: 2.6,
  topPad: 14,
  bottomPad: 14,
});

// Balanced left and right detail cards with orthogonal elbow leaders.
const CARD = Object.freeze({
  minWidth: 232,
  maxWidth: 262,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  rowGap: 16,
  sideGap: 42,
  markerGap: 6,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

// Evenly spaced clockwise angles (from 12 o'clock) with a half-step offset so nodes split cleanly into right and left halves.
function nodeAngles(count) {
  const step = 360 / count;
  const start = count % 2 === 0 ? step / 2 : step * 0.42;
  return Array.from({ length: count }, (_, i) => (start + i * step) % 360);
}

export function layoutGeodesicMeshNodes(parameters, measureText, options = {}) {
  const { hub, nodes } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = nodes.length;

  const hubLabelStyle = { ...TYPE_SCALE.smallStrong, size: 11.5, lineSpacing: 14 };
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  const hubLabel = wrapLines(hub.label, { style: hubLabelStyle, maxWidth: MESH.hubInnerR * 1.72, wordCap: Infinity, measureText });
  const hubContentHeight = MESH.hubIconSize + MESH.hubLabelGap + hubLabel.height;
  const hubInnerRadius = Math.max(MESH.hubInnerR, Math.ceil(Math.hypot(
    Math.max(MESH.hubIconSize, hubLabel.width) / 2,
    hubContentHeight / 2,
  )) + 5);
  const hubOuterRadius = hubInnerRadius + MESH.hubOuterR - MESH.hubInnerR;


  // 1. Measure side detail cards at a shared uniform width and height.
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...nodes.map((node) => {
      const titleW = measureText(node.title, cardTitleStyle);
      const descW = measureText(node.description, cardDescStyle);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, Math.min(descW, CARD.maxWidth - CARD.padX * 2)));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const cardTextW = cardWidth - CARD.padX * 2;

  const angles = nodeAngles(count);
  const measuredNodes = nodes.map((node, index) => {
    const angle = angles[index];
    const side = angle > 0 && angle < 180 ? "right" : "left";
    const titleBlock = wrapLines(node.title, { style: cardTitleStyle, maxWidth: cardTextW, measureText });
    const descBlock = wrapLines(node.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return { index, number: String(index + 1), angle, side, node, titleBlock, descBlock, cardHeight };
  });

  const uniformCardH = Math.max(...measuredNodes.map((m) => m.cardHeight));

  // Sort each side strictly top-to-bottom by vertical position (-cos(angle)) so elbow leaders never cross.
  const sortTopToBottom = (a, b) => -Math.cos((a.angle * Math.PI) / 180) - -Math.cos((b.angle * Math.PI) / 180);
  const leftNodes = measuredNodes.filter((m) => m.side === "left").sort(sortTopToBottom);
  const rightNodes = measuredNodes.filter((m) => m.side === "right").sort(sortTopToBottom);

  const maxRows = Math.max(leftNodes.length, rightNodes.length);
  const rowGap = CARD.rowGap + geom.spacing * 2;
  const cardsStackH = maxRows * uniformCardH + (maxRows - 1) * rowGap;

  // 2. Center the geodesic sphere between the balanced left and right card columns.
  const sphereReach = MESH.outerRadius + MESH.nodeOuterR + MESH.nodeHalo;
  const sideGap = CARD.sideGap + geom.spacing * 6;
  const leftCardX = 2;
  const cx = evenCeil(leftCardX + cardWidth + sideGap + sphereReach);
  const rightCardX = evenCeil(cx + sphereReach + sideGap);
  const width = evenCeil(rightCardX + cardWidth + 2);

  const bodyH = Math.max(sphereReach * 2, cardsStackH);
  const cy = evenCeil(MESH.topPad + bodyH / 2);
  const height = evenCeil(cy + bodyH / 2 + MESH.bottomPad);

  // 3. Build deterministic multi-tier geodesic lattice vertices, triangles, and wireframe chords.
  const step = 360 / count;
  const ptAt = (radius, angle) => pointOnCircle({ cx, cy, radius, angle });

  const outerRing = angles.map((a) => ptAt(MESH.outerRadius, a));
  const interRing = angles.map((a) => ptAt(MESH.interstitialRadius, a + step / 2));
  const midRingA = angles.map((a) => ptAt(MESH.midRadius, a + step * 0.25));
  const midRingB = angles.map((a) => ptAt(MESH.midRadius, a + step * 0.75));
  const innerRing = angles.map((a) => ptAt(MESH.innerRadius, a + step / 2));

  // Build triangulated facets with directional luminance weight (lit from top-left).
  const triangles = [];
  const addTri = (a, b, c) => {
    const midX = (a[0] + b[0] + c[0]) / 3;
    const midY = (a[1] + b[1] + c[1]) / 3;
    // Directional lighting factor in [0, 1] from top-left (-1, -1) to bottom-right (+1, +1).
    const light = ((midX - cx) / MESH.outerRadius + (midY - cy) / MESH.outerRadius + 2) / 4;
    triangles.push({ d: polyPath([a, b, c]), shade: roundCoordinate(Math.max(0, Math.min(1, light))) });
  };

  const chordSet = new Set();
  const chords = [];
  const addChord = (a, b) => {
    const k1 = `${a[0]},${a[1]}|${b[0]},${b[1]}`;
    const k2 = `${b[0]},${b[1]}|${a[0]},${a[1]}`;
    if (chordSet.has(k1) || chordSet.has(k2)) return;
    chordSet.add(k1);
    chords.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] });
  };

  for (let i = 0; i < count; i += 1) {
    const next = (i + 1) % count;
    const prev = (i - 1 + count) % count;
    const nCur = outerRing[i];
    const nNext = outerRing[next];
    const inter = interRing[i];
    const mA = midRingA[i];
    const mB = midRingB[i];
    const mPrevB = midRingB[prev];
    const inn = innerRing[i];
    const innPrev = innerRing[prev];

    // Outer perimeter band triangles
    addTri(nCur, inter, mA);
    addTri(inter, nNext, mB);
    addTri(inter, mB, mA);

    // Mid-to-inner geodesic shell triangles
    addTri(mA, mB, inn);
    addTri(nCur, mA, innPrev);
    addTri(mPrevB, nCur, innPrev);
    addTri(mA, inn, innPrev);

    // Wireframe chords
    addChord(nCur, inter);
    addChord(inter, nNext);
    addChord(nCur, mA);
    addChord(nCur, mPrevB);
    addChord(inter, mA);
    addChord(inter, mB);
    addChord(mA, mB);
    addChord(mPrevB, mA);
    addChord(mA, inn);
    addChord(mB, inn);
    addChord(innPrev, inn);
    addChord(mA, innPrev);
  }

  // Accent-tinted structural spokes connecting each numbered node inward to its two nearest inner-collar vertices.
  const nodeSpokes = measuredNodes.map((m, i) => {
    const prev = (i - 1 + count) % count;
    return {
      index: i,
      lines: [
        { x1: outerRing[i][0], y1: outerRing[i][1], x2: innerRing[i][0], y2: innerRing[i][1] },
        { x1: outerRing[i][0], y1: outerRing[i][1], x2: innerRing[prev][0], y2: innerRing[prev][1] },
      ],
    };
  });

  const latticeDots = [...interRing, ...midRingA, ...midRingB, ...innerRing];

  // 4. Place balanced side cards and route clean non-crossing orthogonal elbow leaders to each outer node.
  const placeColumn = (colItems, isLeft) => {
    const colH = colItems.length * uniformCardH + (colItems.length - 1) * rowGap;
    const startY = roundCoordinate(cy - colH / 2);
    const cardX = isLeft ? leftCardX : rightCardX;
    const elbowX = roundCoordinate(isLeft ? cx - sphereReach - 18 : cx + sphereReach + 18);

    return colItems.map((item, rowIdx) => {
      const cardY = roundCoordinate(startY + rowIdx * (uniformCardH + rowGap));
      const cardMidY = roundCoordinate(cardY + uniformCardH / 2);
      const [nodeX, nodeY] = outerRing[item.index];
      const nodeFullR = MESH.nodeOuterR + MESH.nodeHalo;

      const cardEdgeX = isLeft ? roundCoordinate(cardX + cardWidth + 2) : roundCoordinate(cardX - 2);
      const markerX = isLeft ? roundCoordinate(cardEdgeX + CARD.markerGap + markerR) : roundCoordinate(cardEdgeX - CARD.markerGap - markerR);
      const leaderStartX = isLeft ? roundCoordinate(markerX + markerR) : roundCoordinate(markerX - markerR);
      const nodeAttachX = isLeft ? roundCoordinate(nodeX - nodeFullR - 2) : roundCoordinate(nodeX + nodeFullR + 2);

      const points = Math.abs(cardMidY - nodeY) <= 2
        ? [
            [leaderStartX, cardMidY],
            [nodeAttachX, cardMidY],
          ]
        : [
            [leaderStartX, cardMidY],
            [elbowX, cardMidY],
            [elbowX, nodeY],
            [nodeAttachX, nodeY],
          ];

      return {
        ...item,
        isLeft,
        cardX,
        cardY,
        cardMidY,
        cardHeight: uniformCardH,
        nodeX,
        nodeY,
        markerX,
        points,
      };
    });
  };

  const placedNodes = [...placeColumn(leftNodes, true), ...placeColumn(rightNodes, false)].sort((a, b) => a.index - b.index);

  return {
    width,
    height,
    cx,
    cy,
    cardWidth,
    hub,
    hubLabel,
    hubInnerRadius,
    hubOuterRadius,
    triangles,
    chords,
    nodeSpokes,
    latticeDots,
    nodes: placedNodes,
  };
}

export function GeodesicMeshNodesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const nodeColors = seriesColors(layout.nodes.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const hubGradId = scopedId("gmn-hub", [layout.cx, layout.cy, isDark ? 1 : 0]);
  const hubTop = isDark ? mixHex(colors.surface, "#ffffff", 0.08) : mixHex(colors.strong, "#ffffff", 0.14);
  const hubBot = isDark ? colors.soft : colors.strong;
  const hubInk = textOn(hubBot);

  const hubContentH = MESH.hubIconSize + MESH.hubLabelGap + layout.hubLabel.height;
  const hubIconY = roundCoordinate(layout.cy - hubContentH / 2);
  const hubLabelY = roundCoordinate(hubIconY + MESH.hubIconSize + MESH.hubLabelGap);

  return (
    <g className="hub-geodesic-mesh-nodes">
      <defs>
        <linearGradient
          id={hubGradId}
          x1="0"
          y1={roundCoordinate(layout.cy - layout.hubInnerRadius)}
          x2="0"
          y2={roundCoordinate(layout.cy + layout.hubInnerRadius)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={hubTop} />
          <stop offset="100%" stopColor={hubBot} />
        </linearGradient>

        {layout.nodes.map((item) => {
          const color = nodeColors[item.index];
          const gradId = scopedId("gmn-node", [item.index, color, item.nodeX, item.nodeY, isDark ? 1 : 0]);
          const topC = mixHex(color, "#ffffff", isDark ? 0.12 : 0.2);
          const botC = mixHex(color, colors.strong, isDark ? 0.22 : 0.14);
          return (
            <linearGradient
              key={`ng-${item.index}`}
              id={gradId}
              x1="0"
              y1={roundCoordinate(item.nodeY - MESH.nodeInnerR)}
              x2="0"
              y2={roundCoordinate(item.nodeY + MESH.nodeInnerR)}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={topC} />
              <stop offset="100%" stopColor={botC} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Subtle low-poly triangulated geodesic facets and wireframe mesh chords */}
      <g className="geodesic-mesh-sphere">
        {layout.triangles.map((tri, idx) => (
          <path
            key={`tri-${idx}`}
            d={tri.d}
            fill={colors.strong}
            fillOpacity={roundCoordinate((isDark ? 0.04 : 0.02) + tri.shade * (isDark ? 0.08 : 0.055))}
          />
        ))}
        {layout.chords.map((c, idx) => (
          <line
            key={`ch-${idx}`}
            x1={c.x1}
            y1={c.y1}
            x2={c.x2}
            y2={c.y2}
            stroke={colors.line}
            strokeWidth={LINE_WIDTHS.hairline}
            strokeOpacity={0.68}
          />
        ))}
        {layout.nodeSpokes.map((spoke) => {
          const color = nodeColors[spoke.index];
          return spoke.lines.map((l, lIdx) => (
            <line
              key={`sp-${spoke.index}-${lIdx}`}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={mixHex(color, colors.line, 0.55)}
              strokeWidth={1.25}
              strokeOpacity={0.75}
            />
          ));
        })}
        {layout.latticeDots.map(([dx, dy], idx) => (
          <circle
            key={`dot-${idx}`}
            cx={dx}
            cy={dy}
            r={MESH.vertexDotR}
            fill={colors.muted}
            stroke={colors.surface}
            strokeWidth={1.2}
          />
        ))}
      </g>

      {/* Layer 2: Orthogonal elbow leaders from side cards to each outer node */}
      {layout.nodes.map((item) => {
        const color = nodeColors[item.index];
        return (
          <g key={`leader-${item.index}`} className="geodesic-leader">
            <Connector
              points={item.points}
              route="orthogonal"
              color={mixHex(color, colors.line, 0.45)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={item.markerX} y={item.cardMidY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
          </g>
        );
      })}

      {/* Layer 3: Layered central hub medallion */}
      <g className="geodesic-central-hub">
        <circle cx={layout.cx} cy={layout.cy} r={layout.hubOuterRadius + 4} fill={colors.surface} />
        <circle cx={layout.cx} cy={layout.cy} r={layout.hubOuterRadius} fill={colors.soft} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
        <circle cx={layout.cx} cy={layout.cy} r={layout.hubInnerRadius} fill={`url(#${hubGradId})`} />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={roundCoordinate(layout.hubInnerRadius - 1)}
          fill="none"
          stroke="#ffffff"
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={isDark ? 0.16 : 0.25}
        />
        <StableIcon
          icon={layout.hub.icon}
          x={roundCoordinate(layout.cx - MESH.hubIconSize / 2)}
          y={hubIconY}
          size={MESH.hubIconSize}
          color={hubInk}
        />
        <TextLines textLines={layout.hubLabel} x={layout.cx} y={hubLabelY} anchor="middle" textColor={hubInk} />
      </g>

      {/* Layer 4: Double-rimmed numbered outer node medallions */}
      {layout.nodes.map((item) => {
        const color = nodeColors[item.index];
        const gradId = scopedId("gmn-node", [item.index, color, item.nodeX, item.nodeY, isDark ? 1 : 0]);
        const bezelColor = mixHex(color, colors.strong, isDark ? 0.36 : 0.24);
        const rimHi = mixHex(color, "#ffffff", 0.45);
        const numInk = textOn(color);

        return (
          <g key={`node-${item.index}`} className="geodesic-outer-node">
            <circle cx={item.nodeX} cy={item.nodeY} r={MESH.nodeOuterR + MESH.nodeHalo} fill={colors.surface} />
            <circle cx={item.nodeX} cy={item.nodeY} r={MESH.nodeOuterR} fill={bezelColor} />
            <circle cx={item.nodeX} cy={item.nodeY} r={MESH.nodeInnerR} fill={`url(#${gradId})`} />
            <circle
              cx={item.nodeX}
              cy={item.nodeY}
              r={roundCoordinate(MESH.nodeInnerR - 0.75)}
              fill="none"
              stroke={rimHi}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.45}
            />
            <text
              x={item.nodeX}
              y={centeredBaseline(item.nodeY - MESH.nodeInnerR, { size: 15, lineSpacing: MESH.nodeInnerR * 2 })}
              textAnchor="middle"
              fontSize={15}
              fontWeight={FONT_WEIGHTS.bold}
              fill={numInk}
            >
              {item.number}
            </text>
          </g>
        );
      })}

      {/* Layer 5: Balanced left and right detail cards */}
      {layout.nodes.map((item) => {
        const color = nodeColors[item.index];
        const titleInk = accentShade(color, theme);
        const textX = item.isLeft
          ? roundCoordinate(item.cardX + layout.cardWidth - CARD.padX)
          : roundCoordinate(item.cardX + CARD.padX);
        const textAnchor = item.isLeft ? "end" : "start";
        const contentH = item.titleBlock.height + CARD.titleGap + item.descBlock.height;
        const titleY = roundCoordinate(item.cardY + (item.cardHeight - contentH) / 2);
        const descY = roundCoordinate(titleY + item.titleBlock.height + CARD.titleGap);

        return (
          <g key={`card-${item.index}`} className="geodesic-detail-card">
            <Surface
              x={item.cardX}
              y={item.cardY}
              width={layout.cardWidth}
              height={item.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <TextLines textLines={item.titleBlock} x={textX} y={titleY} anchor={textAnchor} textColor={titleInk} />
            <TextLines textLines={item.descBlock} x={textX} y={descY} anchor={textAnchor} textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}
