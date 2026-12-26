# Cómo contribuir a SVG Diagram

[Guía en español](../es.md) · [Vocabulario de campos y opciones](./vocabulary.md) · [English](../../CONTRIBUTING.md)

Agradecemos las contribuciones, en especial las plantillas nuevas, las mejoras en la distribución de los elementos y las correcciones de errores.

## Preparar el entorno de desarrollo

Usa Node.js 22 o posterior para la instalación. El motor también funciona con Node.js 20.6 o posterior y con Bun, pero una dependencia requiere Node.js 22 cuando npm comprueba las versiones de forma estricta.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

Para el trabajo diario, la prueba rápida compila el proyecto y comprueba los catálogos, el SDK, la CLI y el servidor MCP. Para ejecutar todas las pruebas, usa `npm run build` y después `npm test`. La prueba completa también renderiza todos los ejemplos traducidos con hasta dos hilos y muestra el progreso por idioma.

Quienes mantienen el proyecto pueden ejecutar `npm run release:prepare` para compilar, empaquetar y probar los archivos descomprimidos con la batería completa de pruebas. El archivo verificado y su suma SHA-256 se guardan en `releases/`. Usa `npm run release:publish -- --dry-run` para simular la publicación. `npm run release:publish` comprueba la suma y publica ese mismo archivo. Si haces cambios, vuelve a preparar el paquete.

Mantén React y React DOM en la misma serie de versiones. Antes de actualizarlos, ejecuta las pruebas de Node y también `NODE_ENV=production bun test test/oss.test.mjs`. En modo de producción, React DOM 19.3.1 no se cargaba con Bun 1.3.8. Verificamos que la versión 19.2.9 funciona con Bun 1.3.8 y 1.3.14.

## Añadir una plantilla de diagrama

Cada plantilla tiene su propia carpeta en `library/<id>/`.

```text
library/<id>/
  design.json        # Metadatos de la plantilla (id, title, description, usageNote, categories, sourceFile)
  <id>.jsx           # Componente de React que distribuye los elementos del SVG e importa desde "svgdiagram-ai/kit"
  stable.js          # Definición de responseSchema, validate(), systemInstruction, options y render()
  fixtures/
    canonical.json   # Ejemplo principal que muestra node bin/svgdiagram.js design <id>
    minimum.json     # Número mínimo de elementos admitido
    maximum.json     # Número máximo de elementos admitido, con todos los campos del esquema
    long-words.json  # Prueba con palabras muy largas sin espacios
    uneven.json      # Etiquetas de longitudes muy dispares entre elementos
    unicode.json     # Caracteres latinos con acentos
```

### Requisitos de todas las plantillas

1. **Importa solo desde `"react"`, `"svgdiagram-ai/kit"` y los archivos de la misma carpeta.** No importes módulos de red ni uses rutas internas de `src/`.
2. **Usa los nombres de campos y opciones del [vocabulario común](./vocabulary.md).**
3. **Mide los textos y evita que se superpongan.** Calcula el espacio que necesitan las etiquetas con `measureText` y `wrapLines` de `svgdiagram-ai/kit`. Evita estimar a ojo la anchura de las cajas.
4. **Admite los temas claro y oscuro y las cuatro fuentes incluidas.** Obtén los colores con `useTheme()`. Evita fijar valores hexadecimales que solo funcionen sobre un fondo claro.
5. **Rechaza las entradas no válidas.** La función `validate()` debe lanzar una excepción si se incumple cualquier restricción de `responseSchema`, incluidas `maxLength`, `minItems`, `maxItems`, `required`, `enum` y las cotas numéricas.

### Traducir una plantilla nueva

El archivo `canonical.json` proporciona el ejemplo en inglés. Para cada uno de los demás idiomas de `src/library/diagram-languages.js`, añade el ID de la plantilla a los archivos correspondientes de `src/library/`. El índice de títulos en chino y los archivos equivalentes de los demás idiomas deben incluir exactamente los ID publicados.

