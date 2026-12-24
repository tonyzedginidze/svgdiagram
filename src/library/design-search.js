import { DESIGN_CATEGORIES } from "./design-categories.js";
import { foldSearchText, searchTerms } from "./search/vocabulary.js";
export { localizedCategoryName } from "./search/vocabulary.js";

// A usageNote lists what a design is for followed by "Not for ..." exclusions; only the positive part describes it.
const positiveUsageNote = (note) => (note ?? "").split(/\.\s*Not\b|^\s*Not\b/i)[0];

// Normalize common compound terms and punctuation so "mindmap", "orgchart", "ci/cd", and "2×2" match cleanly.
const COMPOUND_REWRITES = [
  [/\bci\s*[/&-]\s*cd\b/g, "cicd ci cd"],
  [/\bci\s+cd\b/g, "cicd ci cd"],
  [/\bcicd\b/g, "cicd ci cd"],
  [/\boauth\s*2(?:\.0)?\b/g, "oauth oauth2"],
  [/\bmind\s*-?\s*maps?\b/g, "mind map mindmap"],
  [/\borg\s*-?\s*charts?\b/g, "org chart orgchart"],
  [/\bflow\s*-?\s*charts?\b/g, "flowchart flow chart"],
  [/\bswim\s*-?\s*lanes?\b/g, "swimlane swim lane"],
  [/\bpub\s*[/&-]\s*sub\b/g, "pubsub pub sub"],
  [/\b2\s*[x×]\s*2\b/g, "2x2 quadrant matrix"],
  [/\ber\s+diagrams?\b/g, "erd entity relationship"],
  [/\be-?r-?d\b/g, "erd entity relationship"],
  [/\bpros\s*[/&-]\s*cons\b/g, "pros cons"],
  [/\bhub\s*[/&-]\s*spoke\b/g, "hub spoke"],
  [/\buse\s*-?\s*cases?\b/g, "use case"],
  [/\bwire\s*-?\s*flows?\b/g, "wireflow user flow"],
];

function normalizeText(text) {
  let value = (text ?? "").toLowerCase();
  for (const [pattern, replacement] of COMPOUND_REWRITES) {
    value = value.replace(pattern, replacement);
  }
  return value;
}

const STEM_LENGTH = 6;
const STOP_WORDS = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "is", "it", "of", "on", "or", "the", "to", "with"]);
// Generic catalog words that add noise when paired with a specific intent (e.g. "sequence diagram", "org chart template").
const QUERY_NOISE_WORDS = new Set(["diagram", "diagrams", "template", "templates", "layout", "layouts"]);

function stemWord(word) {
  const singular = word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
  return singular.slice(0, STEM_LENGTH);
}

// The words of a text reduced to what related forms share: no plural ending, and a long word cut to its opening
// letters, so "timelines" finds a timeline and "compare" a comparison.
function tokenize(text) {
  return normalizeText(text).split(/[^a-z0-9]+/).filter((word) => word && !STOP_WORDS.has(word));
}

function wordStems(text) {
  return new Set(tokenize(text).map(stemWord));
}

function queryStems(query) {
  const raw = tokenize(query);
  const meaningful = raw.filter((word) => !QUERY_NOISE_WORDS.has(word));
  const chosen = meaningful.length ? meaningful : raw;
  return [...new Set(chosen.map(stemWord))];
}

