# Cómo crear diagramas con SVG Diagram

[Guía en inglés](../README.md) · [Documentación de la API](https://docs.svgdiagram.ai/templates/) · [Licencia](../LICENSE)

¿Conviene abrir una segunda panadería? Cambia una fortaleza en el análisis FODA por una observación tuya y compárala con las debilidades, las oportunidades y las amenazas.

[Editar el ejemplo](https://svgdiagram.ai/es/edit/swot-quadrant-letter-badges-bullets) · [Ver los ejemplos en español](https://svgdiagram.ai/es/templates?examples=1)

<img src="https://svgdiagram.ai/examples/es/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Cómo crear diagramas con SVG Diagram" />

Puedes buscar y editar las 1.073 plantillas en español. Los 30 ejemplos en español abarcan las 27 categorías e incluyen las 25 plantillas que ofrece la línea de comandos de forma predeterminada. En las demás plantillas puedes sustituir el texto de ejemplo en inglés. La edición manual y la descarga en SVG o PNG son gratuitas y no requieren una cuenta.

## Generar un SVG en tu equipo

Necesitas Node.js 22 o posterior. Tras la instalación, la búsqueda y la creación del SVG se ejecutan en tu equipo, sin clave de API.

```bash
npm install https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.2.0/svgdiagram-ai-0.2.0.tgz
npx svgdiagram-ai search "diagrama de flujo" --language es
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language es --example > bakery.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language es --parameters bakery.json --out bakery.svg
```

Abre `bakery.json` en UTF-8, cambia `strengths.points[0]`, guarda el archivo y vuelve a ejecutar el último comando. Omite `--example` para consultar el esquema, los límites de caracteres y las opciones de estilo.

## Editar con JavaScript

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "es";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Clientes habituales del barrio";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("bakery.svg", svg, "utf8");
```

Conserva el ID de la plantilla, las claves JSON, las referencias a los nodos y los identificadores de iconos. `language` elige los títulos, los ejemplos y las formas regionales de los caracteres. Tu texto se conserva en su idioma. Usa `ja` para el japonés escrito solo con kanji. El SVG incorpora los glifos necesarios. Si falta uno, el mensaje indica el campo y el punto de código Unicode.

## Crear un diagrama con tu agente de IA

Ejecuta `npx svgdiagram-ai mcp` en la carpeta del proyecto o configura ese comando como servidor stdio local en tu cliente MCP.

> Dibuja en español el flujo de un pedido en línea. Comprueba el inventario, repón las existencias si hace falta y envía el pedido tras el pago. Si falla el pago, avisa al cliente. Guarda el archivo como pedido.svg.
