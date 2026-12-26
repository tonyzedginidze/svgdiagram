# Como contribuir com o SVG Diagram

[Guia em português do Brasil](../pt-BR.md) · [Vocabulário de campos e opções](./vocabulary.md) · [English](../../CONTRIBUTING.md)

Agradecemos as contribuições, principalmente novos modelos de diagrama, melhorias de layout e correções de bugs.

## Preparar o ambiente de desenvolvimento

Use o Node.js 22 ou posterior para a instalação. O mecanismo de renderização também funciona com o Node.js 20.6 ou posterior e com o Bun, mas uma das dependências exige o Node.js 22 quando a verificação de versões do npm está em modo estrito.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

No dia a dia, o teste rápido compila o projeto e verifica os catálogos, o SDK, a CLI e o servidor MCP. Para executar todos os testes, rode `npm run build` e depois `npm test`. A suíte completa também renderiza todos os exemplos traduzidos com até duas threads e mostra o progresso por idioma.

Para preparar a publicação, `npm run release:prepare` compila o projeto, gera o pacote e executa todos os testes nos arquivos extraídos. O pacote verificado e a soma de verificação SHA-256 ficam em `releases/`. Use `npm run release:publish -- --dry-run` para simular a publicação. O comando `npm run release:publish` confere a soma e publica o mesmo pacote. Se fizer alterações, prepare o pacote novamente.

Mantenha o React e o React DOM na mesma série de versões. Antes de atualizá-los, execute os testes do Node e também `NODE_ENV=production bun test test/oss.test.mjs`. No modo de produção, o React DOM 19.3.1 falhou ao carregar com o Bun 1.3.8. Verificamos que a versão 19.2.9 funciona com o Bun 1.3.8 e o 1.3.14.

## Criar um modelo de diagrama

Cada modelo tem sua própria pasta em `library/<id>/`.

```text
library/<id>/
  design.json        # Metadados do modelo (id, title, description, usageNote, categories, sourceFile)
  <id>.jsx           # Componente React que define o layout SVG e importa de "svgdiagram-ai/kit"
  stable.js          # Definição de responseSchema, validate(), systemInstruction, options e render()
  fixtures/
    canonical.json   # Exemplo principal exibido por `node bin/svgdiagram.js design <id>`
    minimum.json     # Menor número de itens permitido
    maximum.json     # Maior número de itens permitido, com todos os campos do esquema preenchidos
    long-words.json  # Teste com palavras muito longas sem espaços
    uneven.json      # Rótulos de comprimentos muito diferentes entre os itens
    unicode.json     # Caracteres latinos acentuados
```

### Requisitos de todos os modelos

1. **Importe apenas de `"react"`, de `"svgdiagram-ai/kit"` e de arquivos da mesma pasta.** Nunca use caminhos internos de `src/` nem importe módulos pela rede.
2. **Use os nomes de campos e opções do [vocabulário compartilhado](./vocabulary.md).**
3. **Meça os textos e evite sobreposições.** Use `measureText` e `wrapLines` de `svgdiagram-ai/kit` para calcular o espaço necessário para os rótulos. Evite estimar a largura das caixas a olho.
4. **Dê suporte aos temas claro e escuro e às quatro fontes incluídas.** Obtenha as cores com `useTheme()`. Evite fixar valores hexadecimais que só funcionem no tema claro.
5. **Rejeite entradas inválidas.** A função `validate()` deve lançar uma exceção sempre que uma restrição de `responseSchema` for violada, incluindo `maxLength`, `minItems`, `maxItems`, `required`, `enum` e os limites numéricos.

### Traduzir um novo modelo

O arquivo `canonical.json` fornece o exemplo em inglês. Para cada um dos outros idiomas de `src/library/diagram-languages.js`, adicione o ID do modelo aos arquivos correspondentes em `src/library/`. O índice de títulos em chinês e os arquivos dos demais idiomas devem conter exatamente os IDs publicados.

- Registre o nome do modelo em `titles/<tag>.js` e a descrição e a nota de uso em `descriptions/<tag>.js`.
- Coloque o título traduzido do exemplo em `example-titles/<tag>.js`. Em `examples/<tag>.json`, associe cada texto visível de `canonical.json` à sua tradução. Inclua o título e os nomes de marcas, mesmo quando não mudarem. Preserve as chaves do esquema, os IDs, os dados numéricos, as unidades e as referências.
- Adicione os novos nomes de campos e os rótulos das opções e de seus possíveis valores a `fields/<tag>.js`. Use `labels/<tag>.js` para as anotações próprias do modelo e traduza-as antes de medir o texto. Mantenha intacto o texto fornecido pelo usuário.

