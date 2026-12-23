# Como criar diagramas com o SVG Diagram

[Guia em inglês](../README.md) · [Documentação da API](https://docs.svgdiagram.ai/templates/) · [Licença](../LICENSE)

Vale a pena abrir uma segunda unidade da padaria? Na análise SWOT, substitua um dos pontos fortes por uma observação sua e compare com as fraquezas, as oportunidades e as ameaças.

[Editar este exemplo](https://svgdiagram.ai/pt-br/edit/swot-quadrant-letter-badges-bullets) · [Ver todos os exemplos em português](https://svgdiagram.ai/pt-br/templates?examples=1)

<img src="https://svgdiagram.ai/examples/pt-BR/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Como criar diagramas com o SVG Diagram" />

Você pode buscar e editar os 1.073 modelos em português. Os 30 exemplos em português do Brasil abrangem as 27 categorias e incluem os 25 modelos iniciais da linha de comando. Nos demais modelos, substitua o texto de exemplo em inglês pelo seu. A edição manual e o download em SVG ou PNG são grátis e dispensam cadastro.

## Gerar um SVG no seu computador

Use o Node.js 22 ou superior. Depois da instalação, a busca e a renderização são locais e dispensam uma chave de API.

```bash
npm install https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.2.0/svgdiagram-ai-0.2.0.tgz
npx svgdiagram-ai search "fluxograma" --language pt-BR
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language pt-BR --example > bakery.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language pt-BR --parameters bakery.json --out bakery.svg
```

Abra o arquivo `bakery.json` em UTF-8, altere `strengths.points[0]`, salve e execute o último comando novamente. Sem `--example`, o comando `design` também mostra o esquema, os limites de caracteres e as opções de estilo.

## Editar com JavaScript

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "pt-BR";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Clientes fiéis do bairro";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("bakery.svg", svg, "utf8");
```

Mantenha os IDs do modelo e dos ícones, as chaves do JSON e as referências entre os nós. `language` seleciona os títulos, os exemplos e as variantes regionais dos caracteres. Seu texto permanece no idioma original. Para japonês escrito apenas com kanji, use `ja`. O SVG incorpora os glifos usados. Se faltar algum, o erro indica o campo e o código Unicode.

## Criar um diagrama com um agente de IA

Execute `npx svgdiagram-ai mcp` na pasta do projeto ou configure esse comando como servidor stdio local no cliente MCP.

> Desenhe em português o fluxo de um pedido online. Verifique o estoque, faça a reposição se necessário e envie o pedido após a confirmação do pagamento. Se o pagamento falhar, avise o cliente. Salve como pedido.svg.
