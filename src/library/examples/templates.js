// The non-translatable parts of the canonical examples. The locale files contain only editable wording.
// Keep the two trees in sync with their fixtures; the tests check IDs, links, numbers and styling.
const icons = (...names) => names.map(name => ({ icon: "tabler:" + name }));

const layouts = {
  "steps-left-rail-numbered-icon-cards": { steps: icons("download", "key", "server", "database", "git-pull-request") },
  "versus-top-icon-tinted-checklist": { sides: icons("key", "home") },
  "scorecard-table-rating-dots-total-chips": {
    scoreMax: 5,
    candidates: [
      { name: "Figma", scores: [5, 4, 5, 3] },
      { name: "Sketch", scores: [3, 3, 4, 4] },
      { name: "Penpot", scores: [3, 2, 3, 5] },
      { name: "Framer", scores: [4, 5, 2, 3] },
    ],
  },
  "pricing-tier-cards-raised-checklist": { tiers: [{ price: "$0" }, { price: "$24" }, {}], highlight: { tier: 1 } },
  "roadmap-swimlanes-period-columns-bars": {
    lanes: icons("device-mobile", "server", "chart-line"),
  },
  "funnel-stacked-right-callouts": {
    stages: [
      { icon: "tabler:eye", value: 48200 },
      { icon: "tabler:user-plus", value: 3860 },
      { icon: "tabler:users", value: 1240 },
      { icon: "tabler:credit-card", value: 412 },
    ],
  },
  "cycle-ring-icon-nodes-outer-labels": { stages: icons("search", "target", "pencil", "code", "rocket", "chart-line") },
  "org-chart-top-down-stacked-initials-cards": {
    nodes: [
      { id: "ceo", name: "Maya Chen" },
      { id: "cto", parent: "ceo", name: "Daniel Okafor" },
      { id: "eng-manager", parent: "cto", name: "Priya Nair" },
      { id: "staff-eng", parent: "cto", name: "Tom Becker" },
      { id: "platform", parent: "cto", name: "Lena Park" },
      { id: "cpo", parent: "ceo", name: "Sofia Alvarez" },
      { id: "designer", parent: "cpo", name: "Jonas Weber" },
      { id: "pm", parent: "cpo", name: "Aisha Rahman" },
      { id: "coo", parent: "ceo", name: "Marcus Hill" },
      { id: "success", parent: "coo", name: "Elena Rossi" },
      { id: "finance", parent: "coo", name: "Kenji Sato" },
    ],
  },
  "tree-left-right-curved-links-leaf-pills": {
    nodes: [
      { id: "root" },
      { id: "iaas", parent: "root" }, { id: "vm", parent: "iaas" }, { id: "block", parent: "iaas" }, { id: "vpc", parent: "iaas" },
      { id: "paas", parent: "root" }, { id: "app", parent: "paas" }, { id: "db", parent: "paas" }, { id: "queue", parent: "paas" },
      { id: "serverless", parent: "root" }, { id: "fn", parent: "serverless" }, { id: "edge", parent: "serverless" },
      { id: "saas", parent: "root" }, { id: "email", parent: "saas" }, { id: "crm", parent: "saas" }, { id: "analytics", parent: "saas" },
    ],
  },
  "pyramid-numbered-levels-inner-descriptions": {},
  "layers-iceberg-visible-hidden": {},
  "matrix-priority-quadrants-task-pills": {
    quadrants: [
      { position: "top-left", icon: "tabler:bolt" }, { position: "top-right", icon: "tabler:calendar-event" },
      { position: "bottom-left", icon: "tabler:users" }, { position: "bottom-right", icon: "tabler:trash" },
    ],
    tasks: [
      "top-left", "top-left", "top-left", "top-right", "top-right", "top-right", "top-right",
      "bottom-left", "bottom-left", "bottom-left", "bottom-right", "bottom-right",
    ].map(quadrant => ({ quadrant })),
  },
  "venn-two-circles-exclusive-shared-lists": {},
  "hub-center-disc-radial-icon-cards": {
    hub: { icon: "tabler:user-circle" },
    satellites: icons("speakerphone", "briefcase", "headset", "layout-dashboard", "coin", "chart-dots"),
  },
  "stats-card-row-delta-pills": {
    cards: [
      { value: 48200, icon: "tabler:currency-dollar", delta: 12.4, direction: "up", deltaUnit: "%", tone: "positive" },
      { value: 12400, icon: "tabler:users", delta: 320, direction: "up" },
      { value: 0.031, icon: "tabler:user-minus", delta: 0.4, direction: "down", tone: "positive" },
    ],
  },
  "bar-chart-horizontal-left-labels-end-values": {
    prefix: "$", suffix: "M", bars: [4.8, 3.6, 2.9, 1.4, 0.7].map(value => ({ value })),
  },
  "map-itinerary-atlas": {
    nodes: [
      { latitude: 38.72, longitude: -9.14 }, { latitude: 14.92, longitude: -23.51 },
      { latitude: -8.05, longitude: -34.88 }, { latitude: -34.9, longitude: -56.16 },
    ],
  },
  "key-points-two-columns-tinted-icons": { points: icons("mail", "user", "message-circle", "search", "users", "chart-line") },
  "cards-grid-top-icon-features": { cards: icons("bolt", "shield-check", "chart-line", "users", "plug-connected", "wifi-off") },
  "journey-stage-columns-touchpoints-emotion-curve": {
    stages: [
      { icon: "tabler:eye", feeling: "positive" }, { icon: "tabler:search", feeling: "neutral" },
      { icon: "tabler:shopping-cart", feeling: "negative" }, { icon: "tabler:truck", feeling: "very-negative" },
      { icon: "tabler:armchair", feeling: "very-positive" },
    ],
  },
  "anatomy-center-subject-side-callouts-markers": { subject: { icon: "tabler:device-watch" } },
  "framework-pillars-roof-foundation-icon-points": { pillars: icons("shield-check", "rocket", "lock", "leaf") },
};

