const MAX_SVG_SIZE = 300000;
const MAX_NESTED_SVG_DIMENSION = 5000;
const ALLOWED_SVG_ELEMENTS = new Set(`svg g defs path circle ellipse line polygon polyline rect text tspan textpath title desc metadata style pattern lineargradient radialgradient stop mask clippath symbol use image`.split(" "));
const FORBIDDEN_SVG_ELEMENTS = new Set(["script", "foreignobject"]);
const PARAGRAPH_ATTRIBUTES = new Set(["x", "y", "width", "height", "transform", "id", "class", "opacity"]);
const PARAGRAPH_TEXT_ATTRIBUTES = new Set(["xmlns", "style"]);
const PARAGRAPH_STYLES = new Set(["font-size", "font-weight", "line-height", "letter-spacing", "color", "text-align"]);
const SVG_REFERENCE_ATTRIBUTES = new Set(["fill", "stroke", "clip-path", "mask", "cursor"]);

function svgSafetyError(message) {
  const error = new Error(message);
  error.code = "creative_source_error";
  return error;
}

function assertSafeCss(value) {
  if (/javascript\s*:/i.test(value)) throw svgSafetyError("JavaScript URLs are not allowed in SVG");
  if (/@import|url\(\s*(['"]?)(?!#|data:image\/(?:png|jpeg|webp);base64,)[^)]+\)/i.test(value)) {
    throw svgSafetyError("External stylesheets and assets are not allowed in creative SVG");
  }
}

// Tokenizes rendered body markup and rejects anything outside the static, measurable SVG subset.
export function assertSafeBodySvg(svg, { allowTextParagraphs = false } = {}) {
  if (svg.length > MAX_SVG_SIZE) throw svgSafetyError(`Rendered SVG exceeds ${MAX_SVG_SIZE} characters`);
  const tokens = svg.match(/<!--[\s\S]*?-->|<[^>]*>|[^<]+|</g) || [];
  const stack = [];
  let rootCount = 0;

  for (const token of tokens) {
    if (token.startsWith("<!--")) continue;
    if (token === "<" || token.startsWith("<!") || token.startsWith("<?")) throw svgSafetyError("Rendered SVG is not well-formed XML");
    if (!token.startsWith("<")) {
      if (stack.at(-1)?.toLowerCase() === "style") assertSafeCss(token);
      continue;
    }
    const close = token.match(/^<\/([\w:-]+)\s*>$/);
    if (close) {
      if (stack.pop() !== close[1]) throw svgSafetyError("Rendered SVG has mismatched XML tags");
      continue;
    }
    const open = token.match(/^<([\w:-]+)([\s\S]*?)\s*(\/?)>$/);
    if (!open) throw svgSafetyError("Rendered SVG contains malformed XML markup");
    const [, tag, attributes, selfClosing] = open;
    const paragraph = allowTextParagraphs && tag === "foreignObject";
    const paragraphText = allowTextParagraphs && tag === "div" && stack.at(-1) === "foreignObject";
    if (stack.includes("div")) throw svgSafetyError("Creative paragraphs contain plain text only");
    if (!ALLOWED_SVG_ELEMENTS.has(tag.toLowerCase()) && !paragraph && !paragraphText) throw svgSafetyError(`SVG element <${tag}> is not supported`);
    if (stack.at(-1) === "foreignObject" && !paragraphText) throw svgSafetyError("A creative foreignObject contains one plain-text XHTML div");
    if (paragraph && stack.some(name => ["defs", "pattern", "mask", "clipPath", "symbol", "foreignObject"].includes(name))) throw svgSafetyError("Creative paragraphs must appear directly in the diagram body, not in definitions");
    if (paragraph || paragraphText) {
      const allowed = paragraph ? PARAGRAPH_ATTRIBUTES : PARAGRAPH_TEXT_ATTRIBUTES;
      for (const [, name] of attributes.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)) {
        if (!allowed.has(name)) throw svgSafetyError(`Creative paragraph attribute ${name} is not supported`);
      }
      if (paragraphText) {
        const style = attributes.match(/\bstyle\s*=\s*(["'])(.*?)\1/)?.[2] || "";
        for (const declaration of style.split(";").filter(item => item.trim())) {
          const property = declaration.split(":", 1)[0].trim();
          if (!PARAGRAPH_STYLES.has(property)) throw svgSafetyError(`Creative paragraph style ${property} is not supported`);
        }
      }
    }
    if (tag.toLowerCase() === "svg" && stack.length === 1) {
      throw svgSafetyError("Creative body must not return a root SVG element");
    }
    if (tag.toLowerCase() === "svg" && stack.length > 0) {
      const getAttribute = (name) => attributes.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i"))?.[2];
      const width = Number(getAttribute("width"));
      const height = Number(getAttribute("height"));
      const viewBox = getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
      if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0
        || width > MAX_NESTED_SVG_DIMENSION || height > MAX_NESTED_SVG_DIMENSION
        || !viewBox || viewBox.length !== 4 || !viewBox.every(Number.isFinite)
        || viewBox[2] <= 0 || viewBox[3] <= 0
        || viewBox.some((value) => Math.abs(value) > MAX_NESTED_SVG_DIMENSION)) {
        throw svgSafetyError("Nested SVG viewports must have bounded positive dimensions and a valid viewBox");
      }
    }
    if (stack.length === 0) {
      rootCount += 1;
      if (tag !== "svg") throw svgSafetyError("Rendered output must have an SVG root element");
    }
    if (FORBIDDEN_SVG_ELEMENTS.has(tag.toLowerCase()) && !paragraph) throw svgSafetyError(`SVG element <${tag}> is not allowed`);
    for (const attribute of attributes.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g)) {
      const [, name, , value] = attribute;
      if (/^on[a-z][\w:-]*$/i.test(name)) throw svgSafetyError("SVG event-handler attributes are not allowed");
      const metadataAttribute = /^(?:data-|aria-)/.test(name) || ["id", "class", "role"].includes(name);
      if (metadataAttribute) continue;
      if (/^(?:filter|marker-start|marker-mid|marker-end)$/i.test(name) && value !== "none") {
        throw svgSafetyError("SVG filters and markers are not supported for measurable creative bodies");
      }
      if (name === "style" || SVG_REFERENCE_ATTRIBUTES.has(name)) assertSafeCss(value);
      if (/^(?:xlink:)?href$/i.test(name)) {
        if (/javascript\s*:/i.test(value)) throw svgSafetyError("JavaScript URLs are not allowed in SVG");
        if (!value.startsWith("#") && !/^data:image\/(?:png|jpeg|webp);base64,/i.test(value)) {
          throw svgSafetyError("External SVG assets are not allowed");
        }
      }
      const gradientPercent = /^(?:lineargradient|radialgradient|stop)$/.test(tag.toLowerCase())
        && /^(?:offset|x1|y1|x2|y2|cx|cy|r|fx|fy|fr)$/i.test(name);
      if (/%/.test(value) && !gradientPercent) {
        throw svgSafetyError(`Viewport-relative ${name} is not supported in creative body geometry`);
      }
    }
    if (!selfClosing) stack.push(tag);
  }
  if (rootCount !== 1 || stack.length) throw svgSafetyError("Rendered SVG is not a complete SVG document");
  if (!/^<svg\b/i.test(svg)) throw svgSafetyError("Rendered output must have an SVG root element");
  if (!/\bwidth="[\d.]+"/.test(svg) || !/\bheight="[\d.]+"/.test(svg)) throw svgSafetyError("Rendered SVG must have bounded width and height");
}