### Adicionar um idioma

- Adicione o código do idioma e o nome de exibição a `src/library/diagram-languages.js`. Crie os arquivos de catálogo descritos acima para todos os modelos publicados. Use o mesmo código nos nomes dos arquivos e em `--language`.
- Adicione os nomes das categorias e os termos de busca a `src/library/search/<tag>.js`. Importe e registre esse vocabulário em `src/library/search/vocabulary.js`.
- Crie `bin/messages/<tag>.json` para a CLI e preserve todos os marcadores de substituição. Inclua o idioma em `SKILL.md` e em `skills/svgdiagram/SKILL.md`.
- Traduza o guia completo em `docs/<tag>.md`, o guia de contribuição em `docs/<tag>/contributing.md` e o vocabulário em `docs/<tag>/vocabulary.md`. Crie links entre os três documentos e adicione links para o novo idioma ao README e à navegação dos guias em inglês.
- Ao adicionar um campo ou uma opção, atualize as definições em inglês e todas as traduções na mesma alteração. O verificador lê as chaves e os tipos de `docs/vocabulary.md`, em inglês. Preserve cada nome, tipo e posição de linha para que o verificador possa compará-los.
- Compile o projeto e execute os testes indicados no início deste guia. Com o novo código de idioma, teste a busca, salve um SVG em arquivo e encaminhe a saída de outra renderização por um pipe. Experimente as quatro fontes com exemplos longos e curtos. Confira a tipografia e o retângulo que delimita o desenho.

### Validar o modelo no seu computador

Antes de abrir um pull request, execute o verificador incluído no projeto. Substitua o ID do exemplo pelo ID do seu modelo. Use a mesma sessão do terminal para os comandos de prévia a seguir.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language pt-BR
```

O comando `npm run check` executa `node bin/svgdiagram.js check`. O verificador compila o modelo `.jsx`, valida `design.json` e confere os nomes dos campos e as opções com base no [vocabulário em inglês](../vocabulary.md). Também verifica se `validate()` rejeita uma seleção de variações inválidas de `maximum.json`. O verificador renderiza cada caso de teste com as aparências `light` e `dark` e com cada uma das quatro fontes `inter`, `source-sans-3`, `archivo` e `barlow-condensed`.

No comando `check`, o argumento `--language` só muda o idioma das mensagens. Depois de adicionar um modelo ou traduzir o catálogo, compile o projeto de novo com `npm run build`. Para ver a prévia de um exemplo traduzido, use o mesmo código de idioma em `design` e `render`.

```bash
node bin/svgdiagram.js design "$id" --language pt-BR --example > /tmp/exemplo-pt-BR.json
node bin/svgdiagram.js render "$id" --language pt-BR --parameters /tmp/exemplo-pt-BR.json --out /tmp/previa-pt-BR.svg
```

### Conferir o resultado visual

Antes de enviar o modelo, abra no navegador os arquivos SVG gerados nos modos claro e escuro. Estes comandos usam o exemplo em português do Brasil que você acabou de salvar.

```bash
node bin/svgdiagram.js render "$id" --language pt-BR \
  --parameters /tmp/exemplo-pt-BR.json \
  --out /tmp/previa-clara.svg

node bin/svgdiagram.js render "$id" --language pt-BR \
  --parameters /tmp/exemplo-pt-BR.json \
  --appearance dark \
  --out /tmp/previa-escura.svg
```

Para conferir o exemplo original em inglês, use `--parameters "library/$id/fixtures/canonical.json"` e omita `--language pt-BR` nos dois comandos.

Anexe à descrição do pull request capturas de tela das versões clara e escura. Assim, quem fizer a revisão poderá avaliar rapidamente a tipografia, o espaçamento e o equilíbrio visual.

## Licença

Ao enviar um pull request, você concorda em licenciar suas contribuições nos termos da [licença AGPL-3.0 do repositório, com a permissão adicional para os resultados gerados (Output Grant)](../../LICENSE).
