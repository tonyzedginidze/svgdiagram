import de from "./examples/de.js";
import es from "./examples/es.js";
import fr from "./examples/fr.js";
import ja from "./examples/ja.js";
import ptBR from "./examples/pt-BR.js";
import zhHans from "./examples/zh-Hans.js";
import { TEMPLATE_IDS, translatedTemplate } from "./examples/templates.js";

const translations = new Map(Object.entries({ de, es, fr, ja, "pt-BR": ptBR, "zh-Hans": zhHans }));

// Keep graph identities, connections and icon choices shared. Only visible wording varies by language.
function bakery({ bakery }) {
  const quadrant = ([label, ...points]) => ({ label, points });
  return {
    title: bakery.title,
    strengths: quadrant(bakery.strengths),
    weaknesses: quadrant(bakery.weaknesses),
    opportunities: quadrant(bakery.opportunities),
    threats: quadrant(bakery.threats),
  };
}

function order({ order }) {
  const node = (id, kind) => ({ id, kind, label: order[id] });
  return {
    title: order.title,
    nodes: [
      node("received", "start"), node("check", "process"), node("stock", "decision"),
      node("restock", "process"), node("charge", "process"), node("paid", "decision"),
      node("notify", "process"), node("cancelled", "end"), node("ship", "process"), node("delivered", "end"),
    ],
    edges: [
      { from: "received", to: "check" },
      { from: "check", to: "stock" },
      { from: "stock", to: "charge", label: order.yes },
      { from: "stock", to: "restock", label: order.no },
      { from: "restock", to: "charge" },
      { from: "charge", to: "paid" },
      { from: "paid", to: "ship", label: order.yes },
      { from: "paid", to: "notify", label: order.no },
      { from: "notify", to: "cancelled" },
      { from: "ship", to: "delivered" },
    ],
  };
}

function architecture({ saas }) {
  const [clients, edge, services, data] = saas.layers;
  const node = (layer, id, icon) => {
    const [label, description] = saas[id];
    return { id, label, description, layer, icon };
  };
  return {
    title: saas.title,
    layers: saas.layers.map((name) => ({ name })),
    nodes: [
      node(clients, "web", "thesvg-color:react-light"), node(clients, "ios", "thesvg-color:swift"),
      node(edge, "cdn", "thesvg-color:cloudflare"),
      node(services, "auth", "thesvg-color:auth0"), node(services, "api", "tabler:api"),
      node(services, "worker", "tabler:server-cog"),
      node(data, "pg", "thesvg-color:postgresql"), node(data, "redis", "thesvg-color:redis"),
      node(data, "search", "thesvg-color:elasticsearch"),
    ],
    edges: [
      { from: "web", to: "cdn" }, { from: "ios", to: "cdn" },
      { from: "cdn", to: "auth" }, { from: "cdn", to: "api" },
      { from: "api", to: "pg" }, { from: "api", to: "redis" }, { from: "api", to: "search" },
      { from: "worker", to: "redis" }, { from: "worker", to: "pg" },
    ],
  };
}

function launch({ launch }) {
  const icons = ["search", "pencil", "test-pipe", "shield-check", "rocket", "chart-line"];
  return {
    title: launch.title,
    milestones: launch.milestones.map(([date, title, description], i) => ({ date, title, description, icon: "tabler:" + icons[i] })),
  };
}

function research({ research }) {
  const icons = ["help", "users", "search", "clipboard", "target"];
  return {
    title: research.title,
    topic: research.topic,
    branches: research.branches.map(([label, ...points], i) => ({ label, points, icon: "tabler:" + icons[i] })),
  };
}

function bread({ bread }) {
  const icons = ["scale", "bowl-spoon", "clock", "hand-stop", "bread"];
  return {
    title: bread.title,
    steps: bread.steps.map(([label, description], i) => ({ label, description, icon: "tabler:" + icons[i] })),
  };
}

function services({ services }) {
  const node = (id, icon) => {
    const [label, description] = services[id];
    return { id, label, description, icon };
  };
  return {
    title: services.title,
    nodes: [
      node("gateway", "tabler:api"), node("orders", "tabler:shopping-cart"),
      node("payments", "tabler:credit-card"), node("inventory", "tabler:packages"),
      node("notify", "tabler:bell"), node("kafka", "thesvg-color:apache-kafka-light"),
      node("db", "thesvg-color:postgresql"),
    ],
    edges: [
      { from: "gateway", to: "orders", label: "REST" },
      { from: "orders", to: "payments", label: "gRPC" },
      { from: "orders", to: "inventory", label: "gRPC" },
      { from: "payments", to: "orders", label: services.event },
      { from: "orders", to: "db", label: "SQL" },
      { from: "payments", to: "kafka", label: services.event },
      { from: "kafka", to: "notify", label: services.event },
      { from: "inventory", to: "kafka", label: services.event },
    ],
  };
}

function password({ password, order: { yes, no } }) {
  const node = (id, kind, icon) => ({ id, kind, label: password[id], ...(icon && { icon: "tabler:" + icon }) });
  return {
    title: password.title,
    nodes: [
      node("forgot", "start", "lock-question"), node("enter-email", "process", "mail"),
      node("exists", "decision"), node("send-link", "process", "send"),
      node("mfa", "decision"), node("verify-code", "process", "device-mobile"),
      node("set-password", "process", "key"), node("signed-in", "end", "circle-check"),
      node("generic-message", "process", "message-circle"), node("closed", "end", "circle-x"),
    ],
    edges: [
      { from: "forgot", to: "enter-email" }, { from: "enter-email", to: "exists" },
      { from: "exists", to: "send-link", label: yes }, { from: "exists", to: "generic-message", label: no },
      { from: "generic-message", to: "closed" }, { from: "send-link", to: "mfa" },
      { from: "mfa", to: "set-password", label: no }, { from: "mfa", to: "verify-code", label: yes },
      { from: "verify-code", to: "set-password" }, { from: "set-password", to: "signed-in" },
    ],
  };
}

const examples = new Map([
  ["swot-quadrant-letter-badges-bullets", bakery],
  ["flowchart-top-down-diamonds-side-branches", order],
  ["architecture-layered-bands-logo-service-cards", architecture],
  ["timeline-zigzag-icon-cards", launch],
  ["mind-map-radial-curved-branches-leaf-rails", research],
  ["process-accordion-ribbon-hexagons", bread],
  ["architecture-dependency-graph-labeled-links-logo-nodes", services],
  ["flowchart-horizontal-icon-steps-side-branches", password],
]);

export const LOCALIZED_DESIGNS = Object.freeze([...examples.keys(), ...TEMPLATE_IDS]);

export function localizedExample(designId, language) {
  const copy = translations.get(language);
  if (!copy) return null;
  const generate = examples.get(designId);
  return generate ? generate(copy) : translatedTemplate(designId, copy.templates, language);
}
