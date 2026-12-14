// Prompt sentences every stable design shares, so the rules read the same in every system instruction.

// The title, subtext, and casing rule. title says which title to add, such as "that names the set" or "only when it says
// more than the topic".
export function presentationInstruction(title) {
  if (typeof title !== "string" || !title.trim()) throw new TypeError("presentationInstruction needs the title rule, such as \"that names the set\"");
  return `Add a short title ${title.trim()}, and a subtext only when the request itself gives one line of context; otherwise leave subtext out. Use sentence case for titles and labels you write. Copy supplied labels and names verbatim, including capitalization and diacritics.`;
}

// Stable generation never refuses: the design is already chosen, so the model adapts the request to it.
export const FIT_INSTRUCTION = "This design has already been chosen for the request, so always draw the request with it. When the request has more items than the design holds, merge related ones or keep the most important; when it has fewer, add fitting ones; when its content is of another kind, recast it as this design's content as faithfully as you can.";

// How a design that draws components picks their icons.
export const NODE_ICON_INSTRUCTION = "Icons: use the logo from thesvg-color for every named product, company, or technology, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:aws, thesvg-color:kubernetes, thesvg-color:postgresql, thesvg-color:redis, thesvg-color:cloudflare). Logo names spell dots out (thesvg-color:nextdotjs, thesvg-color:nodedotjs), and single cloud services such as S3 or Lambda have no logo of their own: use thesvg-color:aws or a Tabler icon. Use a Tabler icon for generic components (such as tabler:users, tabler:server, tabler:database, tabler:lock, tabler:cloud).";