export const TEMPLATE_IDS = Object.freeze(Object.keys(layouts));

// Each entry has only one level of lists or objects plus text. Copy both halves so editor changes
// can't affect the next request, including nested arrays such as scores, points and touchpoints.
export function translatedTemplate(id, templates, language) {
  if (!templates || !Object.hasOwn(templates, id) || !Object.hasOwn(layouts, id)) return null;
  const result = structuredClone(templates[id]);
  for (const [field, fixed] of Object.entries(structuredClone(layouts[id]))) {
    if (Array.isArray(fixed)) result[field] = fixed.map((row, i) => ({ ...result[field][i], ...row }));
    else if (typeof fixed === "object") Object.assign(result[field], fixed);
    else result[field] = fixed;
  }
  // Only these two schemas display values as text. Numeric chart inputs stay numeric.
  const display = (value, options) => value.toLocaleString(language, options).replace(/[\u00a0\u202f]/g, " ");
  if (id === "funnel-stacked-right-callouts") {
    for (const stage of result.stages) stage.value = display(stage.value);
  }
  if (id === "stats-card-row-delta-pills") {
    const [revenue, active, churn] = result.cards;
    revenue.value = display(revenue.value, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
    active.value = display(active.value);
    churn.value = display(churn.value, { style: "percent", maximumFractionDigits: 1 });
  }
  // The roadmap uses visible names as references. Resolve them after translation.
  if (id === "roadmap-swimlanes-period-columns-bars") {
    const schedule = [[0, 0, 1], [0, 2, 2], [0, 3, 3], [1, 0, 0], [1, 1, 3], [1, 1, 2], [2, 0, 1], [2, 2, 3]];
    result.initiatives.forEach((item, i) => {
      const [lane, start, end] = schedule[i];
      item.lane = result.lanes[lane].name;
      item.start = result.periods[start];
      item.end = result.periods[end];
    });
  }
  return result;
}
