import React from "react";
import {
  Badge, Surface, TitleBlock, accentTint, badgeDimensions, evenCeil, measureBadgeLabel, mixHex, roundCoordinate, scopedId, seriesColors, styleGeometry,
  styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Each link is a stadium band of one width around a centerline of radius R with a vertical straight run between its two
// semicircles. band is that width; lens the clear gap, inside an overlap, between a link's leg and its neighbour's leg;
// clearance the room between a panel and any band or badge; straight the shortest straight run as a share of the outer
// radius, so every link reads as a capsule rather than a ring.
const LINK = Object.freeze({ band: 28, lens: 16, clearance: 8, straight: 0.3 });
// Where a band passes under another: gap is the ground left clear on each side of the band above, and each shade is a
// soft contact strip on the under band beyond that gap, reach px wide at opacity (stronger on Dark).
const WEAVE = Object.freeze({ gap: 3, shades: [{ reach: 9, opacity: 0.1 }, { reach: 5, opacity: 0.14 }], darkScale: 1.8 });
// The tube material of every band: rim is the share of the band each edge shade covers, innerMix and outerMix how far
// each edge moves toward the shade ink, and the highlight a light streak from highlight[0] to highlight[1] of the band
// past its centerline, mixed highlightMix toward the surface.
const MATERIAL = Object.freeze({ rim: 0.2, innerMix: 0.22, outerMix: 0.12, highlight: [-0.04, 0.2], highlightMix: 0.26 });
// The tinted capsule panel that holds a step's note: pad between the note and the panel's straight sides, capInset the
// clearance a note's corners keep inside the panel's rounded ends.
const PANEL = Object.freeze({ pad: 12, capInset: 4 });
// The note's wrap width, widened up to wordCap for one long word.
const NOTE = Object.freeze({ maxWidth: 104, wordCap: Infinity });
// The step number badge riding on each link's apex.
const NUMBER = Object.freeze({ size: "lg" });
const BODY = Object.freeze({ margin: 2 });

const stepNumber = (index) => String(index + 1).padStart(2, "0");

function stadiumPath(cx, top, bottom, radius) {
  const [left, right, upper, lower, r] = [cx - radius, cx + radius, top, bottom, radius].map(roundCoordinate);
  return `M${left} ${upper}A${r} ${r} 0 0 1 ${right} ${upper}V${lower}A${r} ${r} 0 0 1 ${left} ${lower}Z`;
}

// The region between two concentric stadiums, filled with the evenodd rule.
const ringPath = (cx, top, bottom, from, to) => stadiumPath(cx, top, bottom, to) + stadiumPath(cx, top, bottom, from);

// The geometry every link shares, from the note column: the panel's half width sets how far a neighbour's leg sits from a
// link's center (legOffset), the leg, lens and band set the radius, and the pitch places each neighbour's leg just inside
// the link so the two centerlines cross once above and once below.
function chainGeometry(column, tallest) {
  const half = LINK.band / 2;
  const panelHalf = column / 2 + PANEL.pad;
  const legOffset = panelHalf + LINK.clearance + half;
  const radius = legOffset + LINK.band + LINK.lens;
  const inner = radius - half;
  const outer = radius + half;
  const pitch = radius + legOffset;
  const badge = badgeDimensions(NUMBER.size).badgeSize;
  const topClear = Math.max(LINK.clearance, badge / 2 - half + LINK.clearance);
  const capRoom = Math.sqrt((panelHalf - PANEL.capInset) ** 2 - (column / 2) ** 2);
  const panelNeed = Math.max(0, tallest - 2 * capRoom) + 2 * panelHalf;
  const panelRoom = 2 * inner - topClear - LINK.clearance;
  const straight = evenCeil(Math.max(LINK.straight * outer, panelNeed - panelRoom));
  const rise = Math.sqrt(radius ** 2 - (pitch / 2) ** 2);
  const turn = Math.acos((rise ** 2 - (pitch / 2) ** 2) / radius ** 2);
  const crossing = Math.min(turn, Math.PI - turn);
  const shadeReach = Math.max(...WEAVE.shades.map((shade) => shade.reach));
  return {
    half, panelHalf, radius, inner, outer, pitch, badge, topClear, straight, rise,
    panelHeight: straight + panelRoom,
    cutReach: (LINK.band + WEAVE.gap + shadeReach) / Math.sin(crossing) + LINK.clearance,
  };
}

export function layoutInterlinkedChainCapsules({ steps }, measureText, options = {}) {
  const text = styleText(options);
  const style = { title: text.title, description: text.description, gap: text.gap };
  const notes = steps.map((step) => wrapTitleBlock(step, { maxWidth: NOTE.maxWidth, wordCap: NOTE.wordCap, measureText, style }));
  const column = evenCeil(Math.max(...notes.map((note) => note.width)));
  const tallest = Math.max(...notes.map((note) => note.height));
  const g = chainGeometry(column, tallest);

  const up = Math.max(g.radius + g.badge / 2, g.outer);
  const top = BODY.margin + up;
  const bottom = top + g.straight;
  const panelTop = top - g.inner + g.topClear;
  const noteTop = panelTop + (g.panelHeight - tallest) / 2;
  const centers = steps.map((_, index) => BODY.margin + g.outer + index * g.pitch);

  const links = centers.map((cx, index) => ({
    cx: roundCoordinate(cx),
    band: ringPath(cx, top, bottom, g.inner, g.outer),
    innerRim: ringPath(cx, top, bottom, g.inner, g.inner + MATERIAL.rim * LINK.band),
    outerRim: ringPath(cx, top, bottom, g.outer - MATERIAL.rim * LINK.band, g.outer),
    highlight: ringPath(cx, top, bottom, g.radius + MATERIAL.highlight[0] * LINK.band, g.radius + MATERIAL.highlight[1] * LINK.band),
    panel: { x: roundCoordinate(cx - g.panelHalf), y: roundCoordinate(panelTop), width: roundCoordinate(2 * g.panelHalf), height: roundCoordinate(g.panelHeight) },
    note: notes[index],
    noteY: roundCoordinate(noteTop),
    number: measureBadgeLabel(stepNumber(index), { size: NUMBER.size, measureText }),
    badge: { x: roundCoordinate(cx - g.badge / 2), y: roundCoordinate(top - g.radius - g.badge / 2) },
    cuts: [],
  }));

  // Each pair crosses twice, midway between their centers: the earlier link passes over at the top and under at the
  // bottom, so the under link at each crossing is cut where the over link's band runs.
  for (let index = 0; index + 1 < links.length; index++) {
    const x = roundCoordinate(centers[index] + g.pitch / 2);
    const reach = roundCoordinate(g.cutReach);
    links[index + 1].cuts.push({ over: index, center: [x, roundCoordinate(top - g.rise)], reach });
    links[index].cuts.push({ over: index + 1, center: [x, roundCoordinate(bottom + g.rise)], reach });
  }

  return {
    links,
    key: [g.radius, g.straight, steps.length],
    width: evenCeil(2 * BODY.margin + 2 * g.outer + (steps.length - 1) * g.pitch),
    height: evenCeil(bottom + g.outer + BODY.margin),
  };
}

// Every band is drawn whole and in one colour; at each crossing where it passes under, a mask removes the over band's
// footprint widened by the gap, and a soft contact shade lines the cut, so each pair is woven over at the top and under
// at the bottom whatever order the links are painted in.
export function InterlinkedChainCapsulesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors: roles } = theme;
  const lit = theme.mode !== "dark";
  const ink = lit ? roles.strong : roles.surface;
  const geometry = styleGeometry(options);
  const colors = seriesColors(layout.links.length, { palette: options.palette || roles.palette, theme });
  const ids = (kind, ...parts) => scopedId(`chain-capsule-${kind}`, [layout.width, layout.height, ...layout.key, ...parts]);
  const shadeScale = lit ? 1 : WEAVE.darkScale;

  return (
    <g>
      <defs>
        {layout.links.map((link, index) => (
          <React.Fragment key={index}>
            <clipPath id={ids("band", index)}><path d={link.band} clipRule="evenodd" /></clipPath>
            {link.cuts.map((cut) => (
              <clipPath key={cut.over} id={ids("cut", index, cut.over)}><circle cx={cut.center[0]} cy={cut.center[1]} r={cut.reach} /></clipPath>
            ))}
            <mask id={ids("under", index)} maskUnits="userSpaceOnUse" x={0} y={0} width={layout.width} height={layout.height}>
              <rect width={layout.width} height={layout.height} fill="white" />
              {link.cuts.map((cut) => (
                <path key={cut.over} d={layout.links[cut.over].band} fillRule="evenodd" fill="black" stroke="black" strokeWidth={2 * WEAVE.gap} clipPath={`url(#${ids("cut", index, cut.over)})`} />
              ))}
            </mask>
          </React.Fragment>
        ))}
      </defs>

      {layout.links.map((link, index) => (
        <Surface key={index} {...link.panel} radius="full" fill={accentTint(colors[index], theme)} />
      ))}

      {layout.links.map((link, index) => {
        const color = colors[index];
        return (
          <g key={index} mask={`url(#${ids("under", index)})`}>
            <path d={link.band} fillRule="evenodd" fill={color} />
            <path d={link.innerRim} fillRule="evenodd" fill={mixHex(color, ink, MATERIAL.innerMix)} />
            <path d={link.outerRim} fillRule="evenodd" fill={mixHex(color, ink, MATERIAL.outerMix)} />
            {lit && <path d={link.highlight} fillRule="evenodd" fill={mixHex(color, roles.surface, MATERIAL.highlightMix)} />}
            <g clipPath={`url(#${ids("band", index)})`}>
              {link.cuts.map((cut) => (
                <g key={cut.over} clipPath={`url(#${ids("cut", index, cut.over)})`}>
                  {WEAVE.shades.map((shade) => (
                    <path
                      key={shade.reach}
                      d={layout.links[cut.over].band}
                      fill="none"
                      stroke={ink}
                      strokeOpacity={roundCoordinate(shade.opacity * shadeScale)}
                      strokeWidth={2 * (WEAVE.gap + shade.reach)}
                    />
                  ))}
                </g>
              ))}
            </g>
          </g>
        );
      })}

      {layout.links.map((link, index) => (
        <Badge
          key={index}
          label={link.number}
          size={NUMBER.size}
          x={link.badge.x}
          y={link.badge.y}
          color={colors[index]}
          shape={geometry.iconShape}
          radius={geometry.iconRadius ?? "full"}
          shell={geometry.shell}
        />
      ))}

      {layout.links.map((link, index) => (
        <TitleBlock key={index} titleBlock={link.note} x={link.cx} y={link.noteY} anchor="middle" />
      ))}
    </g>
  );
}
