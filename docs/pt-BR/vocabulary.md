# Vocabulário de campos e opções

[Guia em português do Brasil](../pt-BR.md) · [Como contribuir](./contributing.md) · [English](../vocabulary.md)

Este vocabulário define os nomes dos campos de conteúdo e das opções dos modelos estáveis de diagrama. O modelo de IA lê esses nomes em cada esquema de resposta. O código e as pessoas que revisam os diagramas usam esses nomes em centenas de modelos. Por isso, um mesmo conceito deve ter o mesmo nome em todos eles.

A função `designVocabularyIssues` lê as tabelas do [vocabulário original em inglês](../vocabulary.md), que é a referência para as chaves e os tipos. O verificador executado por `npm run check` rejeita modelos que usem nomes fora da lista, atribuam outro tipo a um nome registrado ou alterem algo além do rótulo e do valor padrão de uma opção compartilhada. Esta tradução mantém as chaves, os tipos e os valores aceitos pelo esquema. O [guia de contribuição](./contributing.md) explica como criar e validar um modelo de diagrama.

## Regras

- Cada nome tem um só significado. Um nome só admite mais de um tipo quando o mesmo conceito assume formas diferentes. Por exemplo, `value` é um número quando o desenho está em escala e um texto quando o valor aparece como foi escrito.
- Antes de criar um nome, verifique se as tabelas já trazem um nome para esse conceito. Se nenhum servir, inclua o novo nome, o tipo e o significado na mesma alteração que adiciona o modelo que precisa dele.
- Escolha o campo de cabeçalho de acordo com sua função.
  - `title` é o título de um cartão, de um bloco ou do diagrama inteiro.
  - `name` é o nome próprio de uma entidade independente, como uma pessoa, um plano, uma opção, um conjunto, uma raia ou um grupo.
  - `label` é o texto curto de um elemento gráfico que não seja um cartão, como um nó, uma aresta, uma barra, uma fatia, um evento, uma estatística ou um eixo.