- Escribe el nombre de la plantilla en `titles/<tag>.js` y su descripción y nota de uso en `descriptions/<tag>.js`.
- Guarda el título traducido del ejemplo en `example-titles/<tag>.js`. En `examples/<tag>.json`, asocia cada texto visible de `canonical.json` con su traducción. Incluye el título y los nombres de marca, aunque no cambien. Conserva las claves del esquema, los ID, los datos numéricos, las unidades y las referencias.
- Añade los nombres de campo nuevos y las etiquetas de las opciones y de sus posibles valores a `fields/<tag>.js`. Guarda las anotaciones propias de la plantilla en `labels/<tag>.js` y tradúcelas antes de medir el texto. Conserva intacto el texto que proporcione el usuario.

### Añadir un idioma

- Añade el código del idioma y su nombre visible a `src/library/diagram-languages.js`. Crea los archivos de catálogo anteriores para todas las plantillas publicadas. Usa el mismo código en los nombres de archivo y en `--language`.
- Añade los nombres de las categorías y los términos de búsqueda a `src/library/search/<tag>.js`. Importa y registra ese vocabulario en `src/library/search/vocabulary.js`.
- Crea `bin/messages/<tag>.json` para la CLI y conserva todos los marcadores de sustitución. Incluye el idioma en `SKILL.md` y `skills/svgdiagram/SKILL.md`.
- Traduce la guía completa en `docs/<tag>.md`, la guía de contribución en `docs/<tag>/contributing.md` y el vocabulario en `docs/<tag>/vocabulary.md`. Enlázalos entre sí y añade el idioma al archivo README y a la navegación de las guías en inglés.
- Si añades un campo o una opción, actualiza a la vez las definiciones en inglés y todas las traducciones. El comprobador lee las claves y los tipos de `docs/vocabulary.md`, en inglés. Conserva cada nombre, tipo y posición de fila para que pueda compararlos.
- Compila el proyecto y ejecuta las pruebas indicadas al principio de esta guía. Con el código del idioma nuevo, prueba la búsqueda, guarda un SVG en un archivo y envía otro por la salida estándar mediante una tubería. Prueba las cuatro fuentes con ejemplos largos y cortos. Revisa tanto la tipografía como el rectángulo que delimita el dibujo.

### Validar la plantilla en tu equipo

Antes de abrir una solicitud de cambios, ejecuta el comprobador incluido con `npm run check`. Sustituye el ID del ejemplo por el de tu plantilla. Usa la misma sesión de terminal para los comandos de vista previa que siguen.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language es
```

El comando `npm run check` ejecuta `node bin/svgdiagram.js check`. El comprobador compila la plantilla `.jsx`, valida `design.json` y compara los campos y las opciones con el [vocabulario en inglés](../vocabulary.md). También verifica que `validate()` rechace una selección de variantes no válidas de `maximum.json`. Renderiza cada caso de prueba con las apariencias `light` y `dark` y con las cuatro fuentes `inter`, `source-sans-3`, `archivo` y `barlow-condensed`.

Con `check`, el argumento `--language` solo cambia el idioma de los mensajes. Vuelve a compilar con `npm run build` después de añadir una plantilla o traducir el catálogo. Para ver un ejemplo traducido, usa el mismo código de idioma en `design` y `render`.

```bash
node bin/svgdiagram.js design "$id" --language es --example > /tmp/ejemplo-es.json
node bin/svgdiagram.js render "$id" --language es --parameters /tmp/ejemplo-es.json --out /tmp/vista-previa-es.svg
```

### Revisar el resultado visual

Antes de enviar la plantilla, abre en un navegador el SVG generado con cada una de las dos apariencias. Estos comandos usan el ejemplo en español que acabas de guardar.

```bash
node bin/svgdiagram.js render "$id" --language es \
  --parameters /tmp/ejemplo-es.json \
  --out /tmp/vista-previa-clara.svg

node bin/svgdiagram.js render "$id" --language es \
  --parameters /tmp/ejemplo-es.json \
  --appearance dark \
  --out /tmp/vista-previa-oscura.svg
```

Para revisar el ejemplo original en inglés, usa `--parameters "library/$id/fixtures/canonical.json"` y omite `--language es` en ambos comandos.

Adjunta capturas de las versiones clara y oscura a la descripción de tu solicitud de cambios. Así, quienes la revisen podrán evaluar rápidamente la tipografía, el espaciado y el equilibrio visual.

## Licencia

Al enviar una solicitud de cambios, aceptas que tus aportaciones se publiquen bajo la [licencia AGPL-3.0 del repositorio con el permiso adicional para los resultados generados (Output Grant)](../../LICENSE).