// Domain and use-case vocabulary that users type when searching for specific templates whose titles describe visual form.
const CATEGORY_SYNONYMS = Object.freeze({
  architecture: "system design cloud infra infrastructure tech stack backend microservices topology",
  comparison: "versus vs compare tradeoff pros cons before after alternative",
  cycle: "loop lifecycle flywheel feedback circular recurring agile sprint",
  flowchart: "workflow flow chart decision branching approval logic bpmn swimlane process",
  framework: "model canvas pillars principles strategy methodology",
  funnel: "conversion pipeline sales marketing hiring stages dropoff",
  "hub-and-spoke": "ecosystem network integrations central platform radial",
  journey: "user flow user journey customer journey ux experience touchpoints onboarding service blueprint",
  layers: "stack tech stack tiers architecture concentric osi security",
  list: "checklist bullet key points takeaways summary",
  map: "geographic world regions territories locations",
  matrix: "2x2 quadrant grid prioritization eisenhower rubric",
  "mind-map": "mindmap brainstorm concept map idea web notes",
  "org-chart": "orgchart organization chart hierarchy team structure reporting company",
  pricing: "plans tiers subscription packages saas",
  process: "steps workflow pipeline onboarding procedure sop stages",
  pyramid: "hierarchy maturity levels maslow tiers",
  roadmap: "product roadmap release plan quarters milestones backlog",
  stats: "kpi metrics numbers okr dashboard highlights",
  swot: "swot analysis tows strengths weaknesses opportunities threats",
  table: "grid specs feature matrix scorecard comparison table",
  timeline: "chronology history schedule milestones calendar",
  tree: "hierarchy taxonomy branching breakdown",
  venn: "venn diagram overlap sets intersection circles",
});

// High-intent use-case aliases attached to specific published templates so queries like "oauth flow", "erd", "ci/cd",
// "kanban", and "c4" surface the exact right layouts first.
const DESIGN_ALIASES = Object.freeze({
  "sequence-lifelines-ordered-labeled-messages":
    "oauth oauth2 oidc sso auth authentication authorization jwt token login flow auth flow oauth flow signup logout handshake webhook api call request response payment checkout interaction uml sequence diagram",
  "architecture-request-path-numbered-hops-labeled-links-logo-nodes":
    "oauth auth login request flow lifecycle api flow gateway proxy cdn backend http rest grpc webhook ci cd cicd pipeline deploy",
  "architecture-trust-zones-ordered-panels-guard-labels-logo-nodes":
    "oauth auth authentication authorization security zero trust firewall dmz iam boundary",
  "architecture-pipeline-stage-columns-labeled-links":
    "ci cd cicd devops build test deploy release pipeline etl data pipeline ingestion transform streaming",
  "architecture-event-hub-broker-bar-topic-pills-logo-nodes":
    "kafka rabbitmq sqs pubsub pub sub event driven queue message broker async webhook streaming",
  "architecture-dependency-graph-labeled-links-logo-nodes":
    "microservices service map system design backend dependency topology api graph",
  "architecture-layered-bands-logo-service-cards":
    "tech stack system design n-tier layered architecture frontend backend database infra",
  "architecture-grouped-panels-region-boundary-logo-nodes":
    "aws gcp azure cloud vpc subnet kubernetes k8s cluster region deployment infra",
  "architecture-nested-containers-routed-links-logo-nodes":
    "c4 container docker kubernetes k8s vpc cluster nested architecture system design",
  "architecture-context-center-system-labeled-relations-logo-nodes":
    "c4 context system design ecosystem external actors integrations",
  "architecture-environments-parallel-lanes-aligned-rows-logo-nodes":
    "dev staging prod environments deployment ci cd cicd release promotion",
  "entity-relationship-field-boxes-cardinality-links":
    "erd er diagram entity relationship database schema db sql postgres mysql tables data model relations primary foreign key",
  "state-machine-rounded-states-labeled-transitions":
    "fsm state machine state diagram lifecycle status workflow transitions uml order status",
  "flowchart-top-down-diamonds-side-branches":
    "flowchart workflow approval flow decision logic onboarding auth login flow oauth flow process chart",
  "flowchart-horizontal-icon-steps-side-branches":
    "flowchart workflow ci cd cicd pipeline release flow approval process",
  "flowchart-swimlanes-actor-rows-step-cards":
    "swimlane bpmn cross functional handoff roles workflow process actors",
  "flowchart-isometric-horizontal-swimlanes-owner-handoffs":
    "swimlane bpmn cross functional handoff roles workflow",
  "decision-tree-top-down-answer-pills-outcome-cards":
    "decision tree troubleshooting routing logic yes no branching flow",
  "roadmap-now-next-later-card-columns":
    "kanban board backlog agile sprint columns triage product roadmap",
  "matrix-work-state-pools-capacity-rails":
    "kanban board wip limits agile sprint columns workflow",
  "status-table-icon-rows-pills":
    "kanban tracker status board sprint tasks",
  "table-raci-tasks-roles-assignment-codes":
    "raci responsibility matrix roles governance",
  "roadmap-swimlanes-period-columns-bars":
    "gantt project schedule release plan agile roadmap",
  "gantt-phase-summary-bars-task-progress-fills-current-period":
    "gantt chart project schedule timeline milestones",
  "roadmap-gantt-shared-axis-load-histogram":
    "gantt resource allocation capacity schedule",
  "journey-chevron-lanes-emotion-wave":
    "user flow ux customer journey experience onboarding",
  "journey-stage-columns-touchpoints-emotion-curve":
    "user flow ux customer journey experience onboarding",
  "journey-map-grid-stage-columns-lanes":
    "user flow ux service blueprint customer journey",
  "journey-service-blueprint-linked-visibility-bays":
    "service blueprint ux user flow frontstage backstage",
  "pricing-tier-cards-raised-checklist":
    "pricing table saas plans subscription tiers",
  "feature-table-raised-column-marks":
    "comparison matrix feature matrix pricing table",
  "network-diagram-circular-group-arcs-weighted-chord-links":
    "network topology chord graph connections",
  "project-critical-path-network":
    "pert cpm critical path project schedule dependencies",
  "strategy-wardley-landscape":
    "wardley map strategy value chain evolution",
  "process-pipeline-valve-checkpoints":
    "ci cd cicd release gates pipeline checkpoints",
});

