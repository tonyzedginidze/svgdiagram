# Cómo crear diagramas con SVG Diagram

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · **Español** · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

Con `svgdiagram-ai`, tu agente de IA puede elegir entre **1073 plantillas de diagramas** y convertir tus datos JSON en un SVG listo para publicar. Puedes usar la línea de comandos, el servidor MCP local por `stdio`, la habilidad para agentes o el SDK de JavaScript. Después de la instalación, la búsqueda y el renderizado funcionan sin conexión, navegador ni clave de API.

[Inicio rápido](#generar-un-svg-en-tu-equipo) · [Galería](#galería-de-plantillas) · [MCP](#configurar-mcp) · [Habilidad para agentes](#habilidad-para-agentes) · [CLI](#línea-de-comandos) · [SDK de JavaScript](#editar-con-javascript) · [Contribuciones](#cómo-contribuir) · [Editor y plugins](#editor-web-y-plugins) · [Documentación de la API](https://docs.svgdiagram.ai/es/templates/) · [Licencia](#licencia)

## Qué hace SVG Diagram

Un agente de programación puede leer tu código y describir la arquitectura del proyecto en JSON. La plantilla se ocupa de encajar las etiquetas, distribuir los elementos y trazar las conexiones. El motor calcula la anchura de cada palabra con las métricas de la fuente y produce un SVG con las fuentes integradas. El diseño es determinista, así que puedes actualizar el contenido y reproducir el resultado en tu equipo.

- **27 categorías.** Hay diagramas de arquitectura, diagramas de capas, diagramas de flujo, cronologías, hojas de ruta, matrices, gráficos, embudos, ciclos, organigramas, mapas mentales, comparaciones, diagramas de anatomía y mapas, entre otros.
- **Tipografía e iconos.** El motor mide las etiquetas con Inter, Source Sans 3, Archivo o Barlow Condensed e incrusta los glifos necesarios en formato WOFF2. También incluye iconos de interfaz de Tabler y logotipos de marcas tecnológicas a todo color (`thesvg-color`).
- **Estilos y fondos.** Elige entre `clean`, `mono` y `color`, alterna entre `light` y `dark`, combina colores hexadecimales en una paleta personalizada o exporta con fondo transparente.
- **Renderizado local.** No hace falta ejecutar Chrome en segundo plano. Puedes [comparar los resultados de Mermaid y SVG Diagram](https://svgdiagram.ai/es/agents#difference-title) en una misma imagen.

## Generar un SVG en tu equipo

¿Qué ventajas tiene Brightside, una empresa que vende kits de ingredientes para preparar comidas? Cambia una fortaleza en el análisis FODA y compárala con las debilidades, las oportunidades y las amenazas.

[Editar el ejemplo](https://svgdiagram.ai/es/edit/swot-quadrant-letter-badges-bullets) · [Ver los ejemplos en español](https://svgdiagram.ai/es/templates) · [Descargar todos los ejemplos en español (ZIP)](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=es)

<a href="https://svgdiagram.ai/es/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/es/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Análisis FODA de Brightside con fortalezas, debilidades, oportunidades y amenazas en cuatro cuadrantes" /></a>

Usa **Node.js 22 o posterior** para la instalación. El motor también funciona con Node.js 20.6 o posterior y con Bun, pero una dependencia requiere Node.js 22 si npm aplica una comprobación estricta de versiones.

Instala la versión multilingüe en la carpeta donde ejecutarás la CLI o importarás el SDK. El comando `search` busca diagramas de flujo. Los dos últimos comandos guardan el análisis FODA de Brightside en JSON y generan el SVG.

Con `--allow-remote=root`, npm puede descargar las dependencias directas desde sus URL solo para este comando. Revisa antes las URL del proyecto. En npm 12, usa `npm ci --allow-remote=root` para reinstalar las dependencias desde el archivo de bloqueo.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "diagrama de flujo" --language es
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language es --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language es --parameters brightside.json --out brightside.svg
```

Abre `brightside.json` en UTF-8, cambia `strengths.points[0]`, guarda el archivo y vuelve a ejecutar el último comando. Comprueba el resultado al abrir `brightside.svg` en el navegador. La opción `--example` devuelve únicamente los parámetros. Omítela para ver el esquema, los límites de caracteres y las opciones de la plantilla.

## Idiomas y ejemplos

Las 1073 plantillas de las 27 categorías tienen título, vista previa, ejemplo editable y descarga en SVG en 15 idiomas. Puedes buscar por palabras en cualquiera de ellos.

| Idioma | Código |
| --- | --- |
| Inglés | `en` |
| Chino simplificado | `zh-Hans` |
| Alemán | `de` |
| Español | `es` |
| Francés | `fr` |
| Portugués de Brasil | `pt-BR` |
| Japonés | `ja` |
| Indonesio | `id` |
| Chino tradicional | `zh-Hant` |
| Vietnamita | `vi` |
| Coreano | `ko` |
| Italiano | `it` |
| Neerlandés | `nl` |
| Turco | `tr` |
| Polaco | `pl` |

- Usa `--language` en la CLI o `language` en el SDK y en MCP. Mantén el mismo código al buscar, consultar la plantilla y generar el SVG. El SDK expone `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` y `LOCALIZED_DESIGNS`.
- En `design.options`, muestra `option.label` para cada opción y `option.choiceLabels?.[value] ?? value` para cada valor. Al generar el diagrama, envía las claves originales y los valores de `choices`.
- El idioma determina los textos del catálogo, el contenido de ejemplo, las etiquetas integradas, los formatos de fechas y números y las variantes regionales de los caracteres. El texto que introduzcas se conserva en su idioma. Mantén intactos los identificadores de plantillas e iconos, las claves JSON y las referencias a los nodos.
- Para los caracteres Han compartidos, usa `zh-Hans` para chino simplificado, `zh-Hant` para chino tradicional, `ja` para japonés o `ko` para coreano. Si no indicas el idioma, el motor reconoce el japonés por el kana, el coreano por el hangul y el chino tradicional por el bopomofo. Si solo hay caracteres Han, usa las formas del chino simplificado.
- El motor mide e incrusta los glifos de Noto Sans SC, TC, JP o KR que requiere el texto. Si una letra no es compatible, el error identifica el campo y el punto de código Unicode. Revisa `repairs` en el SDK para detectar sustituciones de símbolos y correcciones de iconos.

Gracias a [KakuSVG](https://github.com/lummmmpy/KakuSVG) por el [trabajo inicial con las fuentes CJK](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP y KR se distribuyen bajo la [SIL Open Font License](./Noto-OFL.txt).

## Galería de plantillas

Esta muestra procede de la carpeta `library/`. Abre cualquiera de las vistas previas para editar el ejemplo en español. Debajo de cada imagen figura el ID que puedes usar en la CLI, MCP o el SDK.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/es/architecture-isometric-zone-platforms-service-blocks.webp" alt="Zonas isométricas con los servicios que atienden una solicitud en una tienda en línea" /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/es/architecture-layered-bands-logo-service-cards.webp" alt="Arquitectura de una plataforma SaaS por capas, desde los clientes hasta los datos" /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/es/chart-isometric-prism-columns-exact-heights.webp" alt="Columnas isométricas a escala para comparar los ingresos trimestrales por región" /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/es/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Balanza isométrica para elegir entre desarrollar una plataforma de facturación o comprarla" /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/es/cycle-synchronized-rings-shared-phase-seams.webp" alt="Anillos concéntricos que sincronizan las actividades del cliente y del equipo" /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/es/framework-radar-ring-quadrants-numbered-blips.webp" alt="Radar tecnológico con cuatro cuadrantes y puntos numerados por fase de adopción" /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/es/funnel-stacked-right-callouts.webp" alt="Embudo de ventas de autoservicio con las etapas apiladas y sus explicaciones a la derecha" /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/es/hub-orbit-rings-icon-satellites.webp" alt="Integraciones de Acme Workspace distribuidas en órbitas alrededor del producto" /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/es/matrix-wave-arc-bands-scored-vendors.webp" alt="Matriz de arcos que compara la estrategia y la oferta de varias plataformas CRM" /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/es/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Matriz de probabilidad e impacto para evaluar los riesgos de migrar un ERP" /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/es/cards-landscape-category-panels-logo-tiles.webp" alt="Aplicaciones de IA generativa agrupadas por categoría con sus logotipos" /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/es/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/es/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Ciclo de cuatro etapas para convertir los comentarios de los clientes en mejoras del servicio" /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

Explora las [1073 plantillas en el navegador](https://svgdiagram.ai/es/templates).

## Crear un diagrama con tu agente de IA

Puedes conectar el servidor MCP local o instalar la habilidad para que el agente use la CLI. Después, pídele el diagrama en tu idioma.

> Dibuja en español el flujo de un pedido en línea. Comprueba el inventario, repón las existencias si hace falta y envía el pedido tras el pago. Si falla el pago, avisa al cliente. Guarda el archivo como pedido.svg.

### Configurar MCP

Si ya instalaste el paquete, ejecuta `npx svgdiagram-ai mcp` en la carpeta del proyecto o configura ese comando como servidor local de tipo `stdio` en tu cliente MCP. También puedes usar una de las configuraciones siguientes. Cada cliente descarga la versión 0.4.0 al iniciar el servidor por primera vez. El renderizado se ejecuta en tu equipo, sin cuenta ni clave de API.

#### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

#### Antigravity

Añade la configuración a `~/.gemini/config/mcp_config.json`.

```json
{
  "mcpServers": {
    "svgdiagram": {
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

#### Codex

Añade este bloque a `~/.codex/config.toml`.

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

#### VS Code

Configura el servidor en `.vscode/mcp.json`.

```json
{
  "servers": {
    "svgdiagram": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

#### Ejecutar el servidor desde una copia local del repositorio

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

#### Herramientas del servidor MCP

| Herramienta | Función |
| --- | --- |
| `list_diagram_designs` | Explora las 1073 plantillas o busca por forma o categoría. Usa `offset` para avanzar en grupos de 25 resultados. |
| `get_diagram_design` | Consulta el esquema exacto (`parameterSchema`), las pautas de redacción, las opciones y un ejemplo válido. |
| `find_diagram_icons` | Busca identificadores de iconos de Tabler y de logotipos de marcas en `thesvg-color`. |
| `render_diagram` | Genera el SVG en tu equipo. Con `outPath`, el agente guarda el archivo directamente en el disco y evita incluir todo el código SVG en el contexto de la conversación. |

Consulta los detalles de la plantilla con `get_diagram_design` en MCP, `getDesign` en el SDK de JS o `design` en la CLI. El campo `example` contiene datos de ejemplo editables en el idioma seleccionado. El campo `guidance` incluye instrucciones de redacción en inglés para el agente. Para extraer solo los datos de ejemplo con `design`, añade `--example` después del ID de la plantilla.

### Habilidad para agentes

La habilidad incluida usa la CLI local. Una vez instaladas ambas, puedes trabajar sin conexión y guardar el SVG en tu equipo sin crear un enlace de edición. La otra habilidad, [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/es.md), envía el contenido del diagrama a svgdiagram.ai y puede devolver un enlace de edición. Usa este comando para instalar la habilidad local.

```bash
npx skills add tonyzedginidze/svgdiagram
```

Prueba alguna de estas instrucciones.

- «Dibuja la arquitectura de este repositorio y guárdala en `docs/arquitectura.svg`».
- «Convierte estas notas de la versión en una cronología en SVG con fondo oscuro».
- «Compara nuestras tres opciones de despliegue en una matriz fácil de leer».

## Línea de comandos

Con `npx svgdiagram-ai search --language es` puedes consultar todas las plantillas en páginas de 25, con las destacadas primero. Añade `--offset 25` para ver las plantillas de la 26 a la 50 y `--offset 50` para pasar a la página siguiente.

Para dibujar la arquitectura de un servicio, busca por tipo de diagrama, consulta su esquema y guarda un ejemplo válido como punto de partida. Cambia en `contenido.json` los nombres e iconos de los servicios antes de renderizar.

```bash
# 1. Busca por estructura o por categoría
npx svgdiagram-ai search "arquitectura por capas" --language es
npx svgdiagram-ai search --category timeline --language es

# 2. Consulta el esquema, las opciones y el ejemplo. Guarda solo los parámetros.
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language es
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language es --example > contenido.json

# 3. Busca los identificadores de iconos y logotipos
npx svgdiagram-ai icons postgresql --language es

# 4. Genera el SVG en modo oscuro
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language es \
  --parameters contenido.json \
  --style clean \
  --appearance dark \
  --out docs/arquitectura.svg
```

- Añade `--json` a `search` o `icons` para procesar los resultados desde un script.
- Al renderizar, usa `--parameters -` para leer el JSON de la entrada estándar y `--out -` para escribir el SVG en la salida estándar.
- Elige un fondo transparente con `--background transparent` y una paleta personalizada con `--palette "#2563eb,#0ea5e9,#10b981"`.
- Cambia la fuente con `--font source-sans-3`, el título con `--title "Arquitectura de la plataforma"` y el pie del diagrama con `--caption "Servicios en producción"`.

## Editar con JavaScript

Puedes integrar `svgdiagram-ai` en un sitio de documentación con VitePress, Docusaurus, Astro o Next.js, o en tareas de integración continua (CI). Guarda los datos JSON en Git junto al código y vuelve a generar los SVG cuando cambie el contenido.

### Cambiar una fortaleza de Brightside

Guarda el ejemplo como `brightside.mjs` y ejecuta `node brightside.mjs` en la carpeta donde instalaste el paquete.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "es";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Menús semanales personalizables";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Buscar una plantilla y personalizar el resultado

`listDesigns({ language: "es", offset: 25 })` devuelve la segunda página del catálogo. El campo `designs` contiene los resultados de la página y `total` indica cuántas plantillas coinciden en todo el catálogo. El valor predeterminado de `limit` es 25 y el máximo es 200.

Este segundo ejemplo busca por palabras, consulta la primera plantilla y genera el SVG con una paleta propia. Guárdalo como `arquitectura.mjs` y ejecuta `node arquitectura.mjs`.

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "es";
const { designs } = await listDesigns({ query: "arquitectura por capas", language });
const design = designs[0].id;
const { example } = await getDesign(design, { language });

const { svg, width, height, repairs } = await renderDiagram({
  design,
  language,
  parameters: example,
  style: "clean",
  appearance: "light",
  font: "inter",
  palette: ["#2563eb", "#0ea5e9", "#10b981"],
});

await writeFile("arquitectura.svg", svg, "utf8");
console.log(`Diagrama de ${width} × ${height}`);
if (repairs.length) console.warn(repairs);
```

## Cómo contribuir

Aceptamos propuestas de nuevas plantillas, componentes de diseño y mejoras en la distribución de los elementos. Cada plantilla es un componente SVG de React basado en `svgdiagram-ai/kit`, con un esquema JSON estricto y casos de prueba deterministas.

Desde la raíz de tu copia del repositorio, instala las dependencias, compila el proyecto y valida la plantilla. Sustituye el ID del ejemplo por el de tu diseño.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language es
```

Consulta la [guía de contribución](./es/contributing.md) y el [vocabulario de campos y opciones](./es/vocabulary.md) para conocer los requisitos de las plantillas antes de enviar una solicitud de cambios.

## Editor web y plugins

En [svgdiagram.ai](https://svgdiagram.ai/es) puedes explorar las 1073 plantillas, editarlas a mano y descargarlas en SVG o PNG gratis, sin instalar nada ni crear una cuenta.

Para convertir el texto en trazados, inicia sesión y elige **Guardar en mi espacio** (**Guardar** en pantallas pequeñas) en el editor de plantillas. En tu espacio de trabajo, elige **Export → Outlined SVG**. Las letras conservan su aspecto, pero ya no puedes editarlas como texto en el archivo descargado. Con una cuenta también puedes generar un diagrama a medida con IA, sin plantilla, por 1 crédito.

| Integración | Qué puedes hacer |
| --- | --- |
| [Editor web](https://svgdiagram.ai/es/templates) | Buscar una plantilla, cambiar sus datos y personalizar el resultado en el navegador. |
| [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) | Insertar y editar diagramas SVG junto a tus archivos Markdown. |
| [Obsidian](https://community.obsidian.md/plugins/svgdiagram) | Explorar las plantillas e insertar diagramas SVG en tu bóveda. |
| [Figma](https://www.figma.com/community/plugin/1690874167414800723) | Añadir diagramas vectoriales editables directamente al lienzo. |
| [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) | Explorar las plantillas y generar diagramas dentro de una conversación. |
| [Aplicación para Windows](https://apps.microsoft.com/detail/9NL4T562L661) | Usar plantillas sin conexión y diseños de hojas de cálculo en el escritorio y exportar a SVG, PNG o PDF. |
| [Extensión para Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) | Explorar las plantillas y guardar archivos SVG desde Chrome. |
| [Extensión para Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee) | Explorar las plantillas y guardar archivos SVG desde Microsoft Edge. |

## Licencia

El motor y las plantillas se distribuyen bajo la [licencia GNU AGPL-3.0](../LICENSE).

**Los diagramas generados con tu contenido son tuyos.** El permiso adicional de la [sección 7 de la licencia](../LICENSE) establece que los diagramas y resultados visuales generados, incluidos los SVG y PNG, no son obras derivadas del programa ni de sus plantillas. Puedes usarlos, copiarlos, modificarlos, publicarlos, integrarlos, venderlos y distribuirlos para fines personales o comerciales bajo la licencia que elijas, sin obligaciones de atribución ni de copyleft.
