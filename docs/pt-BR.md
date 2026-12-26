# Como criar diagramas com o SVG Diagram

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · **Português (Brasil)** · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

[Início rápido](#gerar-um-svg-no-seu-computador) · [Galeria](#galeria-de-modelos) · [MCP](#configuração-do-mcp) · [Skill](#skill-para-agentes) · [CLI](#cli) · [SDK para JavaScript](#sdk-para-javascript) · [Como contribuir](#como-contribuir) · [Documentação da API](https://docs.svgdiagram.ai/pt-br/templates/) · [Licença](#licença)

**Seu agente de IA escolhe um modelo, preenche o JSON e o SVG Diagram desenha o diagrama no seu computador.** Os 1.073 modelos das 27 categorias têm título, prévia e exemplo editável em português do Brasil. O pacote inclui uma interface de linha de comando (CLI), um servidor MCP via entrada e saída padrão (stdio), uma skill para agentes e um SDK para JavaScript.

Quais são os pontos fortes da Brightside, uma empresa de kits de refeições? Substitua um deles na análise SWOT por uma observação sua e compare com as fraquezas, as oportunidades e as ameaças.

[Editar este exemplo](https://svgdiagram.ai/pt-br/edit/swot-quadrant-letter-badges-bullets) · [Ver todos os exemplos em português](https://svgdiagram.ai/pt-br/templates) · [Baixar todos os exemplos em português (ZIP)](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=pt-BR)

<img src="https://svgdiagram.ai/examples/pt-BR/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Análise SWOT da Brightside com forças, fraquezas, oportunidades e ameaças" />

No [editor web](https://svgdiagram.ai/pt-br), você pode editar qualquer modelo e baixar o resultado em SVG ou PNG de graça, sem instalar nada nem criar uma conta.

## Gerar um SVG no seu computador

Instale a versão multilíngue na pasta do projeto em que vai usar a CLI ou importar o SDK. Para a instalação, use o Node.js 22 ou superior. A execução também funciona com o Node.js a partir da versão 20.6 ou com o Bun. Se a verificação de versões do npm estiver no modo estrito, uma das dependências exige o Node.js 22 ou superior.

A opção `--allow-remote=root` permite que o npm baixe dependências diretas por URL apenas neste comando. Confira antes as URLs do projeto. No npm 12, use `npm ci --allow-remote=root` para reinstalar as dependências a partir do arquivo de bloqueio.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "fluxograma" --language pt-BR
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language pt-BR --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language pt-BR --parameters brightside.json --out brightside.svg
```

Use `npx svgdiagram-ai search --language pt-BR` para ver todos os modelos, 25 por página, com os destaques primeiro. Acrescente `--offset 25` para ver os modelos de 26 a 50 e `--offset 50` para avançar mais uma página.

Abra o arquivo `brightside.json` em UTF-8, altere `strengths.points[0]`, salve e execute o último comando novamente. Sem `--example`, o comando `design` também mostra o esquema, os limites de caracteres e as opções de estilo.

## Como funciona o SVG Diagram

Para desenhar a arquitetura de um sistema, por exemplo, o agente lê o repositório e registra em JSON os nomes dos serviços e as conexões entre eles. O código do modelo mede cada rótulo com a fonte escolhida, calcula as quebras de linha e posiciona os elementos. Com os mesmos dados e configurações, você pode reproduzir o mesmo layout. [Compare o mesmo conteúdo em Mermaid e no SVG Diagram](https://svgdiagram.ai/pt-br/agents#difference-title).

- **Variedade de modelos.** Há diagramas de arquitetura, ilustrações isométricas, fluxogramas, linhas do tempo, roteiros de produto, matrizes, gráficos, funis, ciclos, organogramas, mapas mentais, comparações, vistas com as partes identificadas e mapas geográficos.
- **Execução local.** Depois da instalação, a busca e a renderização funcionam sem acesso à rede, chave de API ou navegador.
- **Fontes e ícones.** Escolha entre Inter, Source Sans 3, Archivo e Barlow Condensed. O SVG incorpora apenas os glifos usados, em formato WOFF2, para que o leitor veja o texto sem precisar instalar a fonte. Use os ícones de interface do Tabler e os logotipos coloridos de marcas da coleção `thesvg-color`.
- **Cores e fundo.** Escolha o estilo `clean`, `mono` ou `color`, alterne entre os modos claro e escuro, defina uma paleta com cores hexadecimais ou exporte com fundo transparente.

## Idiomas e exemplos

Pesquise em inglês (`en`), chinês simplificado (`zh-Hans`), alemão (`de`), espanhol (`es`), francês (`fr`), português do Brasil (`pt-BR`), japonês (`ja`), indonésio (`id`), chinês tradicional (`zh-Hant`), vietnamita (`vi`), coreano (`ko`), italiano (`it`), holandês (`nl`), turco (`tr`) ou polonês (`pl`). Em cada idioma, todos os modelos têm uma prévia, um exemplo editável e um SVG para baixar.

- Use o mesmo código de idioma para pesquisar, consultar o modelo e renderizar o diagrama. Passe `--language` na CLI ou `language` no SDK e no MCP. O SDK também exporta `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` e `LOCALIZED_DESIGNS`.
- Em `design.options`, exiba `option.label` para cada opção e `option.choiceLabels?.[value] ?? value` para cada valor. Ao renderizar, envie as chaves originais e os valores de `choices`.
- O idioma define os textos do catálogo, os exemplos, os rótulos do modelo, os formatos de datas e números e as variantes regionais dos caracteres. Seu texto permanece no idioma original. Mantenha os IDs do modelo e dos ícones, as chaves do JSON e as referências entre os nós.
- Para caracteres Han usados em vários idiomas, informe `zh-Hans` para chinês simplificado, `zh-Hant` para chinês tradicional, `ja` para japonês ou `ko` para coreano. Sem essa indicação, o mecanismo identifica o japonês pela presença de kana, o coreano pelo hangul e o chinês tradicional pelo bopomofo. Se houver apenas caracteres Han, usa as formas do chinês simplificado. O mecanismo de renderização mede e incorpora os glifos usados de Noto Sans SC, TC, JP ou KR.
- Se uma letra não tiver suporte, o erro indica o campo e o código Unicode. Consulte `repairs` no SDK para conferir as substituições de símbolos e as correções de IDs de ícones.

Agradecemos ao [KakuSVG](https://github.com/lummmmpy/KakuSVG) pela [contribuição inicial ao suporte a fontes CJK](https://github.com/tonyzedginidze/svgdiagram/issues/1). A distribuição de Noto Sans SC, TC, JP e KR segue a [SIL Open Font License](./Noto-OFL.txt).

## Galeria de modelos

Veja 12 exemplos da pasta `library/`. Clique em uma imagem para abrir o exemplo em português no editor. O código abaixo de cada imagem é o ID do modelo para usar na CLI ou no SDK.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/pt-BR/architecture-isometric-zone-platforms-service-blocks.webp" alt="Percurso de uma requisição pelas zonas da loja virtual em perspectiva isométrica" /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/pt-BR/architecture-layered-bands-logo-service-cards.webp" alt="Arquitetura da plataforma SaaS com serviços e conexões entre camadas" /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/pt-BR/chart-isometric-prism-columns-exact-heights.webp" alt="Receita trimestral por região representada pela altura das colunas isométricas" /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/pt-BR/comparison-isometric-balance-beam-weighted-blocks.webp" alt="Balança que compara o desenvolvimento e a compra de uma plataforma de cobrança" /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/pt-BR/cycle-synchronized-rings-shared-phase-seams.webp" alt="Anéis concêntricos que alinham as rotinas do cliente e da equipe" /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/pt-BR/framework-radar-ring-quadrants-numbered-blips.webp" alt="Radar tecnológico da engenharia com pontos numerados em quatro quadrantes" /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/pt-BR/funnel-stacked-right-callouts.webp" alt="Funil de vendas por autosserviço com as etapas explicadas à direita" /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/pt-BR/hub-orbit-rings-icon-satellites.webp" alt="Ícones das integrações em órbita ao redor do produto" /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/pt-BR/matrix-wave-arc-bands-scored-vendors.webp" alt="Matriz com arcos concêntricos para comparar as pontuações de plataformas de CRM" /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/pt-BR/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="Matriz de probabilidade e impacto dos riscos na migração do ERP" /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/pt-BR/cards-landscape-category-panels-logo-tiles.webp" alt="Aplicativos de IA generativa com logotipos e totais por categoria" /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/pt-br/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/pt-BR/cycle-quarter-panels-stage-output-inner-loop.webp" alt="Ciclo em quatro etapas com os resultados do uso de sugestões dos clientes" /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[Explorar os 1.073 modelos](https://svgdiagram.ai/pt-br/templates)

## Configuração do MCP

Execute `npx svgdiagram-ai mcp` na pasta do projeto após a instalação ou configure o servidor stdio local no seu cliente MCP. As configurações abaixo baixam a versão indicada no primeiro uso. A renderização dispensa conta e chave de API. Se o arquivo de configuração já existir, acrescente a entrada `svgdiagram` e mantenha os outros servidores.

**Claude Code**

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

**Antigravity (`~/.gemini/config/mcp_config.json`)**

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

**Codex (`~/.codex/config.toml`)**

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

**VS Code (`.vscode/mcp.json`)**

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

**Como executar a partir de um clone local**

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

O servidor MCP oferece quatro ferramentas.

| Ferramenta | Para que serve |
| --- | --- |
| `list_diagram_designs` | Percorre os 1.073 modelos ou pesquisa por formato ou categoria. Mantenha os filtros e passe 25, 50 e assim por diante em `offset` para avançar de 25 em 25 resultados. |
| `get_diagram_design` | Retorna o `parameterSchema` exato, as orientações de preenchimento, as opções e um exemplo pronto para renderizar. |
| `find_diagram_icons` | Busca ícones de interface do Tabler e logotipos da coleção `thesvg-color` pelo nome e retorna os IDs disponíveis. |
| `render_diagram` | Gera o SVG localmente. Informe `outPath` para salvar direto em um arquivo e poupar espaço no contexto do agente. |

Consulte os detalhes do modelo com `get_diagram_design` no MCP, `getDesign` no SDK de JS ou `design` na CLI. O campo `example` contém dados de exemplo editáveis no idioma escolhido. O campo `guidance` traz instruções de redação em inglês para o agente. Para extrair apenas os dados de exemplo com `design`, adicione `--example` depois do ID do modelo.

## Skill para agentes

A skill incluída usa a CLI local. Com as duas instaladas, você pode trabalhar offline e salvar o SVG no computador, sem criar um link de edição. A outra skill, [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/pt-BR.md), envia o conteúdo do diagrama ao svgdiagram.ai e pode retornar um link de edição. O comando a seguir instala a skill local.

```bash
npx skills add tonyzedginidze/svgdiagram
```

Depois de instalar a skill ou configurar o MCP, faça o pedido em português.

> Desenhe em português o fluxo de um pedido online. Verifique o estoque, faça a reposição se necessário e envie o pedido após a confirmação do pagamento. Se o pagamento falhar, avise o cliente. Salve como pedido.svg.

- Desenhe a arquitetura deste repositório e salve em `docs/architecture.svg`.
- Transforme estas notas de versão em uma linha do tempo em SVG para o modo escuro.
- Compare as três opções de implantação em uma matriz fácil de ler.

## CLI

Para desenhar uma arquitetura em camadas, pesquise pelo formato do diagrama. Confira a indicação de uso em `usageNote` e copie o ID do modelo escolhido.

```bash
# Pesquise por formato ou categoria
npx svgdiagram-ai search "arquitetura em camadas" --language pt-BR
npx svgdiagram-ai search --category timeline --language pt-BR

# Consulte o esquema e as opções, depois salve o exemplo para editar
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language pt-BR
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language pt-BR --example > content.json

# Procure IDs de ícones de interface e logotipos de marcas
npx svgdiagram-ai icons database --language pt-BR
npx svgdiagram-ai icons postgresql --language pt-BR

# Edite content.json e gere o SVG em modo escuro
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language pt-BR \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

Acrescente `--json` a `search` ou `icons` para receber o resultado da busca em JSON. No comando `render`, use `--parameters -` para ler o JSON da entrada padrão e `--out -` para enviar o SVG à saída padrão.

| Opção de renderização | Como usar |
| --- | --- |
| `--title` e `--caption` | Defina o título e a legenda abaixo do diagrama. |
| `--style` e `--appearance` | Escolha o estilo `clean`, `mono` ou `color` e o modo `light` ou `dark`. Os padrões são `clean` e `light`. |
| `--background` | Use `transparent` ou uma cor no formato `"#RRGGBB"`. Se omitir a opção, o fundo segue o modo escolhido. |
| `--font` | Escolha `inter` (padrão), `source-sans-3`, `archivo` ou `barlow-condensed`. |
| `--palette` | Informe de uma a oito cores entre aspas e separadas por vírgulas, como em `"#2563eb,#0ea5e9,#10b981"`. |
| `--options` | Passe em JSON as opções específicas do modelo listadas em `design.options`. Defina as cores em `--palette`. |

## SDK para JavaScript

Integre o `svgdiagram-ai` ao processo de geração da documentação com VitePress, Docusaurus, Astro ou Next.js. Você também pode usá-lo em rotinas de integração contínua (CI). Assim, você pode versionar os dados de cada diagrama em JSON no Git. Salve cada exemplo abaixo em um arquivo `.mjs` separado e execute com `node`.

### Editar um ponto forte da Brightside

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "pt-BR";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "Cardápio semanal personalizável";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### Buscar uma arquitetura e personalizar a paleta

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "pt-BR";
const { designs } = await listDesigns({ language, query: "arquitetura em camadas" });
const { example } = await getDesign(designs[0].id, { language });

const { svg, width, height, repairs } = await renderDiagram({
  design: designs[0].id,
  language,
  parameters: example,
  style: "clean",
  appearance: "light",
  font: "inter",
  palette: ["#2563eb", "#0ea5e9", "#10b981"],
});

await writeFile("architecture.svg", svg, "utf8");
console.log("Dimensões", width, "×", height);
if (repairs.length) console.log("Ajustes automáticos", repairs);
```

A chamada `listDesigns({ language: "pt-BR", offset: 25 })` retorna os modelos de 26 a 50 do catálogo. O campo `designs` contém a página atual e `total` indica quantos modelos correspondem à busca em todas as páginas. A opção `limit` define o tamanho da página. O padrão é 25 e o máximo é 200.

## Como contribuir

Aceitamos pull requests com novos modelos e componentes de layout. Cada modelo é um componente SVG em React que usa `svgdiagram-ai/kit` e inclui um esquema JSON estrito e dados de teste que permitem reproduzir os resultados.

Na raiz do repositório clonado, execute os comandos abaixo. Substitua o ID no último comando pelo do modelo que você quer verificar.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language pt-BR
```

Consulte o [guia de contribuição](./pt-BR/contributing.md) e o [vocabulário de campos e opções](./pt-BR/vocabulary.md) para conhecer os requisitos e testes dos modelos.

## Editor web e plugins

No [editor web](https://svgdiagram.ai/pt-br), você pode explorar os 1.073 modelos, editá-los manualmente e baixá-los em SVG ou PNG de graça. Não é preciso instalar nada nem criar uma conta.

Para converter o texto em contornos, entre na sua conta e escolha **Salvar no espaço de trabalho** (**Salvar** em telas pequenas) no editor de modelos. No espaço de trabalho, escolha **Export → Outlined SVG**. As letras mantêm a aparência, mas você não pode mais editá-las como texto no arquivo baixado. Com uma conta, você também pode gerar um diagrama personalizado com IA, sem usar um modelo, por 1 crédito.

- [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) permite inserir e editar diagramas SVG ao lado dos arquivos Markdown.
- [Obsidian](https://community.obsidian.md/plugins/svgdiagram) permite escolher um modelo e incorporar o SVG diretamente no seu cofre.
- [Figma](https://www.figma.com/community/plugin/1690874167414800723) insere diagramas vetoriais editáveis na área de trabalho.
- [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) permite explorar modelos e renderizar diagramas na conversa.
- O [aplicativo para Windows](https://apps.microsoft.com/detail/9NL4T562L661) oferece modelos offline, layouts de planilhas e exportação em SVG, PNG e PDF.
- As extensões para [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) e [Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee) permitem explorar os modelos e salvar SVGs direto do navegador.

## Licença

- O mecanismo de renderização e os modelos seguem a licença [GNU AGPL-3.0](../LICENSE).
- Pela [permissão adicional prevista na Seção 7](../LICENSE), os diagramas gerados com o seu conteúdo, inclusive em SVG e PNG, não são obras derivadas do software nem dos modelos. Você pode usar, copiar, modificar, publicar, incorporar, vender e distribuir os resultados sob a licença que escolher, para fins pessoais ou comerciais, sem obrigação de atribuição ou de copyleft.