const categoriesOf = (design) => DESIGN_CATEGORIES.filter(({ id }) => (design.categories ?? []).includes(id));

// Where a query word counts: primary category, title, and curated use-case aliases name what the design is;
// category examples/synonyms capture how people ask for it; description/usageNote supply domain specifics.
const FIELD_WEIGHTS = [
  [(design) => design.categories?.[0], 6],
  [(design) => (design.categories ?? []).slice(1).join(" "), 4],
  [(design) => design.title, 4.5],
  [(design) => DESIGN_ALIASES[design.id] ?? "", 4.5],
  [(design) => design.id, 3],
  [(design) => categoriesOf(design).map(({ examples }) => examples).join(" "), 3],
  [(design) => (design.categories ?? []).map((id) => CATEGORY_SYNONYMS[id] ?? "").join(" "), 2.5],
  [(design) => design.description, 1.5],
  [(design) => categoriesOf(design).map(({ description }) => description).join(" "), 1],
  [(design) => positiveUsageNote(design.usageNote), 1.5],
];

const designIndexCache = new WeakMap();

function indexDesign(design) {
  let cached = designIndexCache.get(design);
  if (cached) return cached;
  cached = FIELD_WEIGHTS.map(([read, weight]) => {
    const stems = wordStems(read(design));
    return { stems, list: [...stems], weight };
  });
  designIndexCache.set(design, cached);
  return cached;
}

// Match an exact stem at full weight, or a 4+ letter word-start prefix (e.g. "arch" -> "archit", "sequ" -> "sequen")
// at a small discount so live typing finds templates immediately without matching short words like "pro" to "process".
function fieldMatchesStem(field, stem) {
  if (field.stems.has(stem)) return 1;
  if (stem.length >= 4) {
    for (const candidate of field.list) {
      if (candidate.startsWith(stem)) return 0.85;
    }
  }
  return 0;
}

function designWeightForStem(indexed, stem) {
  let max = 0;
  let sum = 0;
  for (const field of indexed) {
    const match = fieldMatchesStem(field, stem);
    if (match > 0) {
      const value = field.weight * match;
      if (value > max) max = value;
      sum += value;
    }
  }
  return max + (sum - max) * 0.15;
}

// Avoid normalizing the whole localized catalog on each keystroke.
const normalizedTitles = new WeakMap();
function names(design) {
  const { localizedTitle, exampleTitle } = design;
  const cached = normalizedTitles.get(design);
  if (cached && cached.localizedTitle === localizedTitle && cached.exampleTitle === exampleTitle) return cached;
  const entry = {
    localizedTitle, exampleTitle,
    title: localizedTitle ? foldSearchText(localizedTitle) : "",
    example: exampleTitle ? foldSearchText(exampleTitle) : "",
  };
  normalizedTitles.set(design, entry);
  return entry;
}