- O texto secundário abaixo de qualquer um desses cabeçalhos é `description`, seja qual for a extensão. O limite e as instruções do campo determinam o tamanho. As frases curtas de apoio listadas abaixo de um item são `points`.
- O nome descreve a função do campo na estrutura. Por exemplo, use `branches` e `tag` mesmo que o assunto do exemplo principal sugira `audiences` e `channel`. Reserve nomes temáticos para os casos em que o assunto é parte da identidade do modelo, como os blocos de um método de análise específico ou uma lista de expressões recomendadas e expressões a evitar.
- Uma coleção recebe o nome do que contém no plural (`steps`, `nodes`, `stages`). Para funções que formam um par, use o nome de cada uma (`pros` e `cons`, `dos` e `donts`). O cabeçalho de uma função ou coluna segue o formato `<role>Label` (`prosLabel`, `statusLabel`).
- Use `start` e `end` para as extremidades de um intervalo. Use `from` e `to` para as extremidades de uma aresta, com os valores de `id` dos nós.
- Use `kind` para uma variante de um conjunto fixo e `tone` para uma cor que tenha significado próprio. Coloque o texto de um estado em `status` e a cor em `tone`.
- Incorpore as opções de estilo compartilhadas com o operador de propagação (`...`), mantendo intactos `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` e `PERSON_STYLE_OPTIONS`. O modelo só pode mudar o rótulo, para esclarecer o que a opção controla (por exemplo, “Marcadores dos subitens”), e o valor padrão, quando a composição exigir (por exemplo, uma linha tracejada facilita a leitura de um caminho sinuoso em um roteiro). As opções que não fazem parte de nenhum conjunto compartilhado constam na seção [Opções](#opções).

## Campos de conteúdo

| Nome | Tipo | Significado |
| --- | --- | --- |
| `ab` | string | Rótulo da interseção do primeiro conjunto com o segundo. |
| `aboveLabel` | string | Texto da legenda que explica o significado de uma marca acima da linha de referência informada, como “Com prejuízo”. |
| `absoluteColumn` | boolean | Indica se a referência à coluna informada deve permanecer fixa ao copiar uma fórmula. |
| `absoluteRow` | boolean | Indica se a referência à linha informada deve permanecer fixa ao copiar uma fórmula. |
| `acceptanceNumber` | integer | Número máximo de defeitos observados que a regra de amostragem de aceitação informada admite. |
| `ac` | string | Rótulo da interseção do primeiro conjunto com o terceiro. |
| `accessSide` | string | Lado da área ocupada a partir do qual se estende a área de manutenção, identificado em relação à parede. |
| `accurateWithin` | number | Distância máxima entre o desvio médio de um grupo e o centro do alvo para que o grupo ainda seja considerado exato, na unidade comum. |
| `acquisitionCost` | number | Desembolso para adquirir uma coorte, calculado na mesma base que a margem de contribuição posterior. |
| `active` | array | Tamanhos informados dos itens em andamento de um grupo, na ordem em que foram iniciados, com uma marca por item. |
| `activeCount` | integer | Número inteiro de unidades em uso de um grupo, limitado à sua `capacity`. |
| `actualCost` | number | Despesa acumulada até a data do relatório. |
| `actualCount` | integer | Quantidade inteira realizada, medida pelo mesmo critério da quantidade planejada. |
| `added` | integer | Quantidade inteira de trabalho adicionada ao escopo em um período, comparada com o trabalho concluído no mesmo período. |
| `adoptionPercent` | number | Percentual de adoção de um recurso entre os usuários ou as contas a que ele se destina. O valor 1 representa 1%. A ausência do campo indica que o recurso ainda não está disponível. |
| `actualMass` | number | Massa medida de uma encomenda ou embalagem. |
| `ad` | string | Rótulo da interseção do primeiro conjunto com o quarto. |
| `accounts` | array | Contas identificadas no livro razão que fazem parte de um conjunto completo e finito de lançamentos. |
| `accountId` | string | Referência exata à conta informada do livro razão que recebe o lançamento. |
| `action` | string | Ação da pessoa em uma etapa da jornada. |
| `actors` | array | Pessoas ou clientes que usam o sistema em um diagrama de contexto. |
| `adapterVersion` | string | Referência exata à versão do adaptador informada em uma combinação de versões compatíveis entre si. |
| `adapterVersions` | array | Rótulos completos informados para o eixo de versões do adaptador. |
| `addressableCount` | integer | Número de registros classificados como casos que podem ser resolvidos, segundo o critério indicado. |
| `ageIndex` | integer | Índice de desenvolvimento dentro da coorte de origem, com contagem a partir de 1. |
| `ageMonths` | integer | Número de meses inteiros de existência ou de pendência de um item. |
| `ages` | array | Número de dias inteiros em andamento de cada item ainda em execução, na ordem da solicitação, com uma marca por item. |
| `agents` | array | Partes identificadas para as quais se definiu um modelo de preferência por recursos. |
| `ageRange` | object | Intervalo de idades exatas selecionado em um eixo de idade comum previamente definido. |
| `after` | object or string or number | Lado “depois” de uma comparação ou valor de uma linha depois da mudança. É um número quando representado em escala. |
| `afterLabel` | string | Nome do lado “depois” na legenda de um gráfico de antes e depois. |
| `aisle` | integer | Número do corredor de armazenamento, com contagem a partir de 1. |
| `aisleClearance` | integer | Distância entre a frente da gaveta fechada e o plano que limita o espaço livre, na direção de abertura. |
| `aisles` | integer | Número de corredores paralelos de armazenamento. |
| `aisleSpacing` | number | Distância em metros entre as linhas centrais de corredores adjacentes. |
| `alignedLabel` | string | Texto da legenda que explica o significado de uma marca alinhada, como “Alinhado” no idioma da solicitação. |
| `aliveThrough` | integer | Último ano informado em que se sabia que a pessoa estava viva, quando não se informa o ano de falecimento. |
| `allocations` | array | Parcelas identificadas de um conjunto completo de recursos, atribuídas a partes ou a iniciativas agrupadas. |
| `alternatePath` | array | Pontos de passagem exatos, em ordem, na rota alternativa entre os mesmos pontos de partida e chegada. |
| `alternatives` | array | Sequências ordenadas e mutuamente exclusivas de referências exatas a símbolos em uma cláusula da gramática fornecida. |
| `angleUnit` | string | Unidade informada para uma grandeza angular. |
| `annualDemand` | number | Quantidade de unidades do estoque que se espera consumir em um ano. |
| `answer` | string | Resposta na aresta de entrada de um nó da árvore de decisão. |
| `answerSeconds` | number | Meta de tempo máximo de espera, em segundos, até o atendimento de um contato. |
| `appliedLoads` | array | Cargas informadas com as posições ou áreas de aplicação exatas em um modelo estático definido. |
| `area` | number | Área de um andar ou de uma unidade imobiliária, expressa na unidade espacial comum. |
| `arrival` | integer or number | Instante de chegada de um registro na coordenada temporal comum. |
| `arrivalRate` | integer or number | Taxa de entrada de trabalho por unidade de tempo declarada em um modelo de filas. |
| `arrivals` | array | Horários de chegada dos registros de uma raia segundo o mesmo relógio, todos no mesmo dia. |
| `aspect` | string | Aspecto comparado em uma linha de antes e depois. |
| `artboard` | object | Limites informados da prancheta de desenho em um plano. |
| `assemblies` | array | Subconjuntos identificados e quantidades de cópias necessárias para montar um conjunto completo. |
| `assemblyId` | string | Referência exata a um conjunto ou subconjunto informado. |
| `assessments` | array | Avaliações de elegibilidade ou de preparo, uma por combinação de função e candidato. |
| `asset` | object | Imagem de origem identificada e suas dimensões geométricas. |
| `assets` | array | Ativos financeiros disponíveis para uma carteira em um horizonte de tempo comum. |
| `assignedSeats` | integer | Estações de trabalho atribuídas a uma equipe em um bloco de mesas. |
| `asOf` | string | Horário da captura do estado, no formato `HH:MM` de 24 horas. |
| `attributes` | array | Atributos usados para comparar as opções. |
| `atoms` | array | Átomos identificados de um modelo de Lewis finito previamente definido. |
| `atRiskLabel` | string | Texto da legenda para as partes consideradas em risco por se apoiarem em uma parte frágil, como “Cai junto”. |
| `atRiskTimes` | array | Instantes em ordem estritamente crescente, a partir de 0, em que se marca o eixo de tempo do gráfico de sobrevivência e se registram na tabela as contagens calculadas de indivíduos em risco. |
| `audience` | string | Público atendido por um plano ou serviço mapeado. |
| `averageAssets` | number | Média do ativo total durante o período do relatório. |
| `averageEquity` | number | Patrimônio líquido médio no período do relatório, com a mesma base de participação societária do lucro líquido. |
| `axis` | object | Único eixo nomeado de um espectro, com seu rótulo e seus extremos inferior e superior. |
| `averageLabel` | string | Cabeçalho da linha ou da marca que mostra uma média calculada. |
| `backLabel` | string | Nome da fileira de trás em um layout de duas fileiras, reservada aos itens adiados de propósito, como “Bocas de trás” em um fogão. |
| `backstage` | string | Atividade do serviço que o cliente não vê em uma etapa da jornada. |
| `ballots` | array | Registros distintos de cédulas com preferências em ordem e suas respectivas contagens. |
| `bands` | array | Faixas de uma quantidade cobrada conforme o uso. |
| `bandwidth` | number or integer | Metade da largura do suporte de suavização na unidade do eixo de observações, de acordo com o modelo de densidade declarado. |
| `bankTransactions` | array | Lançamentos do extrato bancário, com os grupos de conciliação explicitamente conhecidos, quando houver. |
| `bars` | array | Barras de um gráfico de barras ou de colunas. |
| `base` | number | Resultado informado do cenário de referência em relação ao qual se medem as variações na análise de sensibilidade. |
| `baseCharge` | integer | Valor monetário fixo devido antes da aplicação das faixas progressivas de uso. |
| `baseLabel` | string | Cabeçalho que identifica o cenário de referência de uma análise de sensibilidade, como “Cenário base”. |
| `baselineCount` | integer | Número de medições iniciais usadas para estimar os limites de referência do processo. |
| `basket` | string | Identificação exata da cesta de uma compra registrada. |
| `baskets` | array | Cestas ou comprovantes de compra identificados pelo nome, com os produtos comprados juntos. |
| `bay` | integer | Número da posição de coleta a partir do corredor transversal dianteiro, com contagem iniciada em 1. |
| `bays` | integer | Número de posições de trabalho ou armazenamento que se repetem ao longo de uma fileira ou de um corredor. |
| `baySpacing` | number | Distância em metros entre posições de coleta consecutivas. |
| `benefit` | integer | Benefício atribuído a um projeto selecionado, em unidades inteiras que se somam às dos demais projetos. |
| `benefitUnit` | string | Unidade comum dos benefícios de projetos que podem ser somados. |
| `better` | string | Direção favorável da métrica, conforme informado. Use `higher` quando valores maiores forem melhores e `lower` quando os menores forem melhores. |
| `ball` | object | Referência informada da posição da bola em direção ao gol no registro das posições em campo. |
| `basis` | string | Indica se os valores do gráfico são quantidades ou percentuais de um mesmo total. |
| `bearing` | integer | Direção de onde vem o vento, medida em graus no sentido horário no plano norte-leste declarado. Em caso de calmaria, informe `null` explicitamente. |
| `bids` | array | Ordens identificadas com preço e quantidade em um livro de ofertas para alocação. |
| `billedQuantity` | integer | Quantidade de unidades inteiras cobradas em uma linha de fatura associada à cotação correspondente. |
| `billedUnitPrice` | number | Preço cobrado por unidade em uma linha de fatura associada à cotação correspondente. |
| `bleed` | number | Sangria informada em cada lado da arte além da linha de corte final. |
| `bonds` | array | Ligações químicas identificadas entre átomos especificados em um modelo finito declarado. |
| `boats` | array | Itens representados como barcos atracados que flutuam em um nível de referência informado. O valor de cada item determina sua posição em relação a esse nível. |
| `both` | integer | População na interseção dos dois conjuntos declarados em um retrato de cobertura de dois conjuntos. |
| `backgroundTint` | integer or number | Componente de fundo informado para um dos corantes de impressão declarados. |
| `bc` | string | Rótulo da interseção do segundo conjunto com o terceiro. |
| `before` | object or string or number | Lado “antes” de uma comparação ou valor de uma linha antes da mudança. É um número quando representado em escala. |
| `beforeLabel` | string | Nome do lado “antes” na legenda de um gráfico de antes e depois. |
| `belowLabel` | string | Texto da legenda que explica o significado de uma marca sobre a linha de referência informada ou abaixo dela, como “Lucrativo a este preço”. |
| `bestFor` | string | Situação em que uma opção é a escolha certa. |
| `billingMode` | string | Forma de cobrança das faixas de uso. |
| `birthAssignment` | string | Sexo atribuído ao nascer, informado explicitamente. Também se pode declarar que não houve atribuição. |
| `birthYear` | integer | Ano de nascimento da pessoa no calendário gregoriano. |
| `bins` | array | Intervalos numéricos informados com suas contagens de observações. |
| `binWidth` | integer | Largura comum dos intervalos de uma distribuição agrupada em faixas de mesma largura. |
| `booked` | number | Valor dos negócios fechados na moeda e no período do relatório. |
| `bottomHeight` | integer | Altura da borda inferior de uma tela vertical. |
| `breakdown` | array | Subdivisões de uma parte do total, cuja soma deve ser exatamente igual ao valor dessa parte. |
| `breakdownOf` | string | Rótulo exato da parte do total que será detalhada em subdivisões. |
| `breakers` | array | Circuitos de um quadro de disjuntores em ordem numérica, cada um com a carga informada em relação à própria capacidade e a indicação de desarme. |
| `bits` | string | Combinação exata de bits de entrada na ordem declarada das variáveis booleanas. |
| `block` | string | Bloco fixo do quadro que uma entrada preenche. |
| `blockers` | array | Obstáculos que juntos formam uma barreira. Cada um ocupa uma fiada do muro, de baixo para cima. |
| `blockersLabel` | string | Nome da barreira formada pelos obstáculos, exibido como cabeçalho acima deles. |
| `blocks` | array | Blocos rotulados de um quadro, cada um com sua lista de tópicos, ou elementos fixos de um método de análise específico. |
| `boardSize` | integer | Número informado de interseções em cada eixo de um tabuleiro finito completo. |
| `borderWidth` | integer or number | Espessura da borda da imagem original na unidade de coordenadas declarada. |
| `bottomLeft` | string | Rótulo do quadrante inferior esquerdo. |
| `bottomRight` | string | Rótulo do quadrante inferior direito. |
| `bottom` | integer or number | Recuo em relação à borda inferior da imagem original, na unidade de coordenadas declarada. |
| `boundary` | object | Grupo externo que contém todos os outros grupos. |
| `boxes` | array | Áreas ocupadas pelas caixas opacas nas posições informadas, com a hierarquia exata de contextos e os níveis originais de empilhamento. |
| `branches` | array | Ramificações que partem de um tema central. |
| `branchLabel` | string | Cabeçalho acima dos nomes das ramificações. |
| `budget` | integer or number | Limite de gastos para um pacote, uma oferta elegível ou um registro de compromissos, na unidade de valor declarada. |
| `buffers` | array | Reservas de segurança, cada uma com sua margem disponível e a exposição que a pressiona, ambas na mesma unidade. |
| `buffer` | integer | Reserva de contingência declarada para um plano ou uma implantação, em unidades inteiras. |
| `bufferUsed` | integer | Unidades inteiras da reserva de contingência consumidas até um ponto de controle. |
| `buckets` | array | Faixas com limites que recebem um único montante em ordem estrita de prioridade. Cada faixa absorve até sua capacidade e repassa o excedente à seguinte. |
| `cabinetDepth` | integer | Distância do fundo do armário até a frente fechada, medida no eixo de deslocamento da gaveta. |
| `calendars` | array | Calendários identificados com os dias exatos da semana que normalmente entram na contagem. |
| `callouts` | array | Rótulos que apontam para partes do objeto representado. |
| `candidateLabel` | string | Cabeçalho da coluna de candidatos. |
| `candidates` | array | Opções de uma decisão por pontuação ou classificação. |
| `candidateStarts` | array | Duas posições iniciais informadas e rotuladas para a tarefa que pode ser deslocada na comparação. |
| `capitalCall` | number | Capital que os investidores integralizaram em um fundo durante o período indicado. |
| `cards` | array | Cartões de um layout de cartões. |
| `capacity` | integer or number | Quantidade disponível de um recurso, informada explicitamente na mesma base dos compromissos. |
| `capacityLabel` | string | Cabeçalho que identifica a quantidade disponível de um recurso informada explicitamente. |
| `cars` | array | Cabines ou grupos de elevadores identificados pelo nome e os andares exatos a que atendem. |
| `cartonLength` | number | Comprimento da base da caixa no sentido do comprimento do palete. |
| `cartonWidth` | number | Largura da base da caixa no sentido da largura do palete. |
| `cashFlows` | array | Recebimentos ou pagamentos em dinheiro, com as respectivas datas, atribuídos a projetos de investimento. |
| `cashReceived` | number | Valor efetivamente recebido no período em relação ao contrato declarado ou ao registro completo de liquidações. |
| `caught` | integer | Número inteiro de unidades que uma rede de proteção, um controle ou uma política conseguiu deter, ao lado das que passaram pelas brechas. |
| `ceiling` | number | Valor limite da resposta modelada de um canal sujeito à saturação. |
| `censored` | integer | Indivíduos cuja observação termina na idade especificada sem que se tenha observado o evento. |
| `centerSeats` | integer | Número de assentos no bloco central de uma fileira. |
| `challenges` | array | Objeções associadas a argumentos de apoio específicos e suas respectivas respostas. |
| `changeLabel` | string | Cabeçalho da variação calculada em relação ao período anterior, como “Em relação a julho”. |
| `channels` | array | Canais de mídia identificados pelo nome, com gastos e parâmetros do modelo de resposta. |
| `cheap` | number | Proporção dos entrevistados que consideram determinado preço baixo, inclusive os que o consideram baixo demais. |
| `checkpoints` | array | Pontos de controle registrados, como cópias de recuperação, observações de estado com data ou janelas de previsão datadas. |
| `choice` | string | Alternativa de decisão à qual um resultado pertence. |
| `choices` | array | Alternativas categóricas informadas que pertencem a dimensões identificadas pelo nome exato. |
| `claim` | string | Proposição central examinada no diagrama de argumentação. |
| `claims` | array | Sinistros independentes avaliados segundo a mesma regra por evento. |
| `classes` | array | Classes de ingressos identificadas pelo nome e com os respectivos valores de face. |
| `clientVersion` | string | Referência exata à versão do cliente informada em uma combinação de versões compatíveis entre si. |
| `clientVersions` | array | Rótulos completos informados para o eixo de versões do cliente. |
| `cliffMonths` | integer | Meses de serviço até a primeira aquisição de direitos. |
| `closePrice` | number | Preço de fechamento informado para um dos pregões observados. |
| `closures` | array | Exceções de calendário informadas que suspendem o trabalho normalmente previsto para essas datas. |
| `cohort` | string | Identificação exata da coorte de uma observação. |
| `color` | string | Cor física do material ou ingrediente representado em corte, expressa como um literal hexadecimal de seis dígitos. |
| `combinations` | array | Seleções identificadas pelo nome, cada uma com exatamente uma das opções informadas por dimensão categórica. |
| `completed` | integer | Quantidade inteira de trabalho concluída em um período, deduzida do trabalho ainda em aberto. |
| `commissionPercent` | number | Comissão marginal de vendas como percentual dos negócios fechados atribuídos ao vendedor dentro de uma faixa. |
| `commitments` | array | Demandas planejadas de recursos que podem deixar parte da capacidade ociosa ou excedê-la. |
| `compartments` | array | Divisões de tamanho fixo e igual de um recipiente, na ordem fornecida, cada uma com uma quantidade informada e desenhada em unidades contáveis. |
| `capInsets` | object | Recuos nas coordenadas da imagem original que definem cantos fixos e uma faixa central extensível em cada eixo. |
| `categories` | array | Rótulos ordenados do eixo de categorias de um gráfico ou ramificações de causas agrupadas. |
| `category` | string | Categoria em destaque acima do título de um cartão ou referência exata à categoria de uma causa contabilizada. |
| `cells` | array | Células de uma grade, cada uma posicionada por `row` e `column`. |
| `children` | array | Vínculos dos elementos filhos, na ordem original informada. |
| `chromosomes` | array | Registros identificados de cromossomos homólogos com centrômero, em uma representação ilustrativa do complemento cromossômico completo. |
| `clauses` | array | Cláusulas ordenadas de uma gramática de tokens, cada uma com suas sequências alternativas e seus limites de ocorrência preservados. |
| `classLabels` | object | Traduções opcionais de todas as classes fixas de um gráfico de classificação. |
| `cliffLabel` | string | Cabeçalho que identifica o limite em que um estado ordenado pode passar abruptamente ao desordenado, como “Abismo da complacência”. |
| `causes` | array | Causas de uma análise de causa e efeito, agrupadas por categoria ou associadas a caminhos específicos que levam a um evento de perda de controle. |
| `center` | string | Rótulo desenhado no centro de um anel, de uma interseção ou de um painel de mudança proposta. |
| `cd` | string | Rótulo da interseção do terceiro conjunto com o quarto. |
| `centerLabel` | string | Cabeçalho que identifica o que `center` representa, como um objetivo comum. |
| `championLabel` | string | Cabeçalho com o título do vencedor geral de uma chave eliminatória, como “Campeão”. |
| `change` | string | Variação informada de uma métrica, exibida como foi escrita. |
| `changeovers` | array | Durações informadas de preparação na passagem de um estado operacional específico para outro, levando em conta a direção da transição. |
| `changes` | array | Linhas de comparação entre antes e depois. |
| `attacks` | array | Ataques musicais na ordem informada, com durações na unidade de tempo musical declarada. |
| `barres` | array | Pestanas feitas com um único dedo sobre cordas específicas do instrumento em uma mesma casa. |
| `baseId` | string | Face original exata que serve de referência para a orientação declarada da dobra do poliedro. |
| `characteristics` | array | Características técnicas informadas cujas relações e correlações aos pares são exibidas. |
| `characteristicId` | string | Referência exata a uma característica técnica informada. |
| `characteristicIds` | array | Referências exatas às características técnicas informadas que formam um par não ordenado de correlação. |
| `check` | object | Decisão à qual o fluxo retorna a cada nova tentativa. |
| `checked` | boolean | Indica se a tarefa foi concluída. |
| `chasm` | string | Nota sobre a lacuna entre os primeiros adeptos e a maioria inicial em uma curva de adoção. |
| `chip` | string | Texto curto da etiqueta de uma etapa. |
| `chipKind` | string | Tipo de conteúdo da etiqueta de uma etapa. |
| `code` | string | Código curto da marca, composto de uma letra ou um dígito que identifica uma entrada de `codes`. |
| `codes` | array | Legenda de uma grade codificada, com cada código e seu significado. |
| `cohorts` | array | Grupos que começaram juntos, cada um com a contagem inicial e o número de integrantes que permanecem em cada período posterior. |
| `colorants` | array | Conjunto completo dos componentes identificados das tintas de impressão segundo o modelo de separação declarado. |
| `column` | integer or string | Coluna da célula, indicada por um índice que começa em 0 ou pelo identificador exato da coluna informada, conforme definido no contrato. |
| `committed` | number | Valor adicional de vendas em negociação com compromisso de fechamento, excluídos os negócios já fechados. |
| `comparisonLabel` | string | Nome exato a exibir para o grupo ou a série de comparação informada. |
| `comparisonValue` | number | Valor do elemento de comparação no mesmo instante e na mesma base de observação. |
| `componentUses` | array | Quantidades de componentes por cópia de cada subconjunto identificado. |
| `containers` | array | Contêineres identificados com nível, pilha e destino de descarga. |
| `contracts` | array | Acordos comerciais identificados pelo nome, com as datas de aviso e renovação. |
| `contribution` | number | Margem de contribuição do produto após a dedução dos custos variáveis, na mesma unidade monetária da receita. |
| `controlCount` | integer | Número total de participantes observados no grupo de controle de um experimento. |
| `controlSuccesses` | integer | Conversões observadas no grupo de controle. |
| `coreRadius` | number | Raio informado da superfície externa do núcleo, abaixo do material enrolado. |
| `correlation` | number | Coeficiente de correlação entre os retornos dos dois ativos declarados. |
| `cost` | integer or number | Investimento necessário para um projeto indivisível ou valor total comparável de uma oferta informada. |
| `costCells` | array | Conjunto completo dos custos observados nos pares de cenário e opção identificados explicitamente. |
| `courses` | array | Ocorrências identificadas de carreiras de fio no recorte, na ordem declarada. |
| `columnAxis` | string | Rótulo do eixo das colunas. |
| `columns` | array | Colunas de uma tabela ou grade. |
| `components` | array | Peças de um conjunto ou partes listadas dentro de uma camada. |
| `coefficients` | array | Coeficientes lineares ordenados que correspondem exatamente às variáveis X e Y nomeadas. |
| `conclusion` | object | Conclusão extraída de um subconjunto dos nós informados, com seu rótulo e seus nós na ordem do ciclo. |
| `constraints` | array | Inequações lineares identificadas pelo nome que definem uma região viável contínua. |
| `contours` | array | Contornos fechados identificados do alvo em um modelo espacial explicitamente declarado. |
| `cons` | array | Pontos contra. |
| `consLabel` | string | Cabeçalho dos pontos contra. |
| `consumers` | array | Nós que leem dados de um ponto central. |
| `contenderLabel` | string | Cabeçalho que identifica quem disputa um número fixo de vagas, como “Candidatos” ou “SKUs”. |
| `contenders` | array | Nomes exatos de quem disputa o número fixo de vagas definido por `capacity`. A lista começa por quem já recebeu uma vaga na solicitação. |
| `continuation` | array | Etapas posteriores à aprovação na verificação de uma nova tentativa. |
| `condition` | string | Fenótipo informado cujo estado observado é indicado na legenda para as diferentes pessoas. |
| `consultandId` | string | Referência exata à pessoa informada que busca aconselhamento. |
| `count` | integer | Número de observações ou membros em um intervalo, coorte, combinação de categorias ou trajetória completa. Também pode contar as unidades de uma composição de cem unidades, as fichas indicadas explicitamente em um lugar de uma rede de Petri, os pares de elétrons compartilhados em uma ligação de Lewis declarada ou os símbolos consecutivos consumidos ou emitidos por uma operação declarada. |
| `countLabel` | string | Cabeçalho das contagens informadas, como o número inicial de integrantes ao lado das linhas de coortes. |
| `counts` | array | Contagens de observações nos intervalos consecutivos de mesma largura de uma distribuição. |
| `cutoff` | integer | Último instante ainda aceito para uma expedição declarada, em tempo decorrido. |
| `days` | number | Dias decorridos no estado atual. |
| `deadline` | integer | Tempo decorrido máximo informado para concluir todas as tarefas obrigatórias segundo o modelo declarado. |
| `deals` | array | Vendas fechadas em ordem cronológica e atribuídas ao mesmo período de apuração de comissões. |
| `defectPercentages` | array | Percentuais de defeitos na população, na escala de 0 a 100, para uma regra fixa de amostragem. |
| `deliverySite` | object | Coordenadas e rótulo do destino final da remessa. |
| `demand` | integer | Unidades previstas de demanda avulsa em um período de capacidade. |
| `peakDemand` | number | Pico previsto que um recurso precisa suportar, na mesma unidade da sua `capacity`. |
| `demandLabel` | string | Cabeçalho que indica o que medem os picos de demanda informados, como “Pico de demanda previsto”. |
| `devices` | array | Equipamentos instalados com suas posições no rack e cargas elétricas. |
| `dimensionUnit` | string | Unidade linear comum para as dimensões externas das embalagens. |
| `directDistance` | number | Distância informada entre uma origem e o local de recebimento pela rota direta. |
| `dispatches` | array | Partidas identificadas pelo nome, com horários limite baseados no mesmo relógio. |
| `displayDistance` | integer | Posição horizontal informada da tela no eixo comum do corte. |
| `displayPlane` | object | Posições e limites verticais de uma tela no corte que mostra as linhas de visão. |
| `distance` | integer | Deslocamento em bytes para trás a partir da posição atual de saída, em um modelo declarado de decodificação por literais e cópias. |
| `densityModel` | string | Modelo matemático de suavização informado explicitamente. Distingue-se dos valores observados e de uma distribuição populacional inferida. |
| `correlations` | array | Correlações qualitativas informadas entre pares específicos de características técnicas. |
| `coverage` | string | Declaração explícita do grau de completude das observações e, quando pertinente, da condição inicial. |
| `crossings` | array | Operações locais de cruzamento de fios por cima ou por baixo, na ordem original. |
| `crossoverLabel` | string | Legenda do primeiro período em que os rendimentos calculados atingem o valor dos depósitos efetuados, como “Rendimentos alcançam os aportes”. |
| `criteria` | array | Critérios de avaliação dos candidatos ou das opções. |
| `critical` | number | Nível informado em que um reservatório passa a ficar instável com o acúmulo, na mesma escala do seu conteúdo. |
| `currentLabel` | string | Nome dos valores atuais ou avaliados, como a marca de nível atual em uma legenda de maturidade. |
| `currentLevel` | string | Nome exato do nível informado em que um item se encontra na avaliação atual. |
| `currentStage` | string | Título exato da etapa informada que a jornada alcançou. |
| `currentMarker` | object | Nível atual exato e legenda que o identifica. |
| `cta` | string | Texto da chamada para ação em uma faixa de preços. |
| `cycles` | array | Ciclos sucessivos de melhoria em ordem cronológica, cada um com seu período, o nível atingido e o padrão que o manteve. |
| `customerNeeds` | array | Necessidades do cliente com os pesos explícitos da importância relativa de cada uma. |
| `cut` | object | Polígono do corte que atravessa todas as camadas, nas coordenadas da folha após a última dobra. |
| `dataType` | string | Tipo de um campo de dados tal como foi escrito, por exemplo, `uuid`, `text` ou `timestamp`. |
| `date` | string | Data ou momento de um acontecimento tal como foi escrito. |
| `dateLabel` | string | Cabeçalho da coluna de datas. |
| `delta` | number | Variação de uma estatística. |
| `deltaUnit` | string | Unidade da variação de uma estatística. |
| `department` | string | Departamento ao qual pertence um integrante. |
| `deathYear` | integer | Ano de falecimento da pessoa no calendário gregoriano. |
| `delay` | string | Duração do atraso de um item, exibida como foi escrita, por exemplo, “2 semanas”. |
| `deceased` | boolean | Indicação explícita de que a pessoa faleceu ou não. |
| `departure` | number | Instante de saída de um registro com correspondência na coordenada temporal comum. |
| `departments` | array | Departamentos sob a mesma liderança. |
| `denominators` | array | Contagens totais que correspondem uma a uma aos numeradores indexados ou às categorias. |
| `denominator` | integer | Contagem total de unidades usada como base para uma proporção exata. O valor explícito `null` indica que o total é desconhecido. |
| `description` | string | Texto secundário abaixo de um título, nome ou rótulo. |
| `depth` | integer or number | Extensão horizontal no segundo eixo da área ocupada por um cômodo ou móvel. |
| `destination` | object | Posição de destino de uma entrada, indicada por `x` e `y` nos mesmos eixos da posição atual. |
| `detailLabel` | string | Cabeçalho do que cada ramificação adapta a partir do tema comum. |
| `detractorsLabel` | string | Nome traduzido dos detratores do Net Promoter Score, que dão notas de 0 a 6. |
| `dimensions` | array | Fatores categóricos identificados pelo nome e as respectivas alternativas informadas. |
| `direction` | string | Sentido de uma mudança. Uma estatística pode subir (`up`), cair (`down`) ou permanecer igual (`unchanged`). Uma corrente pode sair de um fluxo para cima (`up`) ou para baixo (`down`). |
| `downLabel` | string | Nome da classe informada de correntes que saem de um fluxo para baixo. |
| `distanceFromStart` | number | Distância de uma parada à primeira parada ao longo da linha, em `distanceUnit`. Vale 0 para a primeira parada. |
| `distanceUnit` | string | Unidade comum informada para as distâncias do trajeto. |
| `distribution` | number | Valor distribuído em dinheiro aos investidores do fundo durante o período. |
| `doLabel` | string | Cabeçalho das ações recomendadas. |
| `dontLabel` | string | Cabeçalho das ações a evitar. |
| `dropLabel` | string | Cabeçalho da proporção calculada e arredondada que se perde em cada etapa em relação à anterior, como “Perda em relação à etapa anterior, arredondada”. |
| `donts` | array | Ações a evitar. |
| `dos` | array | Ações recomendadas. |
| `doors` | array | Compartimentos numerados de uma contagem regressiva, na ordem em que aparecem. Cada um se abre ao concluir o trabalho correspondente. |
| `dropped` | array | Tamanhos informados dos itens descartados ou perdidos de um grupo, com uma marca por item. |
| `drawerDepth` | integer | Comprimento informado da gaveta no eixo de deslocamento. |
| `drawerHeight` | integer | Altura vertical informada da gaveta. |
| `drawers` | array | Gavetas de um armário de cima para baixo, uma por categoria, cada uma com uma contagem inteira informada. |
| `drawerTravel` | integer | Deslocamento solicitado da gaveta a partir da posição totalmente recolhida. |
| `drawerWidth` | integer | Largura informada da gaveta, perpendicular ao eixo de deslocamento. |
| `drivingForces` | array | Fatores qualitativos indicados explicitamente que favorecem uma mudança proposta. |
| `drivers` | array | Forças que fazem girar um volante de inércia. |
| `driverId` | string | Identificação exata do componente motriz de uma transmissão mecânica declarada. |
| `driverLength` | integer | Comprimento do contrapino superior na unidade espacial declarada. |
| `duration` | integer or number | Tempo decorrido de uma atividade em uma unidade comum. |
| `durations` | array | Tempos decorridos na mesma ordem das atividades a que se referem. |
| `demandRate` | integer or number | Taxa de consumo de um estoque no modelo, por unidade de tempo especificada. |
| `deposit` | number | Valor fixo adicionado no início de cada período a um saldo com juros compostos. |
| `depositLabel` | string | Cabeçalho dos valores depositados em um saldo com juros compostos, como “Seus aportes”. |
| `depletionLabel` | string | Cabeçalho do momento calculado em que a capacidade se esgota se forem mantidas as taxas atuais de consumo, como “Fim das horas disponíveis”. |
| `durationLabel` | string | Cabeçalho que indica o que representam as durações desenhadas, como “Média de dias na etapa”. |
| `durationUnit` | string | Unidade comum exata em que as durações são informadas. |
| `earliest` | integer | Menor tempo informado até a conclusão em uma estimativa de três pontos. |
| `earliestDate` | string | Primeira data de entrega possível em uma janela de previsão registrada explicitamente. |
| `elapsed` | integer | Tempo já decorrido desde o início de uma sequência de durações consecutivas, na unidade comum a elas. |
| `earnedValue` | number | Valor orçado acumulado do trabalho executado até a data do relatório. |
| `edgeLabel` | string | Texto da legenda que explica o significado de uma ligação entre nós, como “Integrado” ou “Contas compartilhadas”. |
| `edges` | array | Ligações entre nós. |
| `effect` | object | Problema ou resultado explicado por uma análise de causa e efeito. |
| `effectiveDate` | string | Data informada em que um evento ou uma alteração registrada passou a ter efeito. |
| `effectLabel` | string | Nome curto do resultado observado em um diagrama de causa e efeito com contagens. |
| `elements` | array | Elementos de um conjunto ou de uma interseção. |
| `end` | integer or number or string | Fim de um intervalo, indicado por uma data tal como foi escrita, um limite numérico ou o índice inteiro de uma posição. |
| `exposure` | number | Pressão ou demanda sobre a margem de uma reserva de segurança ou sobre os limites de um risco, na mesma unidade. |
| `exposureLabel` | string | Cabeçalho que indica o que medem as exposições, como “Impacto negativo no EBITDA”. |
| `risks` | array | Riscos informados, cada um com seus limites de apetite, tolerância e capacidade e sua exposição atual, todos na mesma unidade de medida. |
| `appetite` | number | Limite superior do risco que uma organização aceita assumir deliberadamente, na unidade da exposição. |
| `tolerance` | number | Limite superior da variação aceitável além do apetite pelo risco, na unidade da exposição. |
| `endLabel` | string | Nome do ponto em que as rotas terminam, em correspondência com `startLabel`. |
| `endMinute` | integer | Minuto do horário local, contado a partir da meia-noite, em que se encerra uma janela de trabalho recorrente. |
| `endPercent` | number | Valor final de um limite informado, em pontos percentuais, em que 1 representa 1%. |
| `energyReference` | string | Referência comum informada para as coordenadas de energia. |
| `entries` | array | Registros de uma lista, linha do tempo, classificação ou escala ordinal identificada pelo nome. |
| `entrances` | array | Portões de passagem em paralelo, cada um com a fila atual, a quantidade de pessoas admitidas em uma janela de contagem e a indicação de estar fechado ou não. |
| `entities` | array | Entidades de um modelo de dados, cada uma desenhada como uma caixa com a lista de seus campos. |
| `endpoints` | array | Pontos espaciais de início e fim de uma conexão ou rota. |
| `entity` | string | `id` da entidade à qual pertence um campo. |
| `equipment` | array | Áreas ocupadas pelos equipamentos identificados e áreas de manutenção necessárias no andar declarado. |
| `eventCount` | integer | Eventos observados em determinado tempo de acompanhamento entre os indivíduos ainda em risco. |
| `eventDate` | string | Data exata do calendário em que a alteração identificada passa a valer. |
| `eventLabel` | string | Rótulo curto de um evento ou de uma mudança informada, desenhado no limite correspondente. |
| `events` | array | Pontos ou intervalos com limites explícitos em uma linha do tempo. |
| `evidence` | string | Observação ou proposição de origem que sustenta um argumento, inclusive uma proposição observada cuja razão de verossimilhança condicional é modelada. |
| `evidenceRecords` | array | Registros de evidências com indicação exata de uma única origem imediata para cada registro. |
| `excessLabel` | string | Cabeçalho do valor calculado pelo qual os compromissos planejados excedem a capacidade. |
| `expectedReturn` | number | Retorno esperado do ativo, em percentual, no horizonte declarado. |
| `expensive` | number | Proporção dos entrevistados que consideram determinado preço alto, inclusive os que o consideram alto demais. |
| `experiments` | array | Testes propostos associados a soluções específicas também propostas. |
| `expiryYear` | integer | Ano civil em que vence um contrato de locação. |
| `externals` | array | Sistemas externos que o sistema em análise utiliza ou que fazem chamadas a ele. |
| `entrants` | array | Competidores identificados de uma chave completa de torneio declarada. |
| `electronPairs` | array | Pares de elétrons não ligantes identificados, associados a átomos específicos. |
| `exclusion` | object | Região reservada na qual o texto corrido não pode entrar, segundo o modelo de fluxo declarado. |
| `eyeDistance` | integer | Posição horizontal informada de um olho no eixo comum do corte. |
| `eyeHeight` | integer | Altura dos olhos em um corte que mostra as linhas de visão. |
| `facings` | integer | Número de embalagens adjacentes visíveis em uma sequência do mesmo produto. |
| `factor` | number | Fator de variação multiplicativa de uma grandeza medida a cada intervalo completo. |
| `factors` | array | Fatores internos e externos identificados aos quais as estratégias propostas fazem referência. |
| `faces` | array | Painéis identificados das faces de um poliedro nas posições exatas das células no plano. |
| `failedSupplierId` | string | Referência exata ao fornecedor removido do modelo de atribuição. |
| `failure` | string | O que deu errado na única etapa assinalada como falha em um processo. |
| `firstAcceptedCount` | integer | Integrantes da coorte original aprovados na primeira avaliação. |
| `firstCompletion` | integer | Tempo decorrido até a primeira conclusão de uma ação recorrente. |
| `firstDue` | integer | Primeiro prazo informado, medido a partir do início de uma janela de trabalho recorrente. |
| `firstOnly` | integer | População que pertence exclusivamente ao primeiro conjunto em um retrato da cobertura. |
| `floats` | array | Valores informados que sustentam uma entidade diante de seus `commitments`, todos na mesma base. |
| `floor` | string | Andar exato ao qual se aplica a locação declarada. |
| `floors` | array | Andares de um imóvel de baixo para cima, com as respectivas áreas locáveis. |
| `focusLabel` | string | Rótulo exato que identifica a única observação a destacar entre as fornecidas. |
| `foreignAmount` | integer | Valor nocional em moeda estrangeira a liquidar na comparação declarada. |
| `foreignUnit` | string | Nome exato de uma unidade de moeda estrangeira no modelo de liquidação especificado. |
| `forwardRate` | number | Valor em moeda nacional por unidade de moeda estrangeira para uma liquidação com taxa fixa declarada. |
| `fragments` | array | Intervalos identificados de fitas-filhas nas posições declaradas do esquema da forquilha de replicação. |
| `fragile` | string | Nome exato da única parte informada cuja falha o diagrama acompanha. |
| `fragileLabel` | string | Texto da legenda para a parte frágil informada, como “Ponto único de falha”. |
| `formalCharge` | integer | Carga do átomo segundo a convenção declarada de distribuição de elétrons na estrutura de Lewis. |
| `frame` | string | Convenção de referência da observação que identifica o evento em que se observam as posições. |
| `frames` | array | Quadros retirados de uma caixa de colmeia na ordem da solicitação, um por equipe ou recurso, cada um com a carga informada como percentual da própria capacidade. |
| `frictions` | array | Pontos de atrito em uma jornada, na ordem das etapas e com no máximo um por etapa. Cada ponto indica a etapa, a causa e o percentual de abandono entre os que chegam à etapa. |
| `finger` | integer | Número informado do dedo da mão que toca o instrumento no ponto de contato. |
| `folds` | array | Dobras da folha na ordem informada, segundo a convenção de dobradura declarada. |
| `forecastDates` | array | Datas previstas registradas para um marco, em correspondência exata de uma a uma com as datas dos relatórios, na mesma ordem. |
| `gates` | array | Pontos de decisão entre etapas consecutivas, cada um com o nome da decisão e o critério para avançar. |
| `gears` | array | Engrenagens identificadas com seus números reais de dentes. |
| `grade` | string | Nível salarial exato de uma observação de remuneração de quem ocupa um cargo. |
| `grades` | array | Níveis de remuneração em ordem, com as respectivas faixas salariais. |
| `grants` | array | Concessões de participação societária, cada uma com seu número de ações e cronograma de aquisição de direitos. |
| `groupRate` | number | Margem de contribuição líquida por quarto reservado ao grupo proposto. |
| `handleSeconds` | number | Tempo médio em segundos que um contato recebido ocupa um atendente. |
| `hedgedAmount` | integer | Unidades inteiras de um valor nocional em moeda estrangeira protegidas por um contrato de taxa fixa. |
| `highPrice` | number | Maior cotação informada do pregão, na unidade de preço comum. |
| `holders` | array | Titulares atuais de unidades inteiras de uma única classe de participação societária. |
| `holdingPercent` | number | Custo anual de manutenção do estoque como percentual do valor unitário. |
| `holes` | array | Itens representados como buracos de golfe, com a contagem planejada como par e a contagem real como número de tacadas. |
| `holeRadius` | number | Raio informado de cada furo circular de um padrão de fixação. |
| `horizonLength` | integer | Duração informada da janela do modelo a partir do instante zero. |
| `horizontalRun` | integer | Distância horizontal informada ao longo de um trecho da rampa. |
| `hubDistance` | number | Distância da origem da remessa ao centro de transferência. |
| `hypothesis` | string | Proposição comparada com seu complemento exato em um modelo de probabilidade binário. |
| `hypotheses` | array | Proposições de mesmo nível a investigar, sem pressupor que sejam causas comprovadas. |
| `fail` | string | Rótulo do caminho seguido quando uma verificação falha. |
| `feature` | string | Recurso descrito em uma linha da tabela. |
| `features` | array | Recursos de um produto, plano ou layout de cartões. |
| `feeling` | string | Como a pessoa se sente em uma etapa da jornada. |
| `feelingLabel` | string | Palavras que descrevem esse sentimento. |
| `fields` | array | Campos de um modelo de dados que identificam sua entidade ou campos ordenados de um quadro de protocolo com comprimentos informados. |
| `flagged` | boolean | Indica se o item contém a marca de sinalização do modelo explicada por `flagLabel`. |
| `flagLabel` | string | Texto da legenda que explica o significado da marca nos itens sinalizados. |
| `footer` | array | Última linha de uma tabela com um valor informado por coluna, como os totais. |
| `fixedCost` | integer | Custo fixo não negativo informado em subunidades monetárias inteiras para o modelo de custos declarado. |
| `focus` | string | Rótulo exato da única parte destacada pelo gráfico, como a proporção exibida no centro de cada rosca ou o item cuja linha se destaca em uma matriz de relações. |
| `footnote` | string | Fonte ou observação abaixo de um item. |
| `foundCount` | integer | Número inteiro de itens relevantes encontrados no conjunto pesquisado. |
| `foundLabel` | string | Identificação dos itens relevantes encontrados no conjunto pesquisado, como “Sinalizados pelas regras”. |
| `foundation` | object | Base sob os pilares. |
| `from` | string | Identificador exato do registro de origem de uma relação ou operação declarada. |
| `fullSupportEnd` | string | Data de término do suporte completo, excluída desse período, a partir da qual começa o suporte de manutenção. |
| `extendedSupportEnd` | string | Data de término do suporte estendido pago e opcional, excluída desse período. Esse suporte vem depois de `supportEnd` da versão. |
| `fromCardinality` | string | Quantidade de instâncias da entidade `from` que participam de uma relação. |
| `frontLabel` | string | Nome da fileira da frente em um layout de duas fileiras, reservada aos itens prioritários no momento, como “Bocas da frente” em um fogão. |
| `frontstage` | string | Atividade do serviço que o cliente vê em uma etapa da jornada. |
| `growthLabel` | string | Cabeçalho do valor que os juros compostos acrescentaram ao saldo além dos depósitos, como “Rendimento do investimento”. |
| `group` | string | Grupo ao qual pertence um item. |
| `goods` | array | Recursos identificados com suas quantidades totais disponíveis e respectivas unidades. |
| `goal` | string | Meta geral para a qual contribui um conjunto de objetivos. |
| `goals` | array | Metas para as quais se reservam valores, cada uma com o valor alcançado e o valor desejado na mesma unidade. |
| `gender` | string | Categoria de gênero informada explicitamente. |
| `gapLabel` | string | Nome da distância entre o estado atual e o desejado, exibido ao lado do colchete que a delimita. |
| `gaps` | array | Brechas na cobertura de uma rede de proteção, cada uma com a exposição que deixa em aberto e o número de unidades que passaram por ela. |
| `groups` | array | Grupos que contêm itens. |
| `handoffs` | array | Transferências entre etapas consecutivas, em ordem e em número igual ao de etapas menos uma. Cada transferência tem um nome e uma contagem informada de perdas nesse ponto. |
| `headline` | object | Estatística principal. |
| `hardLabel` | string | Cabeçalho dos fatores tangíveis de um modelo de análise que divide os fatores em tangíveis e intangíveis. |
| `heat` | string | Intensidade de uma célula da grade. |
| `height` | integer or number | Extensão vertical de uma forma espacial na unidade de coordenadas declarada. |
| `heightLabel` | string | Cabeçalho da segunda grandeza que a altura do sólido de uma parte representa além de `value`, como “Crescimento” ou “Pontuação de risco”. |
| `heightUnit` | string | Unidade comum dos valores de `heightValue`. |
| `heightValue` | number | Segunda grandeza de uma parte, representada em escala pela altura do sólido a partir de zero, além de `value`, representado pelo ângulo ou pela área. |
| `hydrogens` | integer | Número explícito de hidrogênios ligados, exibido segundo a notação química abreviada declarada. |
| `forecastLabel` | string | Cabeçalho do trecho de previsão de um gráfico que dá continuidade a um histórico de valores reais. |
| `forecast` | object | Par que identifica a previsão, com o primeiro período exato em `start` e o rótulo exibido em `label`. |
| `foreground` | object | Área ocupada pela arte identificada na camada superior segundo a convenção de desenho declarada. |
| `foregroundTint` | integer or number | Componente de primeiro plano informado para um dos corantes de impressão declarados. |
| `hero` | object | Cartão principal em destaque. |
| `high` | string | Rótulo do extremo superior de um eixo. |
| `highInput` | string | Valor alto informado de uma variável de entrada testada na análise de sensibilidade, como +10%. |
| `highValue` | number | Resultado informado para o valor alto de uma variável de entrada. |
| `highlight` | object | Item em destaque e selo que o identifica. |
| `hops` | array | Pontos pelos quais uma solicitação passa, em ordem. |
| `horizon` | string | Horizonte do roteiro ao qual um item pertence. |
| `horizons` | array | Horizontes fixos de um modelo de horizontes de crescimento, em ordem. |
| `hourglasses` | array | Cotas finitas desenhadas lado a lado como ampulhetas, cada uma com seu total e a quantidade usada. |
| `hub` | object | Centro ao qual se conectam todos os demais elementos. |
| `hurdles` | array | Obstáculos encontrados em ordem no caminho até uma meta, cada um representado por uma barreira de altura igual à sua pontuação. |
| `housings` | array | Itens acompanhados, cada um representado por uma torre de sinalização com luzes acesas de baixo para cima até a pontuação do item. |
| `icon` | string | ID do ícone. |
| `id` | string | Identificador ao qual as arestas e os elementos pais fazem referência. |
| `importance` | integer | Peso adimensional informado para a importância relativa de uma necessidade do cliente. |
| `inset` | number | Distância uniforme informada da linha de corte para dentro, até a área de segurança. |
| `instrument` | string | Instrumento musical de altura indefinida identificado pelo nome. |
| `inbound` | boolean | Indica se a ligação de um nó de contexto aponta para o sistema. |
| `hiddenLabel` | string | Identificação dos itens relevantes que a busca no conjunto não encontrou, como “Ainda não detectados”. |
| `inCount` | integer | Número inteiro de entradas em uma população durante um período, como contratações ou clientes conquistados. |
| `inLabel` | string | Nome do que entra em uma população a cada período, como “Contratações”, em correspondência com `outLabel`. |
| `inService` | string | Rótulo do item que o recurso de capacidade limitada está atendendo agora, separado dos itens na fila de espera. |
| `initiatives` | array | Itens de trabalho posicionados em um roteiro. |
| `input` | object | Sequência de amostras identificada pelo nome e fornecida como origem de uma transformação discreta. |
| `inputs` | array | Recursos, dados ou solicitações consumidos por uma transformação ou entradas booleanas ordenadas de uma porta lógica, identificadas pelo nome. |
| `intensity` | integer or number | Intensidade física incidente informada para a unidade e o modelo de propagação declarados. |
| `intervalDays` | integer | Número inteiro de dias entre cópias consecutivas mantidas em uma faixa de retenção. |
| `intervalLength` | integer | Duração comum de cada intervalo de operação observado. |
| `introduced` | array | Trabalho adicionado na revisão de um plano ou escopo. |
| `introducedLabel` | string | Cabeçalho do trabalho adicionado a um plano ou escopo revisado. |
| `inputsLabel` | string | Cabeçalho das entradas de uma transformação. |
| `inflows` | array | Quantidades que entram nos estados de um ciclo vindas de fora dele, cada uma com o estado de destino, a origem e o valor. |
| `inflow` | number | Quantidade que chega em um período, comparada com a `capacity` desse período. |
| `inflowLabel` | string | Cabeçalho que identifica o que chega a cada período para comparação com a capacidade. |
| `inlet` | object | Quantidade que entra em um fluxo linear antes que qualquer ciclo devolva parte dela, com seu rótulo e sua descrição. |
| `issuedCount` | integer | Total de unidades retiradas dos lotes de recebimento disponíveis segundo a ordem de saída especificada. |
| `issuedShares` | integer | Unidades inteiras de participação societária adicionadas na emissão declarada. |
| `issues` | array | Problemas ocultos, cada um com o tamanho em uma unidade comum e o número de meses inteiros em que permaneceu oculto. |
| `jobs` | array | Chegadas em ordem com os tempos de atendimento por um único processador. |
| `inviteCount` | integer | Número inteiro de convites enviados a uma geração de um ciclo de convites ou indicações. O campo `value` indica quantos foram aceitos. |
| `inventoryDays` | number | Número médio de dias em que os itens permanecem em estoque. |
| `investment` | number | Desembolso inicial de capital informado como valor positivo e debitado no início do projeto. |
| `itemLabel` | string | Cabeçalho da coluna de itens. |
| `items` | array | Registros distribuídos entre os horizontes de um roteiro. |
| `journalEntries` | array | Lançamentos identificados do livro diário. Em cada lançamento, a soma de todos os débitos é igual à de todos os créditos, segundo o modelo declarado. |
| `entryId` | string | Referência exata ao lançamento informado do livro diário ao qual pertence uma partida. |
| `itinerary` | array | Trechos de viagem na ordem informada, em rotas com nomes exatos entre estações identificadas por referência. |
| `kernel` | object | Sequência de amostras da resposta, identificada pelo nome, à qual se aplica a convolução com uma sequência de entrada informada. |
| `kerf` | number | Largura total de material removido, centrada no trajeto de corte, na unidade espacial declarada. |
| `kind` | string | Variante de um conjunto fixo. |
| `kindCounts` | array | Números inteiros de respostas da pesquisa que classificam um item em cada tipo fixo do modelo de análise, na ordem dos tipos. |
| `kinks` | array | Bloqueios ao longo de um fluxo, na ordem em que o fluxo os encontra. Cada um retém um percentual do fluxo que chega até ele. |
| `kinds` | array | Nomes e descrições traduzidos dos tipos fixos de um modelo de análise, na ordem dos tipos. |
| `keys` | array | Perfis completos de apoio das chaves na ordem original das câmaras. |
| `keyLifts` | array | Alturas de apoio da chave nas câmaras dos pinos, na ordem original. |
| `keyResults` | array | Resultados-chave medidos dos objetivos de um OKR. Cada um identifica seu objetivo em `group` e inclui o valor inicial, o atual e a meta. |
| `label` | string | Texto curto de um elemento gráfico que não seja um cartão. |
| `latestDate` | string | Última data possível de entrega em uma janela de previsão registrada explicitamente. |
| `ledgerEntries` | array | Lançamentos de recebimentos no livro razão, com os grupos de conciliação explicitamente conhecidos, quando houver. |
| `leftLabel` | string | Nome do primeiro lado ou do lado esquerdo de uma comparação em pares. |
| `leftSampleCount` | integer | Número de amostras medidas no lado esquerdo de um segmento pareado. |
| `leftSuccessCount` | integer | Número de sucessos medidos no lado esquerdo de um segmento pareado. |
| `limit` | number | Limite máximo de cobertura por evento após a retenção. |
| `latest` | integer | Maior tempo informado até a conclusão em uma estimativa de três pontos. |
| `layout` | string | Configuração exata de móveis ou de estoque à qual pertence uma posição. |
| `lane` | string | Raia em que um item se encontra. |
| `laneLabel` | string | Cabeçalho da coluna de raias. |
| `lanes` | array | Linhas de um layout em raias. |
| `landingDepth` | integer or number | Extensão do patamar superior de uma escada na direção horizontal do lance. |
| `later` | string | Nota abaixo do horizonte mais distante. |
| `layer` | string | Camada em que um item se encontra. |
| `layers` | array | Níveis empilhados de um sistema. |
| `leader` | object | Pessoa que ocupa o topo de uma organização. |
| `leadTime` | integer or number | Tempo decorrido entre um pedido e seu recebimento em um modelo de estoque declarado. |
| `leanPercentage` | number | Deslocamento lateral com sinal do centro de um item empilhado em relação ao centro do item logo abaixo. A unidade é o percentual da metade da largura do item de baixo. Valores negativos indicam deslocamento para a esquerda. |
| `leases` | array | Conjunto completo de unidades ocupadas no registro de aluguéis de um imóvel. |
| `left` | object or integer or number | Lado esquerdo ou recuo informado em relação à borda esquerda, na unidade de coordenadas declarada. |
| `leftSupport` | integer | Posição horizontal do apoio esquerdo em relação à origem da plataforma. |
| `legs` | array | Deslocamentos de transporte contíguos entre pontos de transferência sucessivos. |
| `length` | integer or number | Comprimento físico informado de um vão modelado. |
| `lift` | integer | Deslocamento vertical para cima de uma carga modelada, na unidade de comprimento declarada. |
| `level` | string | Nome exato da classificação ordinal informada de uma célula da grade. |
| `levelLabel` | string | Cabeçalho acima da legenda que identifica o que os níveis de uma escala ordinal avaliam, como “Maturidade”. |
| `levelNames` | array | Nomes dos níveis de uma escala ordinal. |
| `letters` | array | Termos de uma sigla na ordem em que se escreve a sigla, cada um representado por sua inicial. |
| `levels` | array | Níveis ordenados de uma pirâmide ou escala de maturidade, ou limiares escalares de curvas de nível informados explicitamente. |
| `likelihoodRatio` | number | Razão entre a probabilidade da evidência dada uma proposição e a probabilidade da mesma evidência dado o complemento dessa proposição. |
| `ligands` | array | Substituintes distintos informados em um centro estereogênico tetraédrico declarado. |
| `latitude` | number or integer | Latitude geográfica informada na unidade angular e no modelo de projeção declarados. |
| `lineItems` | array | Quantidades e preços unitários cotados e cobrados, pareados por linha identificada da fatura. |
| `loadAmount` | number | Intensidade de uma força ou de um peso informado, na unidade de carga declarada. |
| `loadPercent` | number | Carga como percentual da capacidade do próprio item. O valor 100 indica o uso exato da capacidade e valores acima de 100 indicam sobrecarga. |
| `loadLabel` | string | Cabeçalho no eixo que identifica o que medem os valores informados de `loadPercent`, como “Utilização da equipe”. |
| `losses` | array | Valores identificados pelo nome e desenhados na ordem informada. Cada um reduz o nível da etapa a que se refere. |
| `lossPercent` | integer | Percentual inteiro do fluxo que chega a um bloqueio e é retido por ele, em que 20 representa 20%. |
| `loadIntervals` | array | Intervalos de tempo com potência consumida constante, associados a identificadores exatos de programação. |
| `loadPosition` | integer | Posição horizontal de uma força aplicada em relação à origem da plataforma. |
| `locations` | array | Locais de atendimento com coordenadas e demanda local observada. |
| `lots` | array | Recebimentos de unidades intercambiáveis, com datas e rótulos, na ordem em que as unidades podem sair. |
| `longitude` | number or integer | Longitude geográfica informada na unidade angular e no modelo de projeção declarados. |
| `locations` | array | Locais de trabalho consecutivos identificados pelo nome, ordenados por sua posição ao longo da progressão declarada. |
| `loop` | string | Ciclo ao qual uma etapa pertence. |
| `loopCount` | integer | Número de vezes que uma rota volta a percorrer o mesmo trecho, como em rodadas de retrabalho, reenvios ou contatos repetidos. |
| `loops` | array | Circuitos de um ciclo duplo, inclusive sequências exatas e fechadas de arestas direcionadas de um modelo causal com sinais. |
| `loadUnit` | string | Unidade da carga física informada, distribuída ou concentrada conforme declarado, distinta da unidade de comprimento do vão. |
| `localTime` | integer | Coordenada do relógio local consultada em relação a fases e deslocamentos temporais exatos declarados, todos em uma unidade de tempo comum. |
| `load` | integer | Força resistente informada em um modelo de elevação declarado. |
| `loads` | array | Cargas elétricas complexas informadas, preservando os valores exatos de resistência e reatância. |
| `low` | string | Rótulo do extremo inferior de um eixo. |
| `lowInput` | string | Valor baixo informado de uma variável de entrada testada na análise de sensibilidade, como -10%. |
| `lowPrice` | number | Menor cotação informada do pregão, na unidade de preço comum. |
| `lowValue` | number | Resultado informado para o valor baixo de uma variável de entrada. |
| `machineSeconds` | number | Tempo em segundos em que o equipamento opera sem supervisão após o carregamento manual. |
| `manualSeconds` | number | Tempo em segundos que um operador passa em uma estação. |
| `marks` | array | Marcas codificadas de uma grade, cada uma posicionada por `row` e `column`. |
| `markValue` | integer | Número inteiro de integrantes que cada marca idêntica de um gráfico de unidades representa. |
| `marginLabel` | string | Nome traduzido da margem de uma cadeia de valor, fornecido junto com os demais nomes de grupos traduzidos. |
| `marginPercent` | number | Margem como percentual do mesmo total usado para as participações das atividades, em que 1 representa 1%. |
| `margin` | number | Folga informada de uma reserva de segurança, na mesma unidade de sua exposição. |
| `massUnit` | string | Unidade comum informada para as massas real, cubada e faturada. |
| `majorityLabel` | string | Nome do indicador calculado que conta quantos dos maiores detentores, no mínimo, têm juntos mais da metade do total, como “Fator ônibus”. |
| `maturities` | array | Prazos de uma curva de taxas do mais curto ao mais longo, cada um com um rótulo e o prazo em anos em `x`. |
| `maturity` | number | Valor do principal a vencer no período informado em uma carteira fixa de obrigações. |
| `maximum` | integer or number | Limite superior informado da quantidade representada. |
| `maxLeadTime` | integer | Prazo máximo de entrega aceito na comparação de cotações, em dias inteiros, incluindo o próprio limite. |
| `measureLabel` | string | Nome exato a exibir para a medida informada que as contagens registradas representam. |
| `members` | array | Pessoas de departamentos, identificadores exatos de integrantes de um conjunto ou responsáveis pela aprovação identificados pelo nome, com seus pesos de voto. |
| `merges` | array | Fusões de um agrupamento hierárquico na ordem em que ocorrem, cada uma com os nomes dos dois membros e a distância em que se unem. |
| `maxOccurs` | integer | Número total máximo de ocorrências permitidas de uma cláusula da gramática fornecida, inclusive. |
| `midpoint` | number | Valor de referência da política de remuneração dentro de uma faixa salarial informada. |
| `middleLabel` | string | Legenda da região central deixada vazia de propósito entre dois extremos com pesos, como “Nada no meio”. |
| `minimum` | integer or number | Limite inferior informado de uma quantidade, de um lote com mudança de preço ou de uma faixa definida por uma política. |
| `minimumLabel` | string | Nome do mínimo informado e representado por uma linha de piso, como “Mínimo contratual”. |
| `minimumReturn` | number | Menor retorno marginal informado que justifica continuar, expresso como resultado obtido por unidade de gasto adicional na mesma unidade. O valor 1 indica o ponto de equilíbrio. |
| `minute` | integer | Minuto inteiro do horário local desde a meia-noite em um registro de demanda observada. |
| `mostLikely` | integer | Tempo mais provável até a conclusão em uma estimativa de três pontos, correspondente à moda informada. |
| `minOccurs` | integer | Número total mínimo de ocorrências permitidas de uma cláusula da gramática fornecida, inclusive. |
| `messageId` | string | Referência exata a uma mensagem informada. |
| `messages` | array | Mensagens trocadas entre os participantes, na ordem de envio. |
| `measurement` | object | Rótulo e unidade comum opcional de uma série de valores quantitativos. |
| `metric` | string | O que mede uma quantidade cobrada conforme o uso. |
| `metrics` | array | Estatísticas de um layout de indicadores ou linhas medidas em uma comparação de desempenho. |
| `metronomes` | array | Itens desenhados como metrônomos de pirâmide na mesma escala de andamento, cada um com a taxa informada em uma unidade comum e uma taxa desejada opcional. |
| `milestones` | array | Pontos datados de uma linha do tempo ou de um roteiro, ou marcos ordenados da trajetória de uma equipe. |
| `model` | string | Premissa do modelo matemático ou estatístico usada em um cálculo. O autor a declara e não há verificação independente. |
| `month` | integer | Índice da observação mensal em função do tempo decorrido desde o início declarado. |
| `months` | array | Meses do calendário gregoriano identificados pelo nome que coincidem, no todo ou em parte, com o intervalo de datas exibido. |
| `meter` | string | Fórmula de compasso musical declarada. |
| `module` | integer | Módulo dos dentes de uma engrenagem, igual ao diâmetro primitivo dividido pelo número de dentes, na unidade de comprimento declarada. |
| `movableTask` | object | Única tarefa cuja posição varia entre os cronogramas propostos. |
| `movingPulleys` | integer | Número de roldanas presas à carga na configuração declarada de passagem do cabo. |
| `name` | string | Nome próprio de uma entidade independente. |
| `need` | string | Referência exata a uma necessidade informada do usuário ou cliente em uma cadeia de valor, matriz de relações ou mapa de Wardley. |
| `negativeCount` | integer | Número inteiro de resultados negativos conhecidos em uma observação ou pontuação informada. |
| `negativeLabel` | string | Nome informado da classe negativa observada em uma classificação binária. |
| `neither` | integer | População fora dos dois conjuntos declarados em um retrato da cobertura. |
| `netAssetValue` | number | Valor residual mantido no fundo no encerramento, na base usada para os relatórios aos investidores. |
| `netIncome` | number | Lucro líquido do período declarado no relatório, na mesma base contábil da receita. |
| `newest` | object | Única unidade contada mais recentemente, desenhada à parte da composição e contabilizada no segmento indicado por `group`. |
| `newHolder` | string | Nome do titular que recebe todas as novas unidades na emissão declarada. |
| `normalStressX` | number | Tensão normal com sinal em uma face ortogonal ao eixo x, segundo a convenção tensorial declarada. |
| `normalStressY` | number | Tensão normal com sinal em uma face ortogonal ao eixo y, segundo a convenção tensorial declarada. |
| `next` | string | Nota abaixo do horizonte seguinte. |
| `nodes` | array | Nós de um grafo, de uma árvore ou de um gráfico. |
| `nominal` | number | Dimensão nominal informada de uma peça ou de um encaixe físico. |
| `motif` | object | Geometria original da imagem cuja posição e extensão seguem a transformação declarada. |
| `matches` | array | Resultados completos das partidas segundo o formato de chave declarado, na ordem original das posições. |
| `matchScores` | object | Par de pontuações informadas para o resultado de uma partida. |
| `loserScore` | string | Resultado informado do competidor que perdeu uma partida, exibido como foi escrito. |
| `moves` | array | Destinos possíveis identificados em um modelo declarado de movimentação em tabuleiro finito. |
| `observations` | array | Série de valores medidos ou contagens nas coordenadas, horários ou datas de observação declarados. |
| `obstacleId` | string | Referência exata a um obstáculo posicionado na planta fornecida. |
| `obstacles` | array | Regiões espaciais identificadas segundo a convenção de colisão declarada. |
| `note` | object | Nota à margem de uma etapa. |
| `notes` | object | Notas explicativas agrupadas por seção ou direção do diagrama. |
| `now` | string | Nota abaixo do horizonte atual. |
| `observationTime` | number | Instante informado em que se exibe o estado de um modelo completo de eventos. |
| `observation` | string | Condição ou sintoma observado, indicado separadamente das hipóteses a seu respeito. |
| `numerator` | integer | Número de unidades selecionadas em uma proporção exata. O valor explícito `null` indica que a contagem selecionada é desconhecida. |
| `objective` | object | Grandeza linear informada e identificada pelo nome cujo valor deve ser maximizado na região viável contínua. |
| `objectives` | array | Objetivos de uma árvore de OKRs, cada um com um título. |
| `offers` | array | Propostas comparáveis de preço e prazo de entrega para o mesmo escopo. |
| `offsetMinutes` | integer | Minutos inteiros somados ao horário UTC para aplicar a diferença de fuso horário informada para o local. |
| `offset` | integer | Desvio com sinal do relógio local em relação à hora exata dentro de uma fase declarada de desvio constante. |
| `onwardDistance` | number | Distância informada do trecho comum da rota entre o centro de transferência e o destino da remessa. |
| `openPrice` | number | Preço de abertura informado de um dos pregões observados. |
| `operators` | array | Operadores entre os termos, em número igual ao de termos menos um. Os valores aceitos são `plus`, `minus`, `times` e `divide`. |
| `operations` | array | Operações simbólicas na ordem original, com regras exatas para consumir símbolos da origem ou emitir símbolos na saída. |
| `opportunities` | object or array | Quadrante de oportunidades ou oportunidades identificadas para melhorar um resultado específico. |
| `opportunity` | string | O que poderia melhorar uma etapa da jornada. |
| `optionName` | string | Referência exata a uma opção de decisão informada. |
| `options` | array | Opções em comparação. |
| `orbitals` | array | Níveis de energia, identificações e ocupações dos orbitais informados. |
| `obstacle` | object | Barreira espacial informada cujo interior uma rota não pode invadir. |
| `orderCost` | number | Custo fixo de fazer um pedido de reposição. |
| `orders` | array | Registros de pedidos identificados pelo nome, com os instantes exatos em que ficam prontos segundo o mesmo relógio. |
| `orientation` | string | Orientação da área fixa ocupada por um móvel na planta baixa. Os valores aceitos são `horizontal` e `vertical`. |
| `origins` | array | Locais de origem informados, cada um com o número de remessas e as distâncias para comparação. |
| `outages` | array | Horários informados de início e fim da indisponibilidade dos serviços identificados. |
| `outcome` | object | Ponto em que termina um fluxo. |
| `outcomeLabel` | string | Rótulo informado de um resultado medido ou de um sucesso definido para contagem. |
| `outcomes` | array | Todos os resultados possíveis do acaso, com probabilidades e ganhos para as opções declaradas. |
| `outputs` | array | Resultados, produtos ou entregas gerados por uma transformação. |
| `outflows` | array | Quantidades que saem dos estados de um ciclo para fora dele, cada uma com o estado de origem, o destino e o valor. |
| `outCount` | integer | Número inteiro de saídas de uma população durante um período, como desligamentos ou clientes perdidos. |
| `outLabel` | string | Nome do que sai de uma população a cada período, como “Desligamentos”, em correspondência com `inLabel`. |
| `outlet` | object | Quantidade que sai de um fluxo linear após seus ciclos, com seu rótulo e sua descrição. |
| `outputsLabel` | string | Cabeçalho das saídas de uma transformação. |
| `openingBacklog` | integer or number | Trabalho à espera de atendimento no início de um modelo de filas. |
| `openingLabel` | string | Nome da coluna que exibe o total informado antes do primeiro período, como “Plano” ou “Início”. |
| `opening` | object | Limites dimensionais informados para uma abertura física em uma verificação de folga linear. |
| `openingStock` | integer or number | Quantidade em estoque no início de um ciclo de estoque declarado. |
| `otherCount` | integer | Número inteiro de todas as pessoas fora do grupo acompanhado em determinado nível. |
| `otherLabel` | string | Nome do conjunto de pessoas fora do grupo acompanhado, em correspondência com `trackedLabel`. |
| `owners` | array | Pessoas ou equipes na ordem de leitura, cada uma com sua própria contagem de itens em espera. |
| `outside` | boolean | Indica se um grupo fica fora do limite. |
| `overhangDepth` | number | Projeção horizontal de um elemento de proteção solar para além do plano da parede. |
| `overhangHeight` | number | Altura da borda externa de um elemento de proteção solar em relação à base da abertura sombreada. |
| `overlap` | object | Parte comum a dois conjuntos. |
| `overlaps` | object | Rótulos das interseções de cada par. |
| `overlapLabel` | string | Cabeçalho da interseção comum calculada dos intervalos ou das regiões fornecidas. |
| `overallLabel` | string | Cabeçalho da proporção calculada e arredondada do total inicial que se mantém no último nível de uma cascata, como “OEE”. |
| `overdueLabel` | string | Texto da legenda para as células que, pelo cálculo, já ultrapassaram o tempo limite da respectiva linha, como “Fora do SLA”. |
| `overrides` | array | Substituições exatas de configurações definidas explicitamente em um escopo. |
| `owner` | string | Pessoa ou equipe responsável por um item. |
| `ownerLabel` | string | Cabeçalho da coluna de responsáveis. |
| `ownershipPercent` | number | Percentual de participação no capital após a conversão integral dos títulos conversíveis. |
| `packColumns` | integer | Número de colunas de posições para unidades em cada caixa comprada. |
| `packRows` | integer | Número de linhas de posições para unidades em cada caixa comprada. |
| `painPoint` | string | Dificuldade que a pessoa enfrenta em uma etapa da jornada. |
| `pages` | array | Conteúdo completo das páginas na ordem de leitura, mantendo a numeração ordinal original e imutável. |
| `parcels` | array | Encomendas identificadas pelo nome, com as dimensões externas e a massa real. |
| `parent` | string | `id` do elemento pai de um nó ou grupo. |
| `partialLabel` | string | Texto da legenda que explica uma marca parcial, seja uma célula de cobertura parcial em uma tabela de recursos ou um elemento parcialmente alinhado. |
| `parents` | array | Referências exatas a quem foi identificado como pai ou mãe de cada filho. |
| `particles` | array | Estados externos das partículas na ordem original. |
| `pairs` | array | Observações pareadas com dois valores medidos ou duas posições em dois eixos, na mesma base. |
| `participants` | array | Participantes que trocam mensagens em um diagrama de sequência, cada um com uma linha de vida. |
| `partitionX` | number | Posição horizontal de uma divisória removível de um cômodo, medida a partir da origem da área ocupada. |
| `parts` | array | Partes de um conjunto montado ou de um todo medido, com os campos adequados a cada tipo de relação. |
| `partId` | string | Referência exata a uma peça informada de estoque ou de um conjunto. |
| `partLabel` | string | Nome da única parte destacada em cada total informado, como a participação de uma empresa no mercado em cada período. |
| `pass` | string | Rótulo do caminho seguido quando uma verificação é bem-sucedida. |
| `passivesLabel` | string | Nome traduzido dos neutros do Net Promoter Score, que dão nota 7 ou 8. |
| `pattern` | string | Implicante booleano informado, com os bits fixos e as posições sem restrição preservados na ordem declarada das variáveis. |
| `payableDays` | number | Média de dias entre a compra e o pagamento ao fornecedor. |
| `payer` | string | Parte responsável pelos custos de transporte em um trecho informado da remessa. |
| `pieces` | array | Peças de xadrez identificadas que compõem uma posição completa em um tabuleiro finito. |
| `pitchRadius` | number | Distância do centro do padrão de fixação ao centro de cada furo. |
| `placements` | array | Peças nas posições exatas de cada layout de estoque ou configuração de encaixe nominal. |
| `plannedCount` | integer | Quantidade inteira esperada de acordo com o plano informado. |
| `plannedLabel` | string | Nome da quantidade planejada ou atual informada, exibido ao lado do marcador, como “Plano de maio”. |
| `plannedValue` | number | Valor orçado acumulado do trabalho previsto até a data do relatório. |
| `platformDepth` | integer | Profundidade informada de uma plataforma retangular no segundo eixo. |
| `players` | array | Participantes identificados com as referências declaradas às posições que podem ocupar. |
| `people` | array | Pessoas informadas e representadas pelo modelo. |
| `period` | string | Período de cobrança de um preço ou referência exata a um período de observação declarado. |
| `periods` | array | Colunas de tempo. |
| `periodCount` | integer | Número inteiro de períodos iguais abrangidos por uma série calculada. |
| `periodLabel` | string | Cabeçalho que indica o que os períodos ordenados contam, como “Anos de serviço”. |
| `phases` | array | Intervalos em uma linha do tempo. |
| `pillars` | array | Pilares de um modelo de análise. |
| `plan` | integer | Número do plano em destaque. |
| `plates` | array | Itens simultâneos mantidos em movimento, cada um desenhado como um prato giratório cuja inclinação indica o valor informado. |
| `platformLength` | integer | Comprimento absoluto da plataforma a partir da origem declarada à esquerda. |
| `plans` | array | Planos de preços. |
| `plugged` | boolean | Indica se uma perda informada foi interrompida, representada por um remendo sem fluxo de saída. |
| `points` | array | Frases curtas de apoio listadas abaixo de um item. |
| `pointsLabel` | string | Cabeçalho dos `points` listados abaixo de cada lado, como “Itens em aberto”. |
| `ports` | array | Ordem declarada dos destinos de descarga. |
| `positiveCount` | integer | Número inteiro de resultados positivos conhecidos em uma observação ou pontuação informada. |
| `positiveLabel` | string | Nome informado da classe positiva observada em uma classificação binária. |
| `power` | number | Demanda elétrica informada em kW durante um intervalo de carga. |
| `powerBudget` | number | Limite de carga elétrica utilizável, em watts. |
| `preference` | number | Valor contratual devido na liquidação à classe de ações preferenciais antes da distribuição aos acionistas ordinários. |
| `preferred` | object | Único resultado desejado, com título e descrição, destacado entre várias alternativas. |
| `priceUnit` | string | Unidade monetária comum informada para preços e cobranças. |
| `probabilities` | array | Probabilidades informadas na mesma ordem dos resultados correspondentes. As premissas do modelo são declaradas à parte e não passam por verificação independente. |
| `probability` | number | Probabilidade do resultado indicado, expressa em percentual. |
| `probe` | object | Posição informada para avaliar a cobertura geométrica no sistema de coordenadas espaciais declarado. |
| `paths` | array | Rotas geométricas identificadas que preservam as referências exatas aos pontos de passagem, em ordem. |
| `polarizers` | array | Filtros polarizadores ideais identificados, na ordem de propagação, com as rotações declaradas dos eixos de transmissão. |
| `postings` | array | Conjunto completo das partidas de débito ou crédito com referências exatas aos lançamentos do livro diário e às contas do livro razão. |
| `pins` | array | Pares ordenados de pino inferior e contrapino de um cilindro modelado. |
| `priors` | array | Probabilidades a priori identificadas e informadas para uma proposição binária declarada. |
| `principal` | number | Valor tomado em empréstimo na unidade monetária declarada, a partir do qual se calcula o cronograma de pagamentos. |
| `primer` | object | Subintervalo de RNA informado na extremidade 5′ declarada de uma fita-filha. |
| `priority` | integer | Ordem de precedência informada do ligante, em que 1 é a prioridade mais alta e 4 a mais baixa. Nunca se deduz essa ordem do texto do rótulo. |
| `poles` | array | Três conceitos de mesmo nível nos vértices de um modelo triangular. |
| `position` | string | Posição ocupada por um item. |
| `positionUnit` | string | Unidade comum exata das posições e distâncias informadas. |
| `prefix` | string | Moeda ou marcador antes de um número. |
| `preciseWithin` | number | Dispersão máxima das observações de um grupo em torno de sua média para que o grupo ainda seja considerado preciso, na unidade comum. |
| `preferenceModel` | string | Regra explícita de preferência por recursos aplicada a todas as partes declaradas. |
| `primaryLabel` | string | Nome traduzido do grupo de atividades primárias de uma cadeia de valor, fornecido junto com os títulos traduzidos dos blocos. |
| `primaryActivities` | array | Atividades primárias de uma cadeia de valor na ordem em que o valor flui, cada uma com seu título e a participação informada. |
| `price` | number or string | Preço, como número quando representado no gráfico ou texto quando exibido como foi escrito. |
| `process` | object | Transformação que liga os recursos de entrada aos resultados de saída. |
| `profiles` | array | Alternativas espaciais identificadas pelo nome às quais pertencem seções geométricas exatas e ordenadas. |
| `progress` | number | Percentual de conclusão informado em um ponto de controle. |
| `progressPercent` | number | Conclusão exata informada em um ponto de controle, em pontos percentuais, em que 1 representa 1%. |
| `processLabel` | string | Cabeçalho da transformação central. |
| `product` | string | Identificação exata do produto de uma compra observada. |
| `products` | array | Sequências de produtos identificados pelo nome, dispostas em um sortimento ou encomendadas em caixas inteiras. |
| `project` | string | Projeto exato ao qual pertence um fluxo de caixa. |
| `projectionLabel` | string | Nome de uma projeção solicitada que estende o ritmo médio informado aos períodos seguintes. |
| `producers` | array | Nós que enviam dados a um ponto central. |
| `projects` | array | Projetos de investimento concorrentes com a mesma base de avaliação. |
| `promotersLabel` | string | Nome traduzido dos promotores do Net Promoter Score, que dão nota 9 ou 10. |
| `pros` | array | Pontos a favor. |
| `prosLabel` | string | Cabeçalho dos pontos a favor. |
| `purchases` | array | Associações observadas entre as cestas e os produtos comprados que fazem parte delas. |
| `quadrant` | string | Quadrante em que um item se encontra. |
| `quadrants` | array or object | Quatro quadrantes de uma matriz. |
| `quantity` | integer | Unidades inteiras consumidas ou alocadas segundo um modelo declarado de precificação ou de alocação indivisível. |
| `question` | string | Pergunta feita em uma verificação. |
| `queue` | integer | Número inteiro de itens à espera antes de uma etapa de um processo ordenado. |
| `quote` | string | Palavras de uma pessoa, citadas exatamente como ela as disse. |
| `quotedQuantity` | integer | Quantidade de unidades inteiras na cotação correspondente a uma linha de fatura. |
| `quotedUnitPrice` | number | Preço por unidade na cotação correspondente a uma linha de fatura. |
| `quotes` | array | Citações, cada uma com a identificação de quem falou. |
| `rampWidth` | integer | Largura comum dos trechos de uma rampa no segundo eixo. |
| `ramps` | array | Quantidades que entram em um fluxo em curso ou saem dele, em ordem, cada uma com rótulo, valor e direção de entrada (`in`) ou saída (`out`). |
| `racks` | array | Gabinetes de equipamentos lado a lado, cada um com nome, altura útil em unidades de rack e limite de potência. |
| `rank` | integer | Posição em uma classificação. |
| `ranking` | array | Referências exatas em ordem que expressam as preferências de uma cédula. |
| `rate` | string | Taxa de conversão entre etapas de um funil, exibida como foi escrita. |
| `ratePercent` | number | Taxa de juros por período de pagamento informada em pontos percentuais, em que 1 representa 1%. |
| `rateLabel` | string | Cabeçalho da proporção calculada e arredondada que cada etapa conserva da anterior, como “Retenção da etapa anterior, arredondada”. |
| `ratings` | array | Pontuações de um critério. |
| `reachRadius` | number | Alcance informado em linha reta no plano a partir de um ponto de referência identificado de uma instalação. |
| `reasons` | array | Argumentos que sustentam uma afirmação comum, com identificação exata das evidências. |
| `receivableDays` | number | Média de dias entre a venda e o recebimento do pagamento do cliente. |
| `receivedDate` | string | Data de recebimento informada, usada como início de uma contagem regressiva. |
| `recordedDate` | string | Data em que se registrou um evento ou uma alteração. |
| `relevantCount` | integer | Número inteiro de itens relevantes no conjunto pesquisado. |
| `recoveredCount` | integer | Integrantes devolvidos e posteriormente aprovados após retrabalho. |
| `recovery` | array | Etapas seguidas quando falha a verificação de uma nova tentativa. |
| `records` | array | Registros de dados identificados e ordenados que passam por uma transformação determinística. |
| `recoveryPointTarget` | number | Meta de perda máxima de dados, medida em horas anteriores a uma interrupção. |
| `recoveryTimeTarget` | number | Meta de tempo máximo em horas para restabelecer o nível de serviço declarado. |
| `referencePath` | array | Pontos de passagem exatos, em ordem, na rota de referência entre os mesmos pontos de partida e chegada. |
| `regions` | array | Áreas delimitadas e identificadas pelo nome em um espaço comum, usadas para atribuir observações a cada área. |
| `relation` | string | Texto da ligação entre um nó e o sistema. |
| `relationKinds` | array | Tipos de relação declarados entre os itens, cada um com um rótulo e um tom opcional, aos quais as arestas fazem referência exata. |
| `releaseDate` | string | Primeiro dia do calendário em que há suporte para uma versão declarada. |
| `remainingLabel` | string | Cabeçalho do valor restante calculado, como a capacidade não utilizada ou o trabalho em aberto em relação ao escopo. |
| `sourceLabel` | string | Nome do total que entra em um fluxo antes da saída das correntes. |
| `streams` | array | Quantidades que saem ao longo de um fluxo, em ordem, cada uma com seu rótulo, valor e direção. |
| `total` | integer or number | Quantidade total informada no início de um fluxo, usada como referência para desenhar as partes. |
| `towers` | array | Iniciativas medidas em unidades inteiras, cada uma desenhada como uma torre construída até a contagem real em relação à planejada. |
| `upCount` | integer | Número inteiro de pessoas que chegaram a um nível vindas do nível imediatamente inferior durante um período, como promoções. Para entradas externas, o campo correspondente é `inCount`. |
| `upLabel` | string | Nome da classe informada de correntes que saem de um fluxo para cima. |
| `removed` | array | Trabalho excluído na revisão de um plano ou escopo. |
| `reachedLabel` | string | Texto da legenda para as partes que uma cadeia em série alcança e encontra em funcionamento antes da primeira falha, como “Respondendo”. |
| `removedLabel` | string | Cabeçalho do trabalho excluído de um plano ou escopo revisado. |
| `repeatEvery` | integer | Intervalo positivo informado entre prazos consecutivos de uma rotina recorrente. |
| `repeatLabel` | string | Regra de repetição informada para uma etapa, como a frequência ou a condição para encerrar as repetições. |
| `repeatStage` | string | Título exato da única etapa de um processo linear que se repete antes de o processo avançar. |
| `required` | integer | Número inteiro de pessoas necessárias em um período, comparado com a quantidade presente em `count`. |
| `requirements` | array | Verificações de preparo associadas aos identificadores exatos de etapa e frente de trabalho. |
| `response` | string | Resposta informada a uma objeção ou contestação específica. |
| `responseScale` | number | Parâmetro de escala dos gastos em uma curva de resposta exponencial. |
| `restrainingForces` | array | Fatores qualitativos indicados explicitamente que dificultam uma mudança proposta. |
| `restsOn` | array | Nomes exatos das partes informadas imediatamente abaixo de uma peça e que a sustentam. |
| `responses` | array | Contagem inteira de respostas para cada nota de uma escala fixa de avaliação, na ordem das notas. |
| `retained` | array | Trabalho mantido do plano ou escopo anterior em sua versão revisada. |
| `retention` | number | Valor retido em cada evento antes da aplicação da cobertura por evento. |
| `retentionTiers` | array | Faixas de uma programação de retenção em ordem crescente de intervalo. Cada uma preserva um número inteiro de cópias informado, separadas por um número fixo de dias. |
| `retainedLabel` | string | Cabeçalho do trabalho mantido em um plano ou escopo revisado. |
| `retryLabel` | string | Rótulo da seta de retorno. |
| `retryTo` | string | `id` da etapa à qual uma nova tentativa retorna. |
| `residual` | object | Célula que se espera que uma entrada ocupe após o tratamento, indicada por `row` e `column`. |
| `resources` | array | Recursos em uso, cada um com sua carga atual informada e a capacidade que suporta. |
| `result` | object | Resultado produzido pelos termos de uma equação. |
| `reactance` | number | Parte imaginária com sinal da impedância de uma carga elétrica. |
| `revisions` | array | Valores sucessivos de uma mesma meta, do mais antigo ao mais recente, cada um com data e motivo. O último é o atual. |
| `reference` | object | Série de referência repetida ao lado de cada série comparada, como uma média geral ou um plano. |
| `referenceLine` | object | Valor de comparação ou limiar desenhado como uma linha rotulada. Um gráfico com classificação também informa os rótulos da legenda para as marcas sobre a linha ou abaixo dela e para as marcas acima dela. |
| `rejectedCount` | integer | Número de unidades retiradas da coorte que chega a um ponto de inspeção específico. |
| `receiptQuantity` | integer or number | Quantidade recebida em uma reposição de estoque. |
| `reorderPoint` | integer or number | Nível informado de estoque no modelo declarado. Faz-se um pedido de reposição se a quantidade em estoque for menor ou igual a esse nível. |
| `referenceResistance` | number | Resistência elétrica de referência real e positiva usada para normalizar as impedâncias de carga. |
| `radius` | integer or number | Extensão radial a partir de um centro declarado, na unidade espacial comum. |
| `recipients` | array | Destinatários identificados e seus pesos relativos segundo a regra de alocação declarada. |
| `relationships` | array | Conjunto completo das relações informadas entre necessidades dos clientes e características técnicas, com intensidades conhecidas. |
| `resistance` | number | Parte real da impedância de uma carga elétrica. |
| `resizedSize` | object | Dimensões desejadas para a mesma imagem original segundo o modelo de redimensionamento declarado. |
| `returnedCount` | integer | Integrantes da coorte original encaminhados para uma rodada de retrabalho. |
| `revenue` | number | Receita reconhecida no período e na moeda especificados. |
| `reviewDates` | array | Datas em ordem cronológica em que se registraram as previsões dos marcos. |
| `reviewMonth` | integer | Mês decorrido em que se revisa um cronograma agregado. |
| `right` | object or integer or number | Lado direito ou recuo informado em relação à borda direita, na unidade de coordenadas declarada. |
| `rightLabel` | string | Nome do segundo lado ou do lado direito de uma comparação em pares. |
| `rightSampleCount` | integer | Número de amostras medidas no lado direito de um segmento pareado. |
| `rightSuccessCount` | integer | Número de sucessos medidos no lado direito de um segmento pareado. |
| `rightSupport` | integer | Posição horizontal do apoio direito em relação à origem da plataforma. |
| `riserCount` | integer | Número informado de espelhos do lance reto e uniforme da escada declarada. |
| `riserHeight` | integer or number | Altura informada de cada espelho uniforme da escada. |
| `ring` | integer | Número do anel em que se encontra um item. |
| `rings` | array | Anéis ao redor de um núcleo ou faixas concêntricas que se alargam a partir de uma origem ou centro. |
| `riskHolder` | string | Parte que assume o risco sobre a carga durante o deslocamento informado. |
| `role` | string | Função contextual declarada de uma pessoa, de um estado externo informado ou de um componente de um argumento. |
| `roomDepth` | integer | Profundidade da planta retangular de um cômodo, na unidade de comprimento declarada. |
| `roomWidth` | integer | Largura da planta retangular de um cômodo, na unidade de comprimento declarada. |
| `rotation` | integer or number | Rotação com sinal segundo a unidade angular e a convenção de orientação declaradas explicitamente. |
| `roof` | object | Cobertura sobre os pilares. |
| `rootLabel` | string | Nome da medida de investimento oculto representada pela profundidade abaixo da linha do solo, como “Capital investido até hoje”. |
| `rootValue` | number | Investimento oculto de uma etapa, desenhado em escala como profundidade abaixo da linha do solo ao lado do `value` visível da etapa. |
| `rounds` | array | Passagens sucessivas pelas mesmas etapas que se repetem, em ordem. |
| `roundLabels` | array | Um cabeçalho por rodada de uma chave eliminatória, da primeira rodada à final. |
| `routeId` | string | Referência exata a uma rota contínua informada e identificada pelo nome. |
| `routes` | array | Rotas físicas ou de serviço identificadas pelo nome, com os trechos em ordem, ou rotas alternativas associadas a etapas específicas de confiabilidade. |
| `routines` | array | Atividades recorrentes identificadas pelo nome, com os primeiros prazos e os intervalos de recorrência informados. |
| `row` | integer or string | Linha da célula, indicada por um índice que começa em 0 ou pelo identificador exato da linha informada, conforme definido no contrato. |
| `rotated` | boolean | Indica se uma peça retangular foi posicionada com um quarto de volta, o que troca suas duas dimensões entre si. |
| `rowAxis` | string | Rótulo do eixo das linhas. |
| `rows` | array | Linhas de uma tabela ou grade. |
| `ruleRegions` | array | Limites retangulares de regras em dois eixos numéricos declarados, avaliados de forma independente. |
| `runtimeVersion` | string | Referência exata à versão do ambiente de execução informada em uma combinação de versões compatíveis entre si. |
| `runtimeVersions` | array | Rótulos completos informados para o eixo de versões do ambiente de execução. |
| `satellites` | array | Itens ao redor de um núcleo. |
| `scale` | string | Indica se o gráfico avalia por níveis ou por pontuações. |
| `scenarioName` | string | Referência exata a um cenário informado. |
| `scopeId` | string | Referência exata a um escopo em uma árvore de herança de configurações. |
| `scoreMax` | integer or number | Maior pontuação possível. |
| `seats` | integer | Número real de cadeiras atribuídas a uma mesa no layout informado. |
| `secondOnly` | integer | População que pertence exclusivamente ao segundo conjunto em um retrato da cobertura. |
| `selectedAdapter` | string | Versão exata do adaptador comparada em diferentes ambientes de execução. |
| `selectedClient` | string | Versão exata do cliente comparada em diferentes ambientes de execução. |
| `selectedId` | string | Identificador exato do registro informado cuja relação medida se destaca. |
| `selectedLabel` | string | Cabeçalho da afirmação associada ao registro selecionado. |
| `serviceDepth` | number | Projeção em linha reta da área de manutenção para fora de um dos lados da área ocupada. |
| `settingId` | string | Referência exata a uma configuração informada. |
| `settings` | array | Configurações identificadas com seus valores padrão informados no escopo raiz. |
| `settlementUnit` | string | Nome exato da moeda nacional usada para comparar os custos de liquidação. |
| `sharePercent` | number | Participação percentual informada de uma parte no total, em que 1 representa 1%. |
| `shares` | integer | Número inteiro de unidades da classe de participação societária de um titular identificado. |
| `sizeUnit` | string | Unidade comum informada para o tamanho dos itens. |
| `shelf` | string | Rótulo exato da prateleira que recebe uma sequência de produtos. |
| `shelves` | array | Níveis de prateleiras em ordem em um planograma de varejo. |
| `sideSeats` | integer | Número de assentos em cada um dos dois blocos laterais de uma fileira. |
| `slabThickness` | integer | Espessura vertical informada do material representado em corte. |
| `slackLabel` | string | Termo que indica o tempo calculado de atraso que uma frente de trabalho paralela admite sem adiar a conclusão, como “Folga” ou “Margem”. |
| `spend` | number | Valor gasto na base monetária comum. |
| `spotRate` | number | Valor em moeda nacional por unidade de moeda estrangeira em um cenário de câmbio à vista. |
| `stack` | integer | Posição lateral da pilha em uma baia de estiva, com contagem a partir de 1. |
| `stacks` | integer | Número de posições de pilhas ao longo da largura de uma baia de contêineres. |
| `stops` | array | Paradas na ordem do itinerário de viagem informado. |
| `strands` | array | Identificadores distintos dos fios contínuos da trança, na ordem inicial. |
| `sheet` | object | Dimensões originais da folha plana e unidade espacial comum exata. |
| `scores` | array | Pontuações de um candidato. |
| `scenarios` | array | Condições de operação identificadas pelo nome ou séries alternativas de previsão, na ordem declarada. |
| `scope` | array | Total acumulado a atingir no fim de cada período de um gráfico de burn-up. Esse total pode variar entre os períodos. |
| `scopeLabel` | string | Cabeçalho do total acumulado que o trabalho concluído busca atingir em um gráfico de burn-up. |
| `samples` | array | Observações numéricas brutas identificadas, com indicação exata do grupo a que pertence cada uma. |
| `sampleSize` | integer | Número de observações independentes avaliadas segundo uma regra de amostragem de aceitação. |
| `section` | string | Seção à qual pertence uma tarefa. |
| `sections` | array | Seções ordenadas de um documento ou perfil físico, com sua finalidade, seu conteúdo ou sua geometria medida. |
| `setupDuration` | integer or number | Duração informada de cada preparação em um modelo declarado de trabalho repetitivo. |
| `segment` | integer | Número do segmento fixo de um modelo específico que recebe destaque. |
| `segments` | array | Fatias de uma rosca, setores de mesmo nível de uma roda esquemática, segmentos de uma contribuição aditiva ou de uma composição que associa contagens a valores, ou segmentos populacionais fixos de uma curva de adoção. |
| `selectedIndex` | integer | Índice informado da saída discreta ou da amostra de cobertura cujo cálculo se destaca. |
| `sensitivities` | array | Entradas incertas de uma análise de sensibilidade que varia uma entrada por vez, cada uma com os valores baixo e alto testados e os resultados correspondentes. |
| `series` | array | Sequências de valores de um gráfico identificadas pelo nome, com um valor por categoria. |
| `sequences` | array | Sequências completas de símbolos identificadas, com funções e deslocamentos de origem declarados. |
| `sequence` | string | Símbolos exatos de uma sequência declarada, na ordem informada. |
| `shearStress` | number | Componente simétrica com sinal da tensão de cisalhamento, segundo a convenção declarada para faces ortogonais. |
| `shearHeight` | integer | Altura comum da linha de separação entre o miolo e a carcaça do cilindro, acima da linha de referência declarada de apoio da chave. |
| `serviceId` | string | Referência exata a um serviço informado. |
| `services` | array | Serviços representados como cartões ou identificados em raias de indisponibilidade. |
| `sessionCount` | integer | Número inteiro de sessões medidas que começam no topo da página. |
| `sets` | array | Conjuntos identificados pelo nome, representados por contornos de pertencimento ou por linhas de pertencimento com legenda. |
| `sides` | array | Lados de uma comparação. |
| `sites` | array | Locais com posição informada e atributos como volumes medidos ou janelas exatas de trabalho e diferenças de horário em relação ao UTC. |
| `side` | string | Lado ao qual pertence uma peça de xadrez na posição declarada do tabuleiro ou um item em uma comparação em pares. |
| `slopes` | array | Reservatórios de acúmulo desenhados como encostas de uma mesma montanha, cada um com a quantidade adicionada por período e a profundidade crítica. |
| `slots` | array | Faixas de horário ao longo da lateral de uma grade de calendário. |
| `softLabel` | string | Cabeçalho dos fatores intangíveis de um modelo de análise que divide os fatores em tangíveis e intangíveis. |
| `solutions` | array | Soluções propostas associadas a oportunidades específicas. |
| `species` | string | Identificação informada de uma espécie de partícula compatível com o modelo. |
| `span` | object | Subintervalo informado de uma sequência de períodos, com os nomes exatos em `start` e `end`. |
| `standingPercent` | integer | Percentual inteiro do estado intacto de um item que permanece de pé, em que 100 indica que o item está intacto. |
| `spins` | array | Ocupações de spin informadas de um orbital segundo a convenção adotada. |
| `spools` | array | Itens de uma lista desenhados como carretéis de linha, cada um com a quantidade original informada e a quantidade restante. |
| `standard` | string | Nome do padrão, regra ou prática que mantém o ganho de uma melhoria. |
| `stage` | string | Etapa em que um item se encontra. |
| `stages` | array | Etapas de um processo, ciclo, funil ou jornada. |
| `stageNames` | array | Cabeçalhos traduzidos das etapas fixas de um modelo de análise, na ordem das etapas. |
| `stations` | array | Estações de viagem identificadas pelo nome em um esquema ou referências exatas às estações na ordem do percurso. |
| `stackLabel` | string | Conteúdo de um conjunto pesquisado representado por um palheiro, como “Pagamentos com cartão analisados”. |
| `stitchCount` | integer | Número informado de posições de laçadas no recorte de cada carreira de fio declarada. |
| `start` | integer or number or string | Início de um intervalo, indicado por uma data tal como foi escrita, um limite numérico ou o índice inteiro de uma posição. |
| `startCount` | integer | Número de unidades originais que chegam ao primeiro ponto de inspeção em uma coorte fechada. |
| `startLabel` | string | Nome do ponto em que uma rota começa, em correspondência com o `outcome` que ela alcança. |
| `stateCode` | string | Código exato de duas letras do estado no atlas geográfico declarado. |
| `startMinute` | integer | Minuto do horário local, contado a partir da meia-noite, em que se abre uma janela de trabalho recorrente. |
| `startPercent` | number | Valor inicial de um limite informado, em pontos percentuais, em que 1 representa 1%. |
| `states` | array | Estados declarados de uma máquina de estados ou de uma coorte com classificações pareadas. |
| `stats` | array | Estatísticas de apoio. |
| `status` | string | Texto do estado. |
| `statusLabel` | string | Cabeçalho da coluna de estado. |
| `staves` | array | Fatores pontuados e desenhados como aduelas de um barril, cada uma com altura igual à sua pontuação. A mais baixa determina o nível que o barril consegue reter. |
| `steps` | array | Etapas de um processo. |
| `systems` | array | Sistemas, recursos ou responsabilidades aos quais as pessoas têm acesso, cada um com o número inteiro informado de pessoas com acesso. |
| `stones` | array | Pedras pretas ou brancas identificadas nas interseções exatas de um tabuleiro finito completo. |
| `strategies` | array | Ações propostas com referências exatas aos fatores que combinam. |
| `safetyStock` | integer or number | Quantidade de reserva mantida no momento do recebimento em um modelo de estoque declarado. |
| `strengths` | object | Quadrante dos pontos fortes. |
| `strings` | array | Todas as cordas do instrumento em ordem, com a indicação de quais estão pressionadas, soltas ou abafadas. |
| `submittedCount` | integer | Tamanho da coorte original que entra no processo de avaliação informado. |
| `sunElevation` | number | Ângulo informado do Sol em graus acima do horizonte, no plano perpendicular à parede. |
| `supplier` | string | Identificação exata do fornecedor compartilhada entre as categorias de gastos. |
| `supplierId` | string | Referência exata ao fornecedor originalmente atribuído a uma tarefa. |
| `suppliers` | array | Fornecedores identificados em um modelo declarado de cobertura de um para um. |
| `supportedCombinations` | array | Lista completa informada de combinações simultâneas permitidas de versões exatas. |
| `swingLength` | integer | Alcance radial de um painel articulado ao longo do arco de abertura declarado. |
| `tables` | array | Mesas em coordenadas exatas, com áreas ocupadas e números de cadeiras, no layout declarado de uma sala. |
| `taktSeconds` | number | Segundos de produção disponíveis por unidade necessária. |
| `targetDate` | string | Data desejada informada para a meta independente de um marco. |
| `tariffPeriods` | array | Intervalos de tempo contíguos com preços unitários exatos informados segundo um mesmo relógio diário. |
| `thickness` | number | Espessura do material ou profundidade radial da construção, na unidade espacial declarada. |
| `threshold` | integer | Valor de corte numérico informado que define o limite de uma distribuição ou aprovação. |
| `timing` | object | Conjunto completo dos tempos decorridos e sua unidade comum. |
| `thresholds` | array | Limites ordenados de uma política informados para classificar os estados medidos. |
| `tiersHigh` | integer | Número máximo de camadas de contêineres sustentadas na vertical. |
| `time` | number | Instante de observação ou de ocorrência de um evento em uma linha do tempo comum declarada explicitamente. |
| `tooCheap` | number | Proporção dos entrevistados que consideram determinado preço baixo demais. |
| `tooExpensive` | number | Proporção dos entrevistados que consideram determinado preço alto demais. |
| `topHeight` | integer | Altura da borda superior de uma tela vertical. |
| `tradedUnits` | integer | Volume negociado informado em um pregão observado. |
| `transientRate` | number | Margem de contribuição líquida por quarto vendido em uma reserva avulsa. |
| `turns` | integer | Número informado de voltas completas em um modelo geométrico. |
| `variantCount` | integer | Número total de participantes observados no grupo da variante de um experimento. |
| `variantSuccesses` | integer | Conversões observadas no grupo da variante. |
| `versions` | array | Versões de hardware ou software informadas com os limites exatos de suporte. |
| `verticalRise` | integer | Desnível vertical vencido ao longo de um trecho da rampa. |
| `viewpoints` | array | Posições de observação informadas em um corte que mostra as linhas de visão. |
| `volatility` | number | Desvio padrão dos retornos, em percentual, no mesmo horizonte. |
| `volumeDivisor` | number | Volume da encomenda por unidade de massa cubada segundo a regra de transporte declarada. |
| `voteWeight` | integer | Peso inteiro dos votos controlados por um responsável pela aprovação identificado pelo nome. |
| `walkSeconds` | number | Tempo de deslocamento do operador em segundos após a etapa atual. |
| `warpEnds` | array | Fios longitudinais do urdume identificados e ordenados em um plano local de entrelaçamento informado. |
| `watts` | number | Carga elétrica declarada para planejamento, em watts. |
| `weftPicks` | array | Passadas transversais da trama identificadas e ordenadas em um plano local de entrelaçamento informado. |
| `subcauses` | array | Fatores que contribuem para uma causa no nível logo abaixo dela em uma análise de causa e efeito. Cada um explica por que essa causa ocorre. |
| `subject` | object | Objeto da descrição ou avaliação. |
| `subjectLabel` | string | Cabeçalho do assunto comum. |
| `peerLabel` | string | Nome do grupo de pares usado como referência para avaliar uma entidade. |
| `subtext` | string | Linha abaixo do título do diagrama. |
| `suffix` | string | Unidade ou ordem de grandeza após um número. |
| `support` | string | Processo interno ou sistema que dá suporte à prestação do serviço em uma etapa da jornada. |
| `supportEnd` | string | Data de término do suporte declarado para uma versão, excluída do período de suporte. |
| `supportLabel` | string | Nome traduzido do grupo de atividades de apoio de uma cadeia de valor, fornecido junto com os títulos traduzidos dos blocos. |
| `supports` | array | Fontes identificadas pelo nome das quais uma entidade depende, cada uma com o valor informado e a indicação de que se mantém, corre risco ou foi perdida. |
| `supportActivities` | array | Atividades de apoio de uma cadeia de valor de cima para baixo na pilha, cada uma com seu título e a participação informada. |
| `symbols` | array | Definições exatas fornecidas para tokens literais ou referências opacas a símbolos não terminais em uma gramática de tokens. |
| `targetLabel` | string | Nome dos valores de meta ou de plano informados, exibido, por exemplo, ao lado da meta de um medidor ou acima de uma coluna de planejamento. |
| `targetLevel` | string | Nome exato do nível informado que um item pretende atingir. |
| `targetPeriod` | string | Categoria exata informada que define o prazo de conclusão do trabalho e é marcada ao longo do gráfico. |
| `system` | object | Sistema representado em um diagrama de contexto. |
| `target` | integer or number | Quantidade de referência informada para um valor medido. |
| `targetPercent` | number | Percentual desejado de uma janela de tempo, em que `99.9` representa 99,9%. A diferença até 100% é a margem permitida. |
| `tieBreak` | string | Regra explícita de desempate entre restos calculados de alocação exatamente iguais. |
| `teeth` | integer | Número real de dentes informado para uma engrenagem. |
| `tags` | array | Etiquetas em forma de cápsula em um item. |
| `takeaways` | array | Conclusões numeradas. |
| `tasks` | array | Tarefas de uma lista de verificação, matriz ou cronograma, ou frentes de trabalho identificadas pelo nome com estimativas de tempo até a conclusão. |
| `terms` | array | Partes de uma expressão ou equação fornecida, na ordem de leitura original. |
| `text` | string | Texto de uma célula ou nota. |
| `thought` | string | O que a pessoa pensa em uma etapa da jornada. |
| `threats` | object | Quadrante das ameaças. |
| `tier` | integer | Número do nível em destaque. |
| `tierName` | string | Nome do nível informado a que pertence uma oferta dentro da linha de ofertas. |
| `timeUnit` | string | Nome da unidade de tempo comum às grandezas de um modelo temporal. |
| `timeToPlateau` | string | Tempo informado até o platô de produtividade, quando o uso do item se generaliza, segundo uma escala fixa. |
| `timeToPlateauLabel` | string | Cabeçalho traduzido da legenda do tempo até o platô de produtividade, fornecido junto com os nomes traduzidos das etapas. |
| `timeReference` | string | Referência comum das coordenadas temporais informada para eventos medidos ou intervalos de observação. |
| `timeRange` | object | Intervalo de tempo selecionado em um eixo temporal comum declarado. O início e o fim usam as coordenadas numéricas desse eixo ou datas exatas do calendário. |
| `timers` | array | Intervalos de temporizadores associados a referências exatas a mensagens. |
| `tiers` | array | Faixas de preços. |
| `tiles` | array | Partes de um mapa de árvore com áreas proporcionais, cada uma identificando seu grupo pelo nome. |
| `title` | string | Título de um cartão, de um bloco ou do diagrama inteiro. |
| `to` | string | Identificador exato do registro de destino de uma relação ou operação declarada. |
| `todayDoor` | integer | Número do compartimento da contagem regressiva correspondente ao dia atual, com numeração a partir de 1. |
| `toCardinality` | string | Quantidade de instâncias da entidade `to` que participam de uma relação. |
| `tone` | string | Cor de um item que expressa um significado. |
| `topLeft` | string | Rótulo do quadrante superior esquerdo. |
| `topRight` | string | Rótulo do quadrante superior direito. |
| `tools` | array | Recursos desenhados como as ferramentas de um mesmo canivete multifuncional, cada uma com a abertura correspondente à adoção informada. |
| `topic` | string | Tema central de um mapa mental. |
| `topic` | string | Canal em que um produtor publica ou do qual um consumidor lê, exibido na ligação correspondente. |
| `totalCount` | integer | Número inteiro de itens no conjunto pesquisado. |
| `totalLabel` | string | Rótulo de um total calculado. |
| `touchpoints` | array | Pontos de contato da pessoa com o produto em uma etapa da jornada. |
| `tracks` | array | Trilhas paralelas de etapas. |
| `trackedCount` | integer | Número inteiro informado de integrantes do grupo acompanhado em determinado nível. |
| `trackedLabel` | string | Nome do grupo cuja participação é acompanhada ao longo dos níveis. |
| `traits` | array | Características listadas para um dos lados. |
| `turn` | string | Lado que deve fazer a próxima jogada na posição declarada do tabuleiro finito. |
| `turnLabel` | string | Cabeçalho que identifica o `turn` informado, o lado cujo relógio está em andamento ou que joga agora, como “É a vez deles”. |
| `transitions` | array | Mudanças entre estados, cada uma do ID exato de um estado ao de outro, com contagens de uma coorte pareada. |
| `unalignedLabel` | string | Texto da legenda que explica o significado de uma marca desalinhada, como “Desalinhado” no idioma da solicitação. |
| `unavailable` | integer | Unidades inteiras da `capacity` de um integrante que não podem ser usadas no período, como dias de licença. |
| `unavailableLabel` | string | Cabeçalho das unidades de capacidade que não podem ser usadas, como “Licenças”. |
| `uncapturedLabel` | string | Legenda das observações contabilizadas abaixo do menor preço ou limiar informado e que nenhuma faixa abrange, como “Preço fora do alcance”. |
| `unknownLabel` | string | Rótulo exibido para observações indisponíveis ou não especificadas, distinguindo-as de um zero conhecido. |
| `unions` | array | Uniões parentais informadas com a identificação exata dos filhos de cada união. |
| `unit` | string | Unidade dos valores. |
| `uniformLoad` | number | Intensidade positiva informada de uma carga que atua uniformemente sobre um vão modelado. |
| `unitDuration` | integer or number | Duração do processamento por unidade inteira em um modelo de trabalho declarado. |
| `unitValue` | number | Valor de uma unidade contada, representada por uma ficha, marcador ou bloco. Usa o mesmo prefixo e a mesma ordem de grandeza dos valores que divide exatamente. |
| `utilizationLabel` | string | Cabeçalho da proporção calculada e arredondada da capacidade informada que está em uso ou em operação, como “Em operação, arredondado”. |
| `unitPrice` | integer or number | Valor monetário não negativo cobrado por unidade em uma faixa de uso ou em um modelo linear de custos. |
| `variableCost` | integer | Custo variável não negativo por unidade, em subunidades monetárias inteiras, para o modelo de custos declarado. |
| `value` | integer or number or string | Quantidade, como número ou contagem de unidades inteiras quando representada em escala e como texto quando exibida tal como foi escrita. |
| `viewportHeight` | integer | Altura inicial da área visível acima da dobra da página, em pixels. |
| `valueLabel` | string | Cabeçalho dos valores, como a grandeza representada pelo tamanho de uma bolha ou o trecho de valores reais de uma previsão. |
| `values` | array | Um valor por coluna, opção, categoria ou amostra indexada. |
| `variables` | array | Definições ordenadas das entradas booleanas informadas. |
| `verdict` | string | Conclusão de um julgamento. |
| `vertices` | array | Vértices ordenados de um polígono plano no sistema de coordenadas declarado. |
| `via` | string | Como uma solicitação chega a um ponto do percurso a partir do anterior, indicado por um protocolo ou um tempo na ligação. |
| `vitalStatus` | string | Indicação de que uma pessoa está viva ou faleceu, independentemente de haver datas desconhecidas. |
| `wait` | integer or number | Tempo de espera entre o fim da atividade anterior e o início da atual, na unidade comum das atividades. |
| `wholeLabel` | string | Cabeçalho do total informado e desenhado em relação a uma quantidade menor, como “Todas as fontes de dados”. |
| `weakPeriod` | string | Nome exato do período informado cuja camada adicionada é frágil, marcado dentro de um acúmulo. |
| `weaknesses` | object | Quadrante dos pontos fracos. |
| `weight` | integer | Participação percentual inteira de um critério em um total ponderado. |
| `weights` | array | Valores identificados pelo nome e posicionados nas coordenadas informadas de um plano de dois eixos. Cada um atrai o centro ponderado calculado na proporção de seu valor. |
| `weekdays` | array | Sete nomes informados para exibição dos dias da semana, na ordem de segunda-feira a domingo. |
| `weekdayIndex` | integer | Índice de 0 a 6 na sequência declarada de segunda-feira a domingo. |
| `words` | array | Ocorrências exatas das palavras na ordem original. As funções gramaticais e as referências de ligação declaradas só aparecem quando o modelo as utiliza. |
| `winner` | string | Referência exata ao competidor vencedor em um resultado de partida informado. |
| `winnerScore` | string | Resultado informado do vencedor de uma partida, exibido como foi escrito. |
| `workingDaysDue` | integer | Número informado de dias elegíveis a contar após o recebimento. |
| `workingWeekdays` | array | Dias da semana em que o calendário normalmente contabiliza trabalho, indicados pelos respectivos números ordinais. |
| `workstreamId` | string | Referência exata a uma frente de trabalho informada. |
| `x` | integer or number or string | Posição ou componente do deslocamento no eixo horizontal. Use o nome de um nível ou, se a representação for em escala, um número. |
| `voltage` | integer or number | Diferença de potencial elétrico informada em volts, conforme declarado. |
| `width` | integer or number | Extensão horizontal de uma forma espacial ou da caixa de uma linha renderizada, na unidade de coordenadas declarada. |
| `workstreams` | array | Frentes de trabalho paralelas identificadas com um cronograma informado que percorre locais em ordem. |
| `xLower` | integer | Limite horizontal inferior informado de uma região de regra com dois eixos. |
| `xUpper` | integer | Limite horizontal superior informado de uma região de regra com dois eixos. |
| `yearIndex` | integer | Ano decorrido desde a data do investimento, com contagem a partir de 1. |
| `yLower` | integer | Limite vertical inferior informado de uma região de regra com dois eixos. |
| `yUpper` | integer | Limite vertical superior informado de uma região de regra com dois eixos. |
| `zIndex` | integer | Nível de empilhamento CSS informado como inteiro, diferente de `auto`, no contexto de empilhamento pai de uma caixa posicionada. |
| `treadDepth` | integer or number | Profundidade horizontal do piso de cada degrau do lance de escada declarado. |
| `top` | integer or number | Recuo em relação à borda superior da imagem original, na unidade de coordenadas declarada. |
| `waypoints` | array | Coordenadas espaciais identificadas ou referências exatas e ordenadas a essas coordenadas, conforme o contrato de rota declarado. |
| `xAxis` | object | Eixo horizontal. |
| `xReversed` | boolean | Indica que o eixo horizontal cresce para a esquerda, como na matriz clássica de crescimento e participação. Os dados e seu significado permanecem os mesmos. |
| `xSplit` | number | Ponto em que uma linha divisória cruza o eixo horizontal, na escala numérica do próprio eixo. |
| `y` | integer or number or string | Posição ou componente do deslocamento no eixo vertical. Use o nome de um nível ou, se a representação for em escala, um número. |
| `yAxis` | object | Eixo vertical. |
| `zones` | array | Faixas identificadas pelo nome e sombreadas ao longo de uma escala numérica. |
| `zone` | object | Única faixa indicada como adequada em uma escala numérica, sem valores baixos ou altos demais, com seu rótulo e os limites `start` e `end`. |
| `ySplit` | number | Ponto em que uma linha divisória cruza o eixo vertical, na escala numérica do próprio eixo. |
| `lowerQuartile` | number | Percentil 25 informado de uma distribuição. |
| `median` | number | Valor central informado de uma distribuição. |
| `upperQuartile` | number | Percentil 75 informado de uma distribuição. |
| `upperMultiple` | number | Maior valor informado de um intervalo de estimativas em um marco, como múltiplo do valor final ou de referência. |
| `lowerMultiple` | number | Menor valor informado de um intervalo de estimativas em um marco, como múltiplo do valor final ou de referência. |
| `estimateMultiple` | number | Estimativa informada em um marco, como múltiplo do valor final ou de referência. |
| `conditions` | array | Nomes ordenados das condições booleanas. |
| `rules` | array | Casos de decisão sem sobreposição, cada um com testes e uma ação informada. |
| `tests` | array | Um requisito por condição booleana, na ordem das condições. Use `yes` para sim, `no` para não ou `any` para qualquer um dos dois. |
| `sources` | array | Nomes ordenados das origens dos fluxos medidos. |
| `destinations` | array | Nomes ordenados dos destinos dos fluxos medidos. |
| `year` | string | Ano de um registro. |
| `roles` | array | Funções de responsabilidade identificadas pelo nome em uma matriz RACI. |
| `assignments` | array | Letras de responsabilidade na ordem declarada das funções ou saídas booleanas atribuídas a combinações exatas de bits de entrada. |
| `operator` | string | Operação informada de uma porta lógica ou forma como um nó da árvore de fatores combina seus fatores. O nó pode multiplicar (`times`), somar (`plus`), subtrair (`minus`) ou dividir (`divide`). Para um nó folha, o valor obrigatório é `none`. |
| `outputLabel` | string | Nome da saída calculada de uma porta lógica. |
| `axes` | array | Dimensões numéricas em ordem com suas escalas informadas. |
| `driving` | array | Forças informadas que favorecem uma mudança proposta. |
| `restraining` | array | Forças informadas que se opõem a uma mudança proposta. |
| `drivingLabel` | string | Cabeçalho do lado das forças que favorecem uma mudança proposta. |
| `restrainingLabel` | string | Cabeçalho do lado das forças que se opõem a uma mudança proposta. |
| `strength` | integer | Intensidade de uma força ou relação informada como número inteiro em uma escala ordinal declarada. |
| `strengthLevels` | array | Nomes dos níveis ordinais de intensidade, do mais fraco ao mais forte. |
| `placed` | boolean | Indica se uma parte informada de um todo está no lugar ou falta. |
| `placedLabel` | string | Nome do estado das partes que estão no lugar, exibido na legenda. |
| `missingLabel` | string | Nome do estado das partes que faltam, exibido na legenda. |
| `placedCount` | integer | Número inteiro informado de itens de um grupo que estão no lugar. |
| `missingCount` | integer | Número inteiro informado de itens de um grupo que ainda faltam. |
| `missed` | integer | Número inteiro informado de itens de um grupo que ficaram de fora no encerramento do prazo. |
| `missedLabel` | string | Nome do estado dos itens que ficaram de fora no encerramento do prazo, como “Perdeu o barco”. |
| `shipped` | integer | Número inteiro informado de itens de um grupo incluídos dentro do prazo. |
| `shippedLabel` | string | Nome do estado dos itens incluídos dentro do prazo, como “Entrou na versão”. |
| `doneLabel` | string | Nome do estado das etapas concluídas, exibido na legenda. |
| `pendingLabel` | string | Nome do estado das etapas ainda em aberto, exibido na legenda. |
| `currentMember` | string | Nome exato do integrante informado cuja vez chegou no rodízio. |
| `availableLabel` | string | Nome do estado dos integrantes disponíveis para assumir a vez no rodízio, exibido na legenda. |
| `awayLabel` | string | Nome do estado dos integrantes ausentes na sua vez no rodízio, exibido na legenda. |
| `threat` | string | Perigo informado que avança contra uma série de defesas. |
| `loss` | string | Dano informado que ocorre quando um perigo atravessa todas as defesas. |
| `lostLabel` | string | Cabeçalho das unidades que o funil perde entre as etapas e que ficam reunidas em um só lugar, como “Filtrados” ou “Não contratados”. |
| `lossAmount` | number | Perda monetária ou comparável informada para um único evento. |
| `hazard` | object | Fonte de dano potencial informada em uma análise de risco do tipo gravata-borboleta (bow-tie). |
| `topEvent` | object | Perda de controle informada sobre um perigo, considerada separadamente de suas possíveis consequências. |
| `consequences` | array | Possíveis resultados informados de um evento de perda de controle. |
| `barriers` | array | Controles de prevenção ou recuperação atribuídos a caminhos específicos de causas ou consequências. |
| `path` | string | Identificador exato do caminho de causas ou consequências ao qual uma barreira pertence. |
| `times` | array | Limites de tempo informados em ordem estritamente crescente. Cada par de limites adjacentes delimita um intervalo de observação do sinal. |
| `trajectories` | array | Percursos completos das coortes por todas as etapas nomeadas, preservando a sequência exata dos nós a que pertencem e a contagem ao longo de todo o percurso. |
| `vectors` | array | Componentes cartesianas com sinal de uma mesma grandeza, identificadas pelo nome e desenhadas na mesma escala euclidiana. |
| `flows` | array | Transferências de material informadas entre estoques de acumulação e limites explícitos do modelo, cada uma identificada por sua válvula de controle de vazão. |
| `polarity` | string | Influência causal positiva (`positive`) ou negativa (`negative`). Quando a origem muda e as outras influências permanecem constantes, o destino muda no mesmo sentido ou no sentido oposto, respectivamente. |
| `windowSize` | integer | Número informado de observações consecutivas usadas em um cálculo retrospectivo. |
| `window` | string | Escopo ou janela de tempo de observação comum informado para as trocas medidas entre pares. |
| `windowDays` | integer | Duração em dias inteiros da janela de tempo à qual se aplica uma meta ou margem permitida. |
| `terminals` | array | Terminais elétricos de uma rede de resistores identificados pelo nome. |
| `triangles` | array | Triângulos de uma malha, cada um definido por três referências exatas a nós. |
| `resistors` | array | Componentes de resistência positiva identificados e suas funções declaradas entre as aceitas pela rede. |
| `focalLength` | integer or number | Distância focal ou distância ao plano de projeção em um modelo óptico ideal declarado, na unidade espacial comum. |
| `objectDistance` | number | Distância informada do objeto ao plano óptico de uma lente delgada ideal. |
| `objectHeight` | number | Altura do objeto acima do eixo óptico, na unidade espacial comum do modelo da lente. |
| `exons` | array | Intervalos genômicos dos éxons ou referências exatas e ordenadas de um transcrito a esses intervalos. |
| `transcripts` | array | Isoformas completas informadas com a sequência exata dos éxons que compõem cada uma. |
| `strand` | string | Sentido informado da transcrição genômica, positivo (`plus`) ou negativo (`minus`), em uma convenção de coordenadas declarada explicitamente. |
| `pressure` | integer or number | Pressão informada de um estado termodinâmico. |
| `pressureUnit` | string | Unidade exata declarada para a pressão do estado. |
| `volume` | integer or number | Volume físico informado. |
| `volumeUnit` | string | Unidade exata declarada para o volume físico. |
| `compressionRatio` | integer or number | Razão informada entre o volume inicial e o volume final do gás durante a compressão. |
| `heatPressureRatio` | integer or number | Razão informada entre a pressão final e a inicial em uma adição de calor a volume constante, conforme declarado. |
| `policies` | array | Trechos informados de políticas alternativas para um processo. |
| `activity` | object | Única tarefa ativa informada. |
| `completion` | object | Tarefa informada que vem a seguir no fluxo normal. |
| `handler` | object | Tarefa condicional informada para tratar um evento. |
| `cancelActivity` | boolean | Indica se um evento declarado encerra a atividade à qual está vinculado. |
| `pallet` | object | Área retangular útil de apoio informada. |
| `cartons` | array | Embalagens retangulares identificadas em uma única camada, com dimensões originais, posição no plano e orientação. |
| `parameter` | number | Parâmetro adimensional informado para a construção declarada de uma curva. |
| `samplingRate` | integer or number | Número uniforme de amostras informado por unidade de tempo. |
| `frequency` | integer or number | Número de ciclos informado por unidade de tempo. |
| `signals` | array | Modelos analíticos de sinais identificados. |
| `density` | integer or number | Massa por unidade de volume informada para um material homogêneo declarado. |
| `densityUnit` | string | Unidade exata declarada de massa por volume. |
| `baseline` | integer or number | Distância informada entre os centros ópticos das câmeras em um modelo estereoscópico declarado. |
| `backlog` | object | Etapa em que os itens aguardam antes de uma restrição, com seu rótulo e o número inteiro de itens em espera. |
| `constraint` | object | Restrição pela qual uma fila passa, com seu rótulo e sua capacidade por unidade de tempo declarada. |
| `passed` | object | Etapa à qual os itens chegam após uma restrição, com seu rótulo e o número inteiro de itens que já passaram. |
| `closed` | boolean | Indica se o canal informado está sem passagem no momento e, por isso, não tem taxa. |
| `tubes` | array | Recipientes de um mesmo suporte, cada um preenchido até o valor informado em relação à sua própria meta. |
| `concluded` | boolean | Indica se um estudo ou programa informado já terminou ou continua em andamento. |
| `concludedLabel` | string | Nome do estado de conclusão nos termos da solicitação, fornecido quando ao menos um item está concluído. |
| `controls` | array | Medidas de proteção identificadas pelo nome que sustentam uma mesma entidade, cada uma com a indicação de estar intacta ou rompida. |

## Opções

| Nome | Tipo | Significado |
| --- | --- | --- |
| `accent` | color | Cor de destaque única, definida pelo tema. |
| `accents` | colors | Uma cor de destaque por lado ou série, definida pelo tema. |
| `alignment` | choice | Opção compartilhada de alinhamento do texto. |
| `avatarShape` | choice | Opção compartilhada de formato do avatar. |
| `borderWeight` | choice | Opção compartilhada de espessura da borda dos cartões. |
| `cardFill` | choice | Opção compartilhada de preenchimento dos cartões. |
| `cardShape` | choice | Opção compartilhada de raio dos cantos dos cartões. |
| `colors` | choice | Opção compartilhada de usar uma única cor de destaque ou uma cor por item. |
| `columns` | number | Opção compartilhada de número de colunas da grade. |
| `finish` | choice | Opção compartilhada de material. |
| `iconPaint` | choice | Opção compartilhada de preenchimento dos ícones. |
| `iconShape` | choice | Opção compartilhada de formato do selo do ícone. |
| `iconShell` | boolean | Opção compartilhada de incluir uma base branca ao redor do selo do ícone. |
| `iconSize` | choice | Opção compartilhada de tamanho do selo do ícone. |
| `lineStyle` | choice | Opção compartilhada de padrão de tracejado dos conectores. |
| `lineWeight` | choice | Opção compartilhada de espessura da linha. |
| `markerKind` | choice | Opção compartilhada que define o tipo de marcador usado nos marcos. |
| `markerSize` | choice | Opção compartilhada que define o tamanho dos marcadores usados nos marcos. |
| `palette` | colors | Opção compartilhada de paleta de cores do estilo. |
| `shadow` | choice | Opção compartilhada de sombra dos cartões. |
| `spacing` | choice | Opção compartilhada de espaçamento. |
| `totals` | boolean | Indica se os totais calculados são exibidos. |
| `typography` | choice | Opção compartilhada de escala tipográfica. |
