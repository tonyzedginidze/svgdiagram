// Browsing categories, named the way people look for diagrams. The examples list the diagrams a category covers; the
// description introduces its public template page. The list is flat and open: add a category when a design needs one. A design lists one or more categories in design.json.
export const DESIGN_CATEGORIES = Object.freeze([
  { id: "comparison", title: "Comparison", examples: "versus, pros/cons, before/after, this vs that vs that", description: "Put two or three options side by side so readers see what differs and what they share, from product versus product to before and after." },
  { id: "table", title: "Table", examples: "feature table, comparison table, data table", description: "Arrange values in rows and columns for feature lists, specifications, and scored comparisons that need to be scanned quickly." },
  { id: "pricing", title: "Pricing", examples: "pricing tiers, plan comparison", description: "Lay out plans and tiers with their prices and what each one includes, ready for a pricing page, sales deck, or proposal." },
  { id: "timeline", title: "Timeline", examples: "horizontal/vertical timeline, history, milestones", description: "Show events, milestones, or phases in time order, from a company history to a project plan or an incident review." },
  { id: "roadmap", title: "Roadmap", examples: "quarters/phases, now/next/later", description: "Plan work across quarters, phases, or now, next, and later columns so a team and its stakeholders see what comes when." },
  { id: "process", title: "Process", examples: "numbered steps, how-it-works, onboarding steps", description: "Explain how something works as a sequence of numbered steps, such as an onboarding flow, a method, or a how-to guide." },
  { id: "funnel", title: "Funnel", examples: "sales funnel, conversion funnel", description: "Show how a group narrows from stage to stage, as in a sales, marketing, or hiring funnel with its conversion figures." },
  { id: "cycle", title: "Cycle", examples: "lifecycle, loop, flywheel", description: "Draw a loop of stages that repeats, such as a product lifecycle, a feedback loop, or a growth flywheel." },
  { id: "flowchart", title: "Flowchart", examples: "decisions, yes/no paths, workflow", description: "Map a workflow with its decisions and branching paths, so readers can follow what happens at each yes or no." },
  { id: "architecture", title: "Architecture", examples: "system diagram, services, data pipeline", description: "Diagram a system's layers, services, and data flow for technical documentation, design reviews, and onboarding." },
  { id: "org-chart", title: "Org chart", examples: "organization chart, team structure, reporting lines", description: "Show team structure and reporting lines, from a small team to a department with several levels." },
  { id: "tree", title: "Tree", examples: "hierarchy, taxonomy, decision tree", description: "Break one subject down into branches and leaves for hierarchies, taxonomies, and decision trees." },
  { id: "mind-map", title: "Mind map", examples: "central topic with branches", description: "Start from a central topic and branch out into related ideas for brainstorming, planning, and study notes." },
  { id: "pyramid", title: "Pyramid", examples: "levels, hierarchy of needs", description: "Stack levels from a broad base to a narrow top to show priority, maturity, or a hierarchy of needs." },
  { id: "layers", title: "Layers", examples: "tech stack, layered model", description: "Present a model as stacked or nested layers, such as a technology stack, a security model, or concentric rings of influence." },
  { id: "matrix", title: "Matrix", examples: "2×2 quadrant, impact/effort, priority grid", description: "Sort items into a grid of quadrants, such as impact versus effort or urgent versus important, to set priorities." },
  { id: "swot", title: "SWOT", examples: "strengths, weaknesses, opportunities, threats", description: "Summarize strengths, weaknesses, opportunities, and threats in four quadrants for strategy work and planning." },
  { id: "venn", title: "Venn", examples: "two or three overlapping circles", description: "Show where two or three sets overlap and what belongs to only one of them." },
  { id: "hub-and-spoke", title: "Hub & spoke", examples: "central idea with satellites, ecosystem", description: "Place a central idea, product, or platform in the middle with the parts, partners, or integrations around it." },
  { id: "stats", title: "Stats", examples: "KPI cards, big numbers, metric highlights", description: "Highlight key numbers and metrics with their labels and changes for reports, dashboards, and slides." },
  { id: "chart", title: "Chart", examples: "bar, progress, donut, simple data", description: "Turn small sets of data into bar, progress, or donut charts that stay legible in documents and decks." },
  { id: "map", title: "Map", examples: "territories, market coverage, office networks, geographic hubs", description: "Show geographic locations, territories, and supplied connections for market coverage, regional operations, and office networks." },
  { id: "list", title: "List", examples: "icon list, checklist, key points", description: "Present key points, checklists, and takeaways as structured lists with icons and short descriptions." },
  { id: "cards", title: "Cards", examples: "card grid, features, services", description: "Group features, services, or ideas into a grid or row of cards, each with an icon, a title, and a description." },
  { id: "journey", title: "Journey", examples: "customer journey, user flow stages", description: "Follow a customer or user through the stages of an experience, with touchpoints and how they feel at each step." },
  { id: "anatomy", title: "Anatomy", examples: "labeled parts, callouts around an object", description: "Label the parts of a product, device, document, or concept with callouts around a central subject." },
  { id: "framework", title: "Framework", examples: "canvas models, pillars, principles", description: "Present a model or method as pillars, canvases, or principles that a team can apply." },
].map(Object.freeze));

export const DESIGN_CATEGORY_IDS = Object.freeze(DESIGN_CATEGORIES.map(({ id }) => id));

export function assertDesignCategories(categories, owner) {
  if (!Array.isArray(categories) || !categories.length) throw new TypeError(`${owner} needs a non-empty categories list`);
  for (const category of categories) {
    if (!DESIGN_CATEGORY_IDS.includes(category)) throw new TypeError(`${owner} has an unknown category ${JSON.stringify(category)}; known: ${DESIGN_CATEGORY_IDS.join(", ")}`);
  }
  if (new Set(categories).size !== categories.length) throw new TypeError(`${owner} lists a category twice`);
  return categories;
}