// Check the local title before falling back to the original, positive English fields.
export function designMatchesQuery(design, query) {
  if (!query?.trim()) return true;
  const { categories, normalized, text } = searchTerms(query);
  const { title, example } = names(design);
  if (normalized && (title.includes(normalized) || example.includes(normalized))) return true;
  if (categories.size && !design.categories?.some((id) => categories.has(id))) return false;
  const words = tokenize(text);
  if (!words.length) return categories.size > 0;
  const tokens = tokenize([
    design.id,
    design.title,
    design.description,
    positiveUsageNote(design.usageNote),
    DESIGN_ALIASES[design.id],
    ...(design.categories ?? []),
  ].filter(Boolean).join(" "));
  return words.every((word) => {
    const stem = stemWord(word);
    return tokens.some((token) => token === word || token.startsWith(word) || (stem.length >= 3 && stemWord(token).startsWith(stem)));
  });
}

// The share of the best design's score a design needs to be listed, so a search does not trail off into designs that
// only share a common word with it.
const RELEVANCE_FLOOR = 0.4;

// Some localized names (e.g. German "Matrix") have the same spelling as an English category.
const englishCategoryNames = new Map(DESIGN_CATEGORIES.flatMap(({ id, title }) => [
  [foldSearchText(title), id], [id.replaceAll("-", ""), id],
]));

// Exact titles always win. Category searches prefer the category over fragments of unrelated titles.
export function rankDesigns(designs, query) {
  if (!query?.trim()) return designs;
  const { categories, normalized, text } = searchTerms(query);
  const stems = queryStems(text);
  const englishCategory = englishCategoryNames.get(normalized);
  const categoryOnly = (categories.size && !stems.length) || englishCategory;
  const exact = [], examples = [], partial = [], candidates = [];
  for (const design of designs) {
    const { title, example } = names(design);
    if (title && title === normalized) {
      exact.push(design);
      continue;
    }
    if (example && example === normalized) {
      examples.push(design);
      continue;
    }
    if (normalized && (title.includes(normalized) || example.includes(normalized))) {
      partial.push(design);
      if (!categoryOnly) continue;
    }
    if (!categories.size || design.categories?.some((id) => categories.has(id))) candidates.push(design);
  }
  let matches = stems.length ? rankByStems(candidates, stems) : [];
  if (!matches.length && categories.size) {
    // Keep the entire matching category, with the most representative layouts first.
    const ranked = rankByStems(candidates, queryStems([...categories].join(" ")));
    matches = [...new Set([...ranked, ...candidates])];
  }
  if (englishCategory) {
    // Keep the order within each group. "Chart" should lead with charts, not flowcharts.
    const belongs = design => design.categories?.includes(englishCategory);
    matches = [...matches.filter(belongs), ...matches.filter(design => !belongs(design))];
  }
  if (categoryOnly && partial.length) return [...exact, ...examples, ...new Set([...matches, ...partial])];
  return [...exact, ...examples, ...partial, ...matches];
}

// A word counts by its strongest field plus a small bonus for repeating in others, weighted by rarity and how many
// query words matched. Equal designs keep their given order.
function rankByStems(designs, stems) {
  const indexedDesigns = designs.map(indexDesign);
  const rarity = stems.map((stem) => {
    let carriers = 0;
    for (const indexed of indexedDesigns) {
      if (designWeightForStem(indexed, stem) > 0) carriers++;
    }
    return carriers ? Math.log(1 + designs.length / carriers) : 0;
  });
  const scored = designs.map((design, index) => {
    const indexed = indexedDesigns[index];
    let score = 0;
    let matched = 0;
    for (let at = 0; at < stems.length; at++) {
      const weight = designWeightForStem(indexed, stems[at]);
      if (weight > 0) {
        matched++;
        score += rarity[at] * weight;
      }
    }
    const coverage = stems.length > 1 ? 0.5 + 0.5 * (matched / stems.length) : 1;
    return { design, score: score * coverage };
  });
  const best = Math.max(0, ...scored.map(({ score }) => score));
  if (best <= 0) return [];
  return scored
    .filter(({ score }) => score > 0 && score >= best * RELEVANCE_FLOOR)
    .sort((left, right) => right.score - left.score)
    .map(({ design }) => design);
}
