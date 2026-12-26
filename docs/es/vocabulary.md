# Vocabulario de campos y opciones

[Guía en español](../es.md) · [Cómo contribuir](./contributing.md) · [English](../vocabulary.md)

Este vocabulario define los nombres de los campos de contenido y las opciones de las plantillas estables. El modelo los lee en cada esquema de respuesta. El código y quienes revisan las plantillas usan esos nombres en cientos de diseños, así que cada concepto recibe el mismo nombre en todos ellos.

La función `designVocabularyIssues` lee las tablas del [vocabulario original en inglés](../vocabulary.md), que sirve de referencia para las claves y los tipos. El comprobador que ejecuta `npm run check` rechaza cualquier plantilla que use un nombre que no figure allí, asigne otro tipo a un nombre registrado o cambie algo más que la etiqueta y el valor predeterminado de una opción compartida. En esta traducción se conservan las claves, los tipos y los valores que admite el esquema. La [guía de contribución](./contributing.md) explica cómo crear y comprobar una plantilla.

## Reglas

- Asigna un solo significado a cada nombre. Un nombre admite más de un tipo únicamente cuando cambia la forma de representar el mismo concepto. Por ejemplo, `value` es un número si se dibuja a escala y un texto si se muestra tal como se escribió.
- Antes de añadir un nombre, busca en las tablas si ya existe uno para ese concepto. Si ninguno sirve, añade el nombre, el tipo y el significado en el mismo cambio que incorpora la plantilla que lo necesita.
- Elige el campo de encabezado según su función.
  - `title` encabeza una tarjeta, un bloque o el diagrama completo.
  - `name` identifica por su nombre a una entidad independiente, como una persona, un plan, una opción, un conjunto, un carril o un grupo.
  - `label` es el texto breve de un elemento gráfico distinto de una tarjeta, como un nodo, una conexión, una barra, un sector, un evento, una cifra destacada o un eje.
- El texto secundario bajo cualquiera de estos encabezados se llama `description`, sea cual sea su extensión. El límite y las instrucciones del campo indican cuánto puede ocupar. Las frases breves de apoyo que se enumeran bajo un elemento se llaman `points`.
- El nombre debe indicar la función estructural del campo. Por ejemplo, usa `branches` y `tag` cuando el tema concreto del ejemplo sugiera `audiences` y `channel`. Reserva los nombres temáticos para las plantillas cuya identidad dependa de ese tema, como los bloques de un marco de análisis concreto o las expresiones recomendadas y desaconsejadas.
- Una colección lleva el nombre en plural de lo que contiene (`steps`, `nodes`, `stages`). En una pareja de funciones, usa el nombre de cada una (`pros` y `cons`, `dos` y `donts`). El encabezado de una función o columna sigue la forma `<role>Label` (`prosLabel`, `statusLabel`).
- Usa `start` y `end` para los extremos de un intervalo. Usa `from` y `to` para los extremos de una conexión, con los valores de `id` de los nodos.
- Usa `kind` para elegir una variante de un conjunto fijo y `tone` para indicar un color con significado propio. El texto de un estado va en `status` y su color en `tone`.
- Incorpora las opciones comunes de estilo mediante el operador de propagación (`...`) sin modificar `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`, `GRID_STYLE_OPTIONS` ni `PERSON_STYLE_OPTIONS`. Una plantilla solo puede cambiar la etiqueta para aclarar qué controla la opción (por ejemplo, «Marcadores de los subelementos») y el valor predeterminado si lo exige la composición (por ejemplo, un camino sinuoso en una hoja de ruta se distingue mejor con una línea discontinua). Las opciones que no pertenecen a ningún conjunto compartido figuran en la sección [Opciones](#opciones).

## Campos de contenido

| Nombre | Tipo | Significado |
| --- | --- | --- |
| `ab` | string | Etiqueta de la intersección del primer conjunto y el segundo. |
| `aboveLabel` | string | Significado de una marca por encima de la línea de referencia indicada, tal como aparece en la leyenda, por ejemplo, «Con pérdidas». |
| `absoluteColumn` | boolean | Indica si se conserva la coordenada de columna indicada al copiar una fórmula. |
| `absoluteRow` | boolean | Indica si se conserva la coordenada de fila indicada al copiar una fórmula. |
| `acceptanceNumber` | integer | Número máximo de defectos observados que admite la regla de muestreo de aceptación indicada. |
| `ac` | string | Etiqueta de la intersección del primer conjunto y el tercero. |
| `accessSide` | string | Lado de la superficie ocupada, orientado respecto a la pared, desde el que se extiende la zona de servicio. |
| `accurateWithin` | number | Distancia máxima entre el centro y el promedio de los errores de un grupo para que este se considere exacto, en la unidad común. |
| `acquisitionCost` | number | Desembolso por adquirir una cohorte, calculado sobre la misma base que su margen de contribución posterior. |
| `active` | array | Tamaños de los elementos en curso de un grupo, en el orden en que se iniciaron, con una marca por elemento. |
| `activeCount` | integer | Número entero de unidades en uso de un grupo, sin superar su `capacity`. |
| `actualCost` | number | Gasto acumulado hasta la fecha del informe. |
| `actualCount` | integer | Cantidad entera alcanzada, medida con el mismo criterio que la prevista. |
| `added` | integer | Cantidad entera de trabajo añadido al alcance de un proyecto durante un período, que se compara con el trabajo terminado en ese período. |
| `adoptionPercent` | number | Porcentaje de usuarios o cuentas previstos que usan una función. El valor 1 representa el 1 %. Si se omite, la función aún no está disponible. |
| `actualMass` | number | Masa medida de un paquete o bulto. |
| `ad` | string | Etiqueta de la intersección del primer conjunto y el cuarto. |
| `accounts` | array | Cuentas contables identificadas que intervienen en un conjunto completo y finito de apuntes. |
| `accountId` | string | Referencia exacta a la cuenta contable en la que se registra un apunte. |
| `action` | string | Acción que realiza la persona en una etapa del recorrido. |
| `actors` | array | Personas o clientes que usan el sistema en un diagrama de contexto. |
| `adapterVersion` | string | Referencia exacta a la versión del adaptador en una combinación de versiones compatibles entre sí. |
| `adapterVersions` | array | Conjunto completo de etiquetas del eje de versiones del adaptador. |
| `addressableCount` | integer | Número de registros del subconjunto sobre el que se puede actuar según la clasificación indicada. |
| `ageIndex` | integer | Período de desarrollo dentro de una cohorte de origen, contado a partir de 1. |
| `ageMonths` | integer | Meses completos que lleva un elemento en existencia o pendiente de resolución. |
| `ages` | array | Días completos que lleva en curso cada elemento activo, con una marca por elemento y en el orden de la solicitud. |
| `agents` | array | Partes identificadas cuyas preferencias sobre los recursos se describen mediante el modelo indicado. |
| `ageRange` | object | Intervalo de edades exactas seleccionado en el eje de edad común. |
| `after` | object or string or number | Parte de una comparación que muestra el estado posterior, o valor posterior de una fila. Es un número si se dibuja a escala. |
| `afterLabel` | string | Nombre de la situación posterior en la leyenda de un gráfico de antes y después. |
| `aisle` | integer | Número de pasillo de almacén, contado a partir de 1. |
| `aisleClearance` | integer | Distancia desde el frente del cajón cerrado hasta el plano que limita el espacio libre, medida en la dirección de apertura. |
| `aisles` | integer | Número de pasillos de almacenamiento paralelos. |
| `aisleSpacing` | number | Distancia en metros entre los ejes centrales de dos pasillos contiguos. |
| `alignedLabel` | string | Significado de una marca alineada en la leyenda, por ejemplo, «Alineado» en el idioma de la solicitud. |
| `aliveThrough` | integer | Último año indicado en el que consta que la persona estaba viva, cuando no se especifica el año de fallecimiento. |
| `allocations` | array | Porciones identificadas de un conjunto completo de recursos, asignadas a las partes o a iniciativas agrupadas. |
| `alternatePath` | array | Puntos de paso exactos, en orden, de la ruta alternativa entre los extremos comunes a las rutas. |
| `alternatives` | array | Secuencias ordenadas y mutuamente excluyentes de referencias exactas a símbolos en una cláusula de la gramática indicada. |
| `angleUnit` | string | Unidad de una magnitud angular. |
| `annualDemand` | number | Unidades de inventario que se prevé consumir en un año. |
| `answer` | string | Respuesta que figura en la conexión de entrada a un nodo del árbol de decisión. |
| `answerSeconds` | number | Tiempo máximo de espera fijado como objetivo para atender un contacto, en segundos. |
| `appliedLoads` | array | Cargas con sus posiciones o superficies de aplicación exactas en el modelo estático indicado. |
| `area` | number | Superficie de una planta o un conjunto de oficinas, en la unidad espacial común. |
| `arrival` | integer or number | Instante de llegada de un registro en una escala temporal común. |
| `arrivalRate` | integer or number | Cantidad de trabajo que llega por unidad de tiempo indicada en un modelo de colas. |
| `arrivals` | array | Horas de llegada de los registros de un carril, referidas a un mismo reloj y día. |
| `aspect` | string | Aspecto que se compara en una fila de antes y después. |
| `artboard` | object | Límites del área plana de trabajo definida para una ilustración. |
| `assemblies` | array | Subconjuntos identificados y número de copias de cada uno que se necesitan para montar un producto terminado. |
| `assemblyId` | string | Referencia exacta a un conjunto o subconjunto indicado. |
| `assessments` | array | Evaluaciones de aptitud o preparación, una por cada pareja de puesto y candidato. |
| `asset` | object | Gráfico original identificado y sus dimensiones geométricas. |
| `assets` | array | Activos financieros disponibles para una cartera con un horizonte temporal común. |
| `assignedSeats` | integer | Puestos de trabajo asignados a un equipo dentro de un bloque de escritorios. |
| `asOf` | string | Hora en que se registró el estado, en formato de 24 horas `HH:MM`. |
| `attributes` | array | Atributos que se usan para comparar las opciones. |
| `atoms` | array | Átomos identificados de un modelo de Lewis finito. |
| `atRiskLabel` | string | Texto de la leyenda para las piezas que corren peligro por apoyarse en otra frágil, por ejemplo, «Cae con ella». |
| `atRiskTimes` | array | Instantes en orden estrictamente creciente a partir de 0 que marcan el eje temporal de una curva de supervivencia. En cada uno se tabula el número calculado de casos en riesgo. |
| `audience` | string | Personas a las que se dirige un plan o el servicio representado. |
| `averageAssets` | number | Promedio del activo total durante el período del informe. |
| `averageEquity` | number | Patrimonio neto medio durante el período del informe, con el mismo criterio de atribución a los propietarios que el beneficio neto. |
| `axis` | object | Único eje con nombre de un espectro, con su etiqueta y sus extremos inferior y superior. |
| `averageLabel` | string | Encabezado de la fila o marca que muestra un promedio calculado. |
| `backLabel` | string | Nombre de la fila trasera de una distribución en dos filas, reservada para los elementos que se han pospuesto deliberadamente, por ejemplo, «Para más adelante». |
| `backstage` | string | Actividad del servicio que el cliente no ve en una etapa del recorrido. |
| `ballots` | array | Papeletas distintas con las preferencias en orden y el recuento indicado para cada una. |
| `bands` | array | Tramos de una cantidad cuyo precio depende del consumo. |
| `bandwidth` | number or integer | Semianchura del soporte de suavizado en el modelo de densidad indicado, en la unidad del eje de observaciones. |
| `bankTransactions` | array | Movimientos del extracto bancario con sus grupos de conciliación cuando se conocen explícitamente. |
| `bars` | array | Barras de un gráfico de barras o columnas. |
| `base` | number | Resultado del escenario base respecto al que se miden las variaciones del análisis de sensibilidad. |
| `baseCharge` | integer | Cargo monetario fijo que corresponde pagar antes de aplicar los tramos progresivos de consumo. |
| `baseLabel` | string | Encabezado del caso de referencia de un análisis de sensibilidad, por ejemplo, «Escenario base». |
| `baselineCount` | integer | Número de mediciones iniciales que se usan para estimar los límites de referencia del proceso. |
| `basket` | string | Identificador exacto de la cesta en la que se registró una compra. |
| `baskets` | array | Cestas o recibos con nombre que agrupan productos comprados juntos. |
| `bay` | integer | Número de posición de recogida, contado a partir de 1 desde el pasillo transversal delantero. |
| `bays` | integer | Número de puestos de trabajo o ubicaciones de almacenamiento que se repiten a lo largo de un bloque o pasillo. |
| `baySpacing` | number | Distancia en metros entre dos posiciones de recogida consecutivas. |
| `benefit` | integer | Beneficio en unidades enteras que aporta un proyecto seleccionado y que se suma al de los demás. |
| `benefitUnit` | string | Unidad común en que se suman los beneficios de los proyectos. |
| `better` | string | Sentido favorable de la métrica, según convenga un valor mayor (`higher`) o menor (`lower`). |
| `ball` | object | Posición del balón que sirve de referencia en dirección a la portería en la instantánea del campo indicada. |
| `basis` | string | Indica si los valores del gráfico son cantidades o porcentajes de un mismo total. |
| `bearing` | integer | Ángulo de procedencia del viento, medido en grados en sentido horario en el plano norte-este indicado. En calma se especifica `null`. |
| `bids` | array | Órdenes identificadas con precio y cantidad en un libro de órdenes para una asignación. |
| `billedQuantity` | integer | Número entero de unidades cobradas en una línea de factura cotejada. |
| `billedUnitPrice` | number | Precio cobrado por unidad en una línea de factura cotejada. |
| `bleed` | number | Sangrado de la ilustración por cada lado más allá del corte final. |
| `bonds` | array | Enlaces identificados entre átomos concretos del modelo finito indicado. |
| `boats` | array | Elementos representados como barcos amarrados que flotan sobre un nivel de referencia común. La posición de cada barco respecto a ese nivel depende de su valor. |
| `both` | integer | Población que pertenece a ambos conjuntos en una instantánea de dos conjuntos. |
| `backgroundTint` | integer or number | Componente de fondo de una de las tintas de impresión especificadas. |
| `bc` | string | Etiqueta de la intersección del segundo conjunto y el tercero. |
| `before` | object or string or number | Parte de una comparación que muestra el estado anterior, o valor anterior de una fila. Es un número si se dibuja a escala. |
| `beforeLabel` | string | Nombre de la situación anterior en la leyenda de un gráfico de antes y después. |
| `belowLabel` | string | Significado de una marca situada a la altura de la línea de referencia o por debajo de ella, tal como aparece en la leyenda, por ejemplo, «Rentable a este precio». |
| `bestFor` | string | Situación en la que conviene elegir una opción. |
| `billingMode` | string | Forma de facturar los tramos de consumo. |
| `birthAssignment` | string | Asignación de sexo al nacer indicada de forma explícita, incluida la declaración de que no se hizo ninguna asignación. |
| `birthYear` | integer | Año de nacimiento de una persona según el calendario gregoriano. |
| `bins` | array | Intervalos numéricos con el número de observaciones de cada uno. |
| `binWidth` | integer | Amplitud de cada intervalo en una distribución agrupada en intervalos iguales. |
| `booked` | number | Importe de los contratos cerrados en la moneda y el período del informe. |
| `bottomHeight` | integer | Altura a la que se sitúa el borde inferior de una pantalla vertical. |
| `breakdown` | array | Subdivisiones de una parte del total que se muestra desglosada. Su suma debe coincidir exactamente con esa parte. |
| `breakdownOf` | string | Etiqueta exacta de la parte del total que se subdivide en el desglose. |
| `breakers` | array | Circuitos de un cuadro de interruptores automáticos en orden numérico. Para cada uno se indica la carga respecto a su propia capacidad y si se disparó el interruptor. |
| `bits` | string | Combinación exacta de bits de entrada según el orden establecido de las variables booleanas. |
| `block` | string | Bloque fijo del lienzo que ocupa una entrada. |
| `blockers` | array | Obstáculos que forman una barrera. Cada uno se dibuja como una hilada del muro, de abajo arriba. |
| `blockersLabel` | string | Nombre de la barrera que forman los obstáculos, que se usa como encabezado del conjunto. |
| `blocks` | array | Bloques etiquetados de un lienzo, cada uno con sus puntos, o elementos fijos de un marco de análisis concreto. |
| `boardSize` | integer | Número de intersecciones en cada eje de un tablero finito completo. |
| `borderWidth` | integer or number | Grosor del borde del gráfico original, en la unidad de su sistema de coordenadas. |
| `bottomLeft` | string | Etiqueta del cuadrante inferior izquierdo. |
| `bottomRight` | string | Etiqueta del cuadrante inferior derecho. |
| `bottom` | integer or number | Distancia hacia dentro desde el límite inferior del original, en la unidad de coordenadas indicada. |
| `boundary` | object | Grupo exterior que contiene todos los demás grupos. |
| `boxes` | array | Superficies que ocupan las cajas opacas en las posiciones dadas, con la jerarquía exacta de contextos y los niveles de apilamiento originales. |
| `branches` | array | Ramas que parten de un tema central. |
| `branchLabel` | string | Encabezado de los nombres de las ramas. |
| `budget` | integer or number | Límite de gasto para un conjunto, una oferta admisible o un registro de compromisos, en la unidad de importe indicada. |
| `buffers` | array | Márgenes de seguridad, cada uno con el margen disponible y la exposición que lo reduce, expresados en una unidad común. |
| `buffer` | integer | Reserva de contingencia de un plan o despliegue, en unidades enteras. |
| `bufferUsed` | integer | Unidades enteras de la reserva de contingencia consumidas hasta un punto de control. |
| `buckets` | array | Niveles con capacidad limitada que se llenan a partir de una sola cantidad y en estricto orden de prioridad. Cada nivel recibe hasta su capacidad antes de pasar el excedente al siguiente. |
| `cabinetDepth` | integer | Distancia desde el fondo del mueble hasta el frente cerrado, medida a lo largo del eje de desplazamiento del cajón. |
| `calendars` | array | Calendarios identificados con los días exactos de la semana que normalmente se contabilizan. |
| `callouts` | array | Etiquetas que señalan partes del objeto representado. |
| `candidateLabel` | string | Encabezado de la columna de candidatos. |
| `candidates` | array | Opciones de una decisión que se puntúan o se ordenan por preferencia. |
| `candidateStarts` | array | Dos posiciones iniciales con etiqueta para la tarea que se puede desplazar en una comparación. |
| `capitalCall` | number | Capital que los inversores aportaron al fondo durante el período indicado. |
| `cards` | array | Tarjetas que componen el diseño. |
| `capacity` | integer or number | Cantidad de un recurso expresamente disponible, medida con el mismo criterio que los compromisos. |
| `capacityLabel` | string | Encabezado que identifica la cantidad disponible del recurso indicada de forma explícita. |
| `cars` | array | Cabinas o grupos de ascensores con nombre y las plantas exactas a las que dan servicio. |
| `cartonLength` | number | Largo de la base de la caja en la dirección longitudinal del palé. |
| `cartonWidth` | number | Ancho de la base de la caja en la dirección transversal del palé. |
| `cashFlows` | array | Cobros o pagos con fecha atribuidos a proyectos de inversión. |
| `cashReceived` | number | Efectivo cobrado durante el período por el contrato indicado o por el conjunto completo de liquidaciones registradas. |
| `caught` | integer | Número entero de unidades que detuvo una red de seguridad, un control o una política, junto a las que pasaron por sus huecos. |
| `ceiling` | number | Límite de la respuesta prevista por el modelo para un canal que se satura. |
| `censored` | integer | Sujetos cuya observación termina a la edad indicada sin que se haya observado el evento. |
| `centerSeats` | integer | Número de asientos del bloque central de una fila. |
| `challenges` | array | Objeciones vinculadas a argumentos de apoyo concretos y las respuestas a esas objeciones. |
| `changeLabel` | string | Encabezado de la variación calculada respecto al período anterior, por ejemplo, «Respecto a julio». |
| `channels` | array | Canales de medios con nombre, gasto y parámetros del modelo de respuesta. |
| `cheap` | number | Proporción de encuestados que consideran bajo un precio determinado, incluidos quienes lo consideran demasiado bajo. |
| `checkpoints` | array | Puntos de control registrados, como copias de recuperación, observaciones del estado con fecha o intervalos de previsión fechados. |
| `choice` | string | Alternativa de decisión a la que corresponde un resultado. |
| `choices` | array | Alternativas categóricas que corresponden a dimensiones concretas con nombre. |
| `claim` | string | Proposición central que examina el diagrama de argumentación. |
| `claims` | array | Siniestros independientes evaluados con una misma regla por evento. |
| `classes` | array | Clases de entradas con nombre y valor nominal. |
| `clientVersion` | string | Referencia exacta a la versión del cliente en una combinación de versiones compatibles entre sí. |
| `clientVersions` | array | Conjunto completo de etiquetas del eje de versiones del cliente. |
| `cliffMonths` | integer | Meses de servicio que deben transcurrir antes de que se consoliden los primeros derechos. |
| `closePrice` | number | Precio de cierre de una sesión observada. |
| `closures` | array | Fechas excepcionales en las que se suspende el trabajo habitual previsto en el calendario. |
| `cohort` | string | Cohorte exacta a la que pertenece una observación. |
| `color` | string | Color físico de un material o ingrediente en una vista en corte, expresado como literal hexadecimal de seis dígitos. |
| `combinations` | array | Selecciones con nombre que contienen exactamente una de las opciones indicadas por cada dimensión categórica. |
| `completed` | integer | Cantidad entera de trabajo terminado en un período que se resta del trabajo pendiente. |
| `commissionPercent` | number | Comisión marginal de ventas como porcentaje del importe de las operaciones cerradas que se atribuyen a un tramo. |
| `commitments` | array | Necesidades de recursos previstas, que pueden dejar capacidad libre o superar la disponible. |
| `compartments` | array | Divisiones iguales de tamaño fijo de un recipiente, en el orden indicado. La cantidad de cada división se representa mediante unidades que se pueden contar. |
| `capInsets` | object | Márgenes interiores en las coordenadas del original que delimitan las esquinas fijas y una franja central extensible en cada eje. |
| `categories` | array | Etiquetas ordenadas del eje de categorías de un gráfico o ramas que agrupan causas. |
| `category` | string | Categoría que figura sobre el título de una tarjeta o referencia exacta a la categoría de una causa contabilizada. |
| `cells` | array | Celdas de una cuadrícula, situadas según `row` y `column`. |
| `children` | array | Relaciones de pertenencia de los hijos a sus grupos, en el orden original. |
| `chromosomes` | array | Registros identificados de cromosomas homólogos con centrómero en un complemento cromosómico completo de ejemplo. |
| `clauses` | array | Cláusulas ordenadas de una gramática de símbolos que conservan las secuencias alternativas y los límites de repetición de cada una. |
| `classLabels` | object | Traducciones opcionales de todas las clases fijas de un gráfico de clasificación. |
| `cliffLabel` | string | Encabezado del límite en el que un estado ordenado puede pasar bruscamente al desorden, por ejemplo, «Precipicio de la complacencia». |
| `causes` | array | Causas de un análisis de causa y efecto, agrupadas por categoría o con la ruta exacta que conduce a un suceso de pérdida de control. |
| `center` | string | Etiqueta que se dibuja en el centro de un anillo, una intersección o un panel de cambio propuesto. |
| `cd` | string | Etiqueta de la intersección del tercer conjunto y el cuarto. |
| `centerLabel` | string | Encabezado que indica qué representa `center`, por ejemplo, un objetivo común. |
| `championLabel` | string | Encabezado que da nombre al título del ganador de un cuadro de eliminatorias, por ejemplo, «Campeón». |
| `change` | string | Variación indicada de una métrica, tal como se escribió. |
| `changeovers` | array | Tiempos de preparación para pasar de un estado operativo concreto a otro, según el sentido de la transición. |
| `changes` | array | Filas de una comparación de antes y después. |
| `attacks` | array | Ataques musicales ordenados, con la duración de cada uno en la unidad de pulso indicada. |
| `barres` | array | Cejillas en las que un solo dedo pisa las cuerdas indicadas del instrumento en un mismo traste. |
| `baseId` | string | Cara exacta de partida que fija la orientación del plegado del poliedro. |
| `characteristics` | array | Características técnicas cuyas relaciones y correlaciones por pares se muestran. |
| `characteristicId` | string | Referencia exacta a una de las características técnicas indicadas. |
| `characteristicIds` | array | Referencias exactas a las dos características técnicas de un par de correlación en el que el orden es indiferente. |
| `check` | object | Decisión a la que vuelve el flujo de reintentos. |
| `checked` | boolean | Indica si se ha terminado una tarea. |
| `chasm` | string | Nota sobre la brecha entre los primeros usuarios y la mayoría temprana de una curva de adopción. |
| `chip` | string | Texto breve de la insignia de un paso. |
| `chipKind` | string | Tipo de contenido de la insignia de un paso. |
| `code` | string | Código breve de una marca, formado por una letra o un dígito que identifica una entrada de `codes`. |
| `codes` | array | Leyenda de una cuadrícula codificada, con cada código y su significado. |
| `cohorts` | array | Grupos que empezaron al mismo tiempo, cada uno con el número inicial de miembros y los que conserva en cada período posterior. |
| `colorants` | array | Conjunto completo de componentes identificados de las tintas de impresión según el modelo de separación indicado. |
| `column` | integer or string | Columna de una celda. Puede ser un índice a partir de 0 o el identificador exacto de la columna, según lo que especifique el contrato. |
| `committed` | number | Importe adicional de las oportunidades de venta comprometidas, sin incluir las operaciones ya cerradas. |
| `comparisonLabel` | string | Nombre visible exacto del grupo o serie de comparación indicado. |
| `comparisonValue` | number | Valor del grupo o serie de comparación en el mismo momento y con el mismo criterio de observación. |
| `componentUses` | array | Cantidad de cada componente necesaria por cada copia de los subconjuntos identificados. |
| `containers` | array | Contenedores identificados con su nivel, pila y destino de descarga. |
| `contracts` | array | Acuerdos comerciales con nombre y fechas de preaviso y renovación. |
| `contribution` | number | Margen de contribución del producto tras deducir los costos variables, en la misma unidad monetaria que los ingresos. |
| `controlCount` | integer | Total de sujetos observados en el grupo de control de un experimento. |
| `controlSuccesses` | integer | Conversiones observadas en el grupo de control de un experimento. |
| `coreRadius` | number | Radio de la superficie exterior del núcleo, debajo de todo el material enrollado. |
| `correlation` | number | Coeficiente de correlación entre los rendimientos de los dos activos indicados. |
| `cost` | integer or number | Inversión necesaria para un proyecto indivisible o importe total comparable de una oferta. |
| `costCells` | array | Conjunto completo de costos observados para las parejas de escenario y opción identificadas de forma explícita. |
| `courses` | array | Pasadas de hilo identificadas en el fragmento de tejido representado, en el orden indicado. |
| `columnAxis` | string | Etiqueta del eje de columnas. |
| `columns` | array | Columnas de una tabla o cuadrícula. |
| `components` | array | Piezas de un conjunto o componentes enumerados dentro de una capa. |
| `coefficients` | array | Coeficientes lineales ordenados que corresponden exactamente a las variables X e Y indicadas. |
| `conclusion` | object | Conclusión extraída de un subconjunto de los nodos indicados, con su etiqueta y los nodos que lo integran en el orden del ciclo. |
| `constraints` | array | Desigualdades lineales con nombre que definen una región factible continua. |
| `contours` | array | Contornos cerrados identificados del objetivo en un modelo espacial definido explícitamente. |
| `cons` | array | Argumentos en contra. |
| `consLabel` | string | Encabezado de los argumentos en contra. |
| `consumers` | array | Nodos que leen datos de un nodo central. |
| `contenderLabel` | string | Encabezado que identifica a quienes compiten por un número fijo de plazas, por ejemplo, «Candidatos» o «SKU». |
| `contenders` | array | Nombres exactos de quienes compiten por un número fijo de plazas (`capacity`). Primero se enumeran aquellos a los que la solicitud asigna una plaza. |
| `continuation` | array | Pasos que se ejecutan tras superar la comprobación de un flujo de reintentos. |
| `condition` | string | Fenotipo cuyo estado observado en cada persona se identifica mediante la leyenda. |
| `consultandId` | string | Referencia exacta a la persona que solicita asesoramiento. |
| `count` | integer | Número de observaciones o miembros de un intervalo, cohorte, combinación de categorías o trayectoria completa. También puede indicar las unidades de una composición completa de cien unidades, las fichas especificadas en un lugar de una red de Petri, los pares de electrones compartidos en un enlace de Lewis o los símbolos consecutivos que consume o emite una operación. |
| `countLabel` | string | Encabezado de los recuentos indicados, por ejemplo, el número inicial de miembros junto a cada fila de cohorte. |
| `counts` | array | Recuentos de observaciones en intervalos consecutivos de igual amplitud de una distribución. |
| `cutoff` | integer | Último instante incluido en el plazo de una expedición concreta, medido como tiempo transcurrido. |
| `days` | number | Días transcurridos en el estado actual. |
| `deadline` | integer | Tiempo máximo transcurrido que admite el modelo indicado para completar todas las tareas obligatorias. |
| `deals` | array | Ventas cerradas en orden cronológico atribuidas al mismo período de comisiones. |
| `defectPercentages` | array | Porcentajes de defectos en la población en una escala de 0 a 100 para una regla de muestreo fija. |
| `deliverySite` | object | Coordenadas y etiqueta del destino final del envío. |
| `demand` | integer | Unidades previstas de demanda individual durante un período de capacidad determinada. |
| `peakDemand` | number | Demanda máxima prevista que debe soportar un recurso, en la misma unidad que su `capacity`. |
| `demandLabel` | string | Encabezado que identifica qué miden los valores máximos de demanda indicados, por ejemplo, «Demanda máxima prevista». |
| `devices` | array | Equipos instalados con su posición en el bastidor y su carga eléctrica. |
| `dimensionUnit` | string | Unidad lineal común para las dimensiones exteriores de los paquetes. |
| `directDistance` | number | Distancia de un origen al punto de recepción por la ruta directa. |
| `dispatches` | array | Salidas con nombre y horas límite referidas a un mismo reloj. |
| `displayDistance` | integer | Posición horizontal de la pantalla en el eje común de la sección. |
| `displayPlane` | object | Ubicaciones y límites verticales de una pantalla en una sección que muestra las líneas de visión. |
| `distance` | integer | Desplazamiento hacia atrás en bytes desde la posición de salida actual en un modelo de decodificación por literales y copias. |
| `densityModel` | string | Modelo matemático de suavizado definido explícitamente, distinto tanto de los valores observados como de la distribución inferida de la población. |
| `correlations` | array | Correlaciones cualitativas entre pares concretos de características técnicas. |
| `coverage` | string | Declaración explícita de si las observaciones están completas y, cuando proceda, de la condición inicial. |
| `crossings` | array | Cruces locales que indican qué hebra pasa por encima de otra y cuál por debajo, en el orden original. |
| `crossoverLabel` | string | Texto que señala el primer período en que el crecimiento calculado alcanza el importe de los depósitos realizados, por ejemplo, «El crecimiento supera las aportaciones». |
| `criteria` | array | Criterios de evaluación de los candidatos u opciones. |
| `critical` | number | Nivel a partir del cual una acumulación se vuelve inestable, en la misma escala que la cantidad acumulada. |
| `currentLabel` | string | Nombre de los valores actuales o evaluados, por ejemplo, el de la marca de nivel actual en la leyenda de una escala de madurez. |
| `currentLevel` | string | Nombre exacto del nivel en el que se ha clasificado un elemento en la evaluación actual. |
| `currentStage` | string | Título exacto de la etapa que se ha alcanzado en un recorrido. |
| `currentMarker` | object | Nivel actual exacto y texto que lo señala. |
| `cta` | string | Texto de la llamada a la acción en un plan de precios. |
| `cycles` | array | Ciclos sucesivos de mejora en orden cronológico, con el período, el nivel alcanzado y la norma que permitió mantenerlo en cada ciclo. |
| `customerNeeds` | array | Necesidades de los clientes con las ponderaciones explícitas de su importancia relativa. |
| `cut` | object | Polígono de corte que atraviesa todas las capas, en el sistema de coordenadas de la hoja tras el último pliegue. |
| `dataType` | string | Tipo de un campo de datos tal como se escribió, por ejemplo, `uuid`, `text` o `timestamp`. |
| `date` | string | Fecha de un suceso tal como se escribió. |
| `dateLabel` | string | Encabezado de la columna de fechas. |
| `delta` | number | Variación de un indicador. |
| `deltaUnit` | string | Unidad de la variación de un indicador. |
| `department` | string | Departamento al que pertenece una persona. |
| `deathYear` | integer | Año de fallecimiento de una persona según el calendario gregoriano. |
| `delay` | string | Magnitud de un retraso tal como se escribió, por ejemplo, «2 sem». |
| `deceased` | boolean | Indicación explícita de si la persona ha fallecido. |
| `departure` | number | Instante de salida de un registro emparejado, en una escala temporal común. |
| `departments` | array | Departamentos a cargo de un mismo responsable. |
| `denominators` | array | Totales que corresponden uno a uno a los numeradores o categorías según su índice. |
| `denominator` | integer | Número total de unidades sobre el que se calcula una proporción exacta. El valor explícito `null` indica que se desconoce el total. |
| `description` | string | Texto secundario situado bajo un título, nombre o etiqueta. |
| `depth` | integer or number | Extensión horizontal de la planta de una habitación o de la base de un mueble a lo largo del segundo eje. |
| `destination` | object | Posición a la que se desplaza una entrada, expresada mediante `x` e `y` en los mismos ejes que su posición actual. |
| `detailLabel` | string | Encabezado del aspecto que cada rama adapta a partir del tema común. |
| `detractorsLabel` | string | Nombre traducido de los detractores en el Net Promoter Score, que dan una puntuación de 0 a 6. |
| `dimensions` | array | Factores categóricos con nombre y las alternativas indicadas para cada uno. |
| `direction` | string | Sentido del cambio de un indicador, que puede subir (`up`), bajar (`down`) o mantenerse (`unchanged`), o dirección en que una corriente se separa de un flujo, hacia arriba (`up`) o hacia abajo (`down`). |
| `downLabel` | string | Nombre de la clase de corrientes que se separan de un flujo hacia abajo. |
| `distanceFromStart` | number | Distancia de una parada a la primera de la línea siguiendo su trazado, en `distanceUnit`. La primera parada tiene distancia 0. |
| `distanceUnit` | string | Unidad común de las distancias de la ruta. |
| `distribution` | number | Importe devuelto en efectivo a los inversores del fondo durante el período. |
| `doLabel` | string | Encabezado de las acciones recomendadas. |
| `dontLabel` | string | Encabezado de las acciones que conviene evitar. |
| `dropLabel` | string | Encabezado de la proporción calculada y redondeada que pierde cada etapa respecto a la anterior, por ejemplo, «Pérdida respecto a la etapa anterior (redondeada)». |
| `donts` | array | Acciones que se deben evitar. |
| `dos` | array | Acciones que se deben realizar. |
| `doors` | array | Casillas numeradas de una cuenta atrás, en orden. Cada una se abre al terminar su tarea. |
| `dropped` | array | Tamaños de los elementos descartados u omitidos de un grupo, con una marca por elemento. |
| `drawerDepth` | integer | Largo del cajón en la dirección de su desplazamiento. |
| `drawerHeight` | integer | Altura vertical del cajón. |
| `drawers` | array | Cajones de un mueble de arriba abajo, uno por categoría, cada uno con un recuento entero. |
| `drawerTravel` | integer | Desplazamiento solicitado del cajón desde la posición de cierre completo. |
| `drawerWidth` | integer | Ancho del cajón perpendicular a su eje de desplazamiento. |
| `drivingForces` | array | Factores cualitativos indicados explícitamente que favorecen un cambio propuesto. |
| `drivers` | array | Fuerzas que hacen girar un volante de inercia. |
| `driverId` | string | Identificador exacto del componente motriz de la transmisión mecánica indicada. |
| `driverLength` | integer | Longitud del contraperno superior, en la unidad espacial indicada. |
| `duration` | integer or number | Tiempo transcurrido durante una actividad, en una unidad común. |
| `durations` | array | Tiempos transcurridos en el mismo orden que las actividades a las que corresponden. |
| `demandRate` | integer or number | Consumo de las existencias del modelo por unidad de tiempo indicada. |
| `deposit` | number | Importe constante que se añade al inicio de cada período a un saldo que genera interés compuesto. |
| `depositLabel` | string | Encabezado que identifica el dinero ingresado en un saldo que genera interés compuesto, por ejemplo, «Tus aportaciones». |
| `depletionLabel` | string | Encabezado del momento calculado en el que se agotará la capacidad al ritmo de consumo actual, por ejemplo, «Se agotan las horas». |
| `durationLabel` | string | Encabezado que indica qué representan las duraciones dibujadas, por ejemplo, «Días de media en cada etapa». |
| `durationUnit` | string | Unidad común exacta en que se expresan los tiempos transcurridos. |
| `earliest` | integer | Tiempo mínimo hasta la finalización en una estimación de tres puntos. |
| `earliestDate` | string | Primera fecha de entrega posible dentro de un intervalo de previsión registrado explícitamente. |
| `elapsed` | integer | Tiempo ya transcurrido desde el inicio de una serie de duraciones consecutivas, en la unidad común de esas duraciones. |
| `earnedValue` | number | Valor presupuestado acumulado del trabajo realizado hasta la fecha del informe. |
| `edgeLabel` | string | Significado de una conexión entre nodos en la leyenda, por ejemplo, «Integrados» o «Cuentas compartidas». |
| `edges` | array | Conexiones entre nodos. |
| `effect` | object | Problema o resultado que explica un análisis de causa y efecto. |
| `effectiveDate` | string | Fecha en la que se hizo efectivo un suceso o cambio registrado. |
| `effectLabel` | string | Nombre breve del resultado observado en un diagrama de causa y efecto con recuentos. |
| `elements` | array | Miembros de un conjunto o de una intersección. |
| `end` | integer or number or string | Extremo final de un intervalo. Puede ser una fecha tal como se escribió, una cota numérica o el índice entero de una posición. |
| `exposure` | number | Presión o demanda que se compara con el margen de seguridad o los límites de un riesgo, expresada en la misma unidad. |
| `exposureLabel` | string | Encabezado que indica qué miden las exposiciones, por ejemplo, «Caída del EBITDA en el escenario adverso». |
| `risks` | array | Riesgos con sus límites de apetito, tolerancia y capacidad y su exposición actual, expresados en una medida común. |
| `appetite` | number | Límite superior del riesgo que una organización acepta deliberadamente, en la misma medida que la exposición. |
| `tolerance` | number | Límite superior de la variación aceptable por encima del apetito de riesgo, en la misma medida que la exposición. |
| `endLabel` | string | Nombre del punto donde terminan las rutas, que se corresponde con `startLabel` en el extremo opuesto. |
| `endMinute` | integer | Minutos transcurridos desde la medianoche local hasta el fin de un horario de trabajo recurrente. |
| `endPercent` | number | Valor final del límite indicado, en puntos porcentuales. El valor 1 representa el 1 %. |
| `energyReference` | string | Referencia común para las coordenadas de energía. |
| `entries` | array | Registros de una lista, cronología, clasificación o escala ordinal con nombre. |
| `entrances` | array | Accesos paralelos por los que pasan las personas. Para cada uno se indican la cola actual, el número de personas que entraron en el intervalo de recuento y si está cerrado. |
| `entities` | array | Entidades de un modelo de datos, cada una dibujada como una caja con la lista de sus campos. |
| `endpoints` | array | Puntos de inicio y fin de una conexión o ruta en el espacio. |
| `entity` | string | `id` de la entidad a la que pertenece un campo. |
| `equipment` | array | Superficies que ocupan los equipos identificados y zonas de servicio que necesitan en la planta indicada. |
| `eventCount` | integer | Eventos observados en un momento determinado del seguimiento entre los sujetos que siguen en riesgo. |
| `eventDate` | string | Fecha exacta del calendario en la que entra en vigor el cambio especificado. |
| `eventLabel` | string | Etiqueta breve de un suceso o cambio que se dibuja en el límite correspondiente. |
| `events` | array | Puntos o intervalos con límites explícitos en una línea de tiempo. |
| `evidence` | string | Observación o proposición de partida que respalda un argumento, incluida una proposición observada para la que se modela la razón de verosimilitudes condicional. |
| `evidenceRecords` | array | Registros de evidencia con una referencia exacta a un único registro de origen inmediato. |
| `excessLabel` | string | Encabezado de la cantidad calculada en que los compromisos previstos superan la capacidad. |
| `expectedReturn` | number | Rendimiento previsto del activo en el horizonte indicado, expresado en porcentaje. |
| `expensive` | number | Proporción de encuestados que consideran alto un precio determinado, incluidos quienes lo consideran demasiado alto. |
| `experiments` | array | Pruebas propuestas vinculadas a soluciones concretas también propuestas. |
| `expiryYear` | integer | Año natural en el que vence un contrato de arrendamiento. |
| `externals` | array | Sistemas externos que utiliza el sistema analizado o que hacen llamadas a este. |
| `entrants` | array | Competidores identificados de un cuadro completo de torneo. |
| `electronPairs` | array | Pares de electrones no enlazantes identificados y asociados a átomos concretos. |
| `exclusion` | object | Región reservada en la que no puede colocarse texto en línea según el modelo de flujo indicado. |
| `eyeDistance` | integer | Posición horizontal del ojo en el eje común de la sección. |
| `eyeHeight` | integer | Altura del ojo en una sección que muestra las líneas de visión. |
| `facings` | integer | Número de envases contiguos visibles en una hilera de un producto. |
| `factor` | number | Factor por el que se multiplica una cantidad medida en cada intervalo completo. |
| `factors` | array | Factores internos y externos identificados a los que hacen referencia las estrategias propuestas. |
| `faces` | array | Paneles identificados de las caras de un poliedro, situados en celdas concretas del plano. |
| `failedSupplierId` | string | Referencia exacta al proveedor que se elimina del modelo de asignación. |
| `failure` | string | Explicación de lo que salió mal en la única etapa del proceso señalada como fallida. |
| `firstAcceptedCount` | integer | Miembros de la cohorte original que superaron la primera revisión. |
| `firstCompletion` | integer | Tiempo transcurrido hasta que se completó por primera vez una acción recurrente. |
| `firstDue` | integer | Primer vencimiento indicado, medido desde el inicio del intervalo de trabajo recurrente. |
| `firstOnly` | integer | Población que pertenece exclusivamente al primer conjunto en una instantánea de cobertura. |
| `floats` | array | Cantidades que sostienen a una entidad frente a sus compromisos (`commitments`), medidas con un mismo criterio. |
| `floor` | string | Planta exacta a la que corresponde el arrendamiento indicado. |
| `floors` | array | Plantas de un inmueble de abajo arriba, con la superficie alquilable de cada una. |
| `focusLabel` | string | Etiqueta exacta que identifica la única observación que se quiere destacar. |
| `foreignAmount` | integer | Importe nominal en moneda extranjera que debe liquidarse en la comparación indicada. |
| `foreignUnit` | string | Nombre exacto de la unidad de moneda extranjera en el modelo de liquidación indicado. |
| `forwardRate` | number | Importe en moneda nacional por unidad de moneda extranjera en una liquidación a tipo de cambio fijo. |
| `fragments` | array | Intervalos identificados de la hebra hija en las posiciones indicadas del esquema de la horquilla de replicación. |
| `fragile` | string | Nombre exacto de la única pieza cuyo fallo se sigue en el diagrama. |
| `fragileLabel` | string | Texto de la leyenda que identifica la pieza frágil, por ejemplo, «Punto único de fallo». |
| `formalCharge` | integer | Carga formal del átomo según la convención de asignación de electrones de Lewis indicada. |
| `frame` | string | Convención del marco de observación que identifica el suceso en el que se observan las posiciones. |
| `frames` | array | Cuadros extraídos de una colmena en el orden de la solicitud, uno por equipo o recurso, cada uno con su carga como porcentaje de su propia capacidad. |
| `frictions` | array | Puntos de fricción en el orden de las etapas de un recorrido, como máximo uno por etapa. Cada punto indica su etapa, la causa y el porcentaje de pérdidas respecto al total de llegadas a esa etapa. |
| `finger` | integer | Número del dedo de la mano que toca el instrumento en el punto de contacto indicado. |
| `folds` | array | Pliegues ordenados de una hoja según la convención de plegado indicada. |
| `forecastDates` | array | Fechas previstas de un hito tal como se registraron, una por cada fecha de informe y exactamente en el mismo orden. |
| `gates` | array | Puntos de decisión entre etapas consecutivas, cada uno con el nombre de la decisión y el criterio para pasar a la siguiente etapa. |
| `gears` | array | Engranajes identificados con su número real de dientes. |
| `grade` | string | Nivel salarial exacto en una observación de la remuneración de quien ocupa un puesto. |
| `grades` | array | Niveles de remuneración en orden, con sus bandas salariales. |
| `grants` | array | Concesiones de acciones, cada una con su número de acciones y su calendario de consolidación de derechos. |
| `groupRate` | number | Margen de contribución neto por habitación asignada al grupo propuesto. |
| `handleSeconds` | number | Tiempo medio en segundos que un contacto entrante ocupa a un agente. |
| `hedgedAmount` | integer | Unidades enteras del importe nominal en moneda extranjera cubiertas por un contrato a tipo de cambio fijo. |
| `highPrice` | number | Precio máximo de la sesión en la unidad de precio común. |
| `holders` | array | Titulares actuales de unidades enteras de una misma clase de participación. |
| `holdingPercent` | number | Costo anual de mantener existencias, expresado como porcentaje del valor unitario. |
| `holes` | array | Elementos dibujados como hoyos de golf. El recuento previsto corresponde al par y el real al número de golpes. |
| `holeRadius` | number | Radio de cada orificio circular de un patrón de montaje. |
| `horizonLength` | integer | Duración del intervalo del modelo desde el instante cero. |
| `horizontalRun` | integer | Distancia horizontal que abarca un tramo de rampa. |
| `hubDistance` | number | Distancia desde el origen del envío hasta el centro de transferencia. |
| `hypothesis` | string | Proposición que se contrasta con su complemento exacto en un modelo de probabilidad binario. |
| `hypotheses` | array | Proposiciones del mismo nivel que se van a investigar sin dar por hecho que sean causas demostradas. |
| `fail` | string | Etiqueta de la ruta que se sigue cuando falla una comprobación. |
| `feature` | string | Característica que describe una fila de la tabla. |
| `features` | array | Características de un producto, plan o diseño de tarjetas. |
| `feeling` | string | Cómo se siente la persona en una etapa del recorrido. |
| `feelingLabel` | string | Descripción verbal de ese sentimiento. |
| `fields` | array | Campos de un modelo de datos que identifican la entidad a la que pertenecen, o campos ordenados de una trama de protocolo con sus longitudes. |
| `flagged` | boolean | Indica si el elemento lleva la marca distintiva de la plantilla cuyo significado explica `flagLabel`. |
| `flagLabel` | string | Significado de la marca que distingue determinados elementos, tal como aparece en la leyenda. |
| `footer` | array | Fila de cierre de una tabla, con un valor por columna, por ejemplo, los totales. |
| `fixedCost` | integer | Costo fijo no negativo del modelo de costos indicado, en subunidades monetarias enteras. |
| `focus` | string | Etiqueta exacta de la única parte que destaca un gráfico, por ejemplo, la proporción que se muestra en el centro de cada anillo o el elemento cuya fila se resalta en una matriz de relaciones. |
| `footnote` | string | Fuente o comentario al pie de un elemento. |
| `foundCount` | integer | Número entero de elementos pertinentes que se encontraron en el conjunto examinado. |
| `foundLabel` | string | Descripción de los elementos pertinentes encontrados en el conjunto examinado, por ejemplo, «Detectados por las reglas». |
| `foundation` | object | Base sobre la que descansan los pilares. |
| `from` | string | Identificador exacto del registro de origen de una relación u operación. |
| `fullSupportEnd` | string | Fecha de fin del soporte completo, excluida del período de cobertura. A partir de esa fecha comienza el soporte de mantenimiento. |
| `extendedSupportEnd` | string | Fecha de fin del soporte ampliado opcional de pago, excluida de su período de cobertura. Este soporte sigue a `supportEnd` de la versión. |
| `fromCardinality` | string | Número de instancias de la entidad `from` que participan en una relación. |
| `frontLabel` | string | Nombre de la fila delantera de una distribución en dos filas, reservada para lo que se está impulsando en este momento, por ejemplo, «Prioridad actual». |
| `frontstage` | string | Actividad del servicio que el cliente ve en una etapa del recorrido. |
| `growthLabel` | string | Encabezado del aumento del saldo por capitalización, al margen de los depósitos realizados, por ejemplo, «Crecimiento de la inversión». |
| `group` | string | Grupo al que pertenece un elemento. |
| `goods` | array | Recursos identificados con la cantidad total disponible de cada uno y sus unidades. |
| `goal` | string | Meta general a la que contribuye un conjunto de objetivos. |
| `goals` | array | Metas para las que se reservan cantidades, cada una con la cantidad alcanzada y la prevista en una unidad común. |
| `gender` | string | Categoría de género indicada de forma explícita. |
| `gapLabel` | string | Nombre de la distancia entre el estado actual y el deseado, que se muestra junto a la llave que la abarca. |
| `gaps` | array | Brechas en la cobertura de una red de seguridad, cada una con la exposición que deja sin cubrir y el número de unidades que pasaron por ella. |
| `groups` | array | Grupos que contienen elementos. |
| `handoffs` | array | Traspasos ordenados entre etapas consecutivas. Hay uno menos que etapas y cada uno indica el nombre del traspaso y la cantidad que se perdió en él. |
| `headline` | object | Indicador principal. |
| `hardLabel` | string | Encabezado de los elementos duros de un marco de análisis que distingue entre elementos duros y blandos. |
| `heat` | string | Intensidad de una celda de la cuadrícula. |
| `height` | integer or number | Extensión vertical de una figura espacial en la unidad de coordenadas indicada. |
| `heightLabel` | string | Encabezado de la segunda magnitud que muestra la altura del sólido de una parte junto a su `value`, por ejemplo, «Crecimiento» o «Puntuación de riesgo». |
| `heightUnit` | string | Unidad común de los valores de `heightValue`. |
| `heightValue` | number | Segunda magnitud de una parte. Se representa a escala mediante la altura del sólido desde cero, junto al `value` representado por el ángulo o el área. |
| `hydrogens` | integer | Número explícito de hidrógenos unidos al átomo, representado con la notación química abreviada indicada. |
| `forecastLabel` | string | Encabezado del tramo de previsión de un gráfico que prolonga una serie histórica de datos reales. |
| `forecast` | object | Datos que identifican una previsión, con el primer período exacto en `start` y su etiqueta visible en `label`. |
| `foreground` | object | Superficie identificada que ocupa la ilustración situada en primer plano según el orden de dibujo indicado. |
| `foregroundTint` | integer or number | Componente de primer plano de una de las tintas de impresión especificadas. |
| `hero` | object | Tarjeta principal destacada. |
| `high` | string | Etiqueta del extremo superior de la escala de un eje. |
| `highInput` | string | Valor alto de una variable de entrada que se pone a prueba en un análisis de sensibilidad, por ejemplo, +10 %. |
| `highValue` | number | Resultado que se obtiene con el valor alto de una variable de entrada. |
| `highlight` | object | Elemento que se destaca e insignia que lleva. |
| `hops` | array | Puntos por los que pasa una solicitud, en orden. |
| `horizon` | string | Horizonte de una hoja de ruta al que pertenece un elemento. |
| `horizons` | array | Horizontes fijos de un modelo de horizontes de crecimiento, en orden. |
| `hourglasses` | array | Cupos limitados que se dibujan como relojes de arena uno al lado del otro, cada uno con el total y la cantidad consumida. |
| `hub` | object | Centro al que se conecta todo lo demás. |
| `hurdles` | array | Obstáculos que se encuentran en orden al avanzar hacia una meta, cada uno dibujado como una valla cuya altura corresponde a su puntuación. |
| `housings` | array | Elementos a los que se hace seguimiento, cada uno representado por un indicador cuyas luces se encienden de abajo arriba hasta alcanzar su puntuación. |
| `icon` | string | Identificador del icono. |
| `id` | string | Identificador al que hacen referencia las conexiones y los elementos superiores. |
| `importance` | integer | Ponderación relativa y sin unidades de la importancia de una necesidad del cliente. |
| `inset` | number | Distancia uniforme hacia dentro desde la línea de corte hasta la zona segura. |
| `instrument` | string | Nombre de un instrumento musical de altura indeterminada. |
| `inbound` | boolean | Indica si la conexión de un nodo de contexto apunta al sistema. |
| `hiddenLabel` | string | Descripción de los elementos pertinentes que no se encontraron en el conjunto examinado, por ejemplo, «Aún sin detectar». |
| `inCount` | integer | Número entero de incorporaciones a una población durante un período, por ejemplo, contrataciones o clientes captados. |
| `inLabel` | string | Nombre de las incorporaciones a una población en cada período, por ejemplo, «Contrataciones». Se corresponde con `outLabel` para las salidas. |
| `inService` | string | Etiqueta del elemento al que atiende en este momento un recurso de capacidad limitada, aparte de los que esperan en la cola. |
| `initiatives` | array | Unidades de trabajo situadas en una hoja de ruta. |
| `input` | object | Secuencia de muestras con nombre que se utiliza como entrada de una transformación discreta. |
| `inputs` | array | Recursos, datos o solicitudes que consume una transformación, o entradas booleanas ordenadas y con nombre de una puerta lógica. |
| `intensity` | integer or number | Intensidad física incidente según la unidad y el modelo de propagación indicados. |
| `intervalDays` | integer | Número entero de días entre dos copias consecutivas que conserva un nivel de retención. |
| `intervalLength` | integer | Duración común de cada intervalo de funcionamiento observado. |
| `introduced` | array | Trabajo añadido al revisar un plan o su alcance. |
| `introducedLabel` | string | Encabezado del trabajo añadido al revisar un plan o su alcance. |
| `inputsLabel` | string | Encabezado de las entradas de una transformación. |
| `inflows` | array | Cantidades que llegan desde fuera del ciclo a sus distintos estados. Cada entrada indica el estado de destino, la procedencia y la cantidad. |
| `inflow` | number | Cantidad que llega en un período y se compara con la capacidad (`capacity`) de ese mismo período. |
| `inflowLabel` | string | Encabezado que identifica qué llega en cada período para compararlo con la capacidad disponible. |
| `inlet` | object | Cantidad que entra en un flujo lineal antes de que un bucle devuelva parte de ella, con su etiqueta y descripción. |
| `issuedCount` | integer | Total de unidades retiradas de los lotes de entrada disponibles según el orden de salida especificado. |
| `issuedShares` | integer | Número entero de unidades de participación que se añaden en la emisión indicada. |
| `issues` | array | Problemas ocultos, cada uno con su magnitud en una unidad común y el número de meses completos que lleva oculto. |
| `jobs` | array | Llegadas ordenadas con sus tiempos de servicio para un único procesador. |
| `inviteCount` | integer | Número entero de invitaciones enviadas en una generación de un ciclo de invitaciones o recomendaciones. El campo `value` indica cuántas se aceptaron. |
| `inventoryDays` | number | Número medio de días que las existencias permanecen en inventario. |
| `investment` | number | Desembolso inicial de capital, expresado como cantidad positiva y descontado al inicio del proyecto. |
| `itemLabel` | string | Encabezado de la columna de elementos. |
| `items` | array | Registros asignados a los horizontes de una hoja de ruta. |
| `journalEntries` | array | Asientos identificados del libro diario en los que cuadran todos los apuntes del debe y del haber según el modelo indicado. |
| `entryId` | string | Referencia exacta al asiento del libro diario que contiene un apunte. |
| `itinerary` | array | Tramos del viaje en orden, por rutas con nombres exactos entre las estaciones de referencia. |
| `kernel` | object | Secuencia de muestras de una respuesta con nombre que se convoluciona con la secuencia de entrada indicada. |
| `kerf` | number | Ancho total de material que se elimina, centrado en la trayectoria de corte y expresado en la unidad espacial indicada. |
| `kind` | string | Variante elegida de un conjunto fijo. |
| `kindCounts` | array | Recuentos enteros de las respuestas de una encuesta que clasifican un elemento en cada tipo fijo de un marco de análisis, en el orden de los tipos. |
| `kinks` | array | Obstáculos de un flujo en el orden en que los encuentra. Cada uno detiene un porcentaje del flujo que le llega. |
| `kinds` | array | Nombres y descripciones traducidos de los tipos fijos de un marco de análisis, en el orden de los tipos. |
| `keys` | array | Perfiles completos de apoyo de las llaves, en el orden original de los alojamientos de los pernos. |
| `keyLifts` | array | Alturas de apoyo de la llave en los alojamientos de los pernos, en su orden original. |
| `keyResults` | array | Resultados clave medidos de los objetivos de un sistema OKR. Cada resultado identifica su objetivo en `group` e indica el valor inicial, el actual y la meta. |
| `label` | string | Texto breve de un elemento gráfico distinto de una tarjeta. |
| `latestDate` | string | Última fecha de entrega posible dentro de un intervalo de previsión registrado explícitamente. |
| `ledgerEntries` | array | Apuntes de cobros en el libro mayor con sus grupos de conciliación cuando se conocen explícitamente. |
| `leftLabel` | string | Nombre del primer lado o lado izquierdo de una comparación por pares. |
| `leftSampleCount` | integer | Número de muestras medidas en el lado izquierdo de un segmento emparejado. |
| `leftSuccessCount` | integer | Número de éxitos observados en el lado izquierdo de un segmento emparejado. |
| `limit` | number | Cobertura máxima por suceso una vez aplicada la retención. |
| `latest` | integer | Tiempo máximo hasta la finalización en una estimación de tres puntos. |
| `layout` | string | Configuración exacta de muebles o existencias a la que corresponde una ubicación. |
| `lane` | string | Carril en el que se encuentra un elemento. |
| `laneLabel` | string | Encabezado de la columna de carriles. |
| `lanes` | array | Filas de un diagrama de carriles. |
| `landingDepth` | integer or number | Extensión del descansillo superior de una escalera en la dirección horizontal del tramo. |
| `later` | string | Nota situada bajo el horizonte más lejano. |
| `layer` | string | Capa en la que se encuentra un elemento. |
| `layers` | array | Niveles superpuestos de un sistema. |
| `leader` | object | Persona al frente de una organización. |
| `leadTime` | integer or number | Tiempo que transcurre entre un pedido y su recepción en el modelo de inventario indicado. |
| `leanPercentage` | number | Desplazamiento lateral con signo del centro de un elemento apilado respecto al centro del situado debajo. Se expresa como porcentaje de la mitad del ancho del elemento inferior y es negativo hacia la izquierda. |
| `leases` | array | Conjunto completo de unidades ocupadas que figuran en el registro de alquileres de un inmueble. |
| `left` | object or integer or number | Lado izquierdo o distancia hacia dentro desde el límite izquierdo, en la unidad de coordenadas indicada. |
| `leftSupport` | integer | Posición horizontal del apoyo izquierdo respecto al origen de la plataforma. |
| `legs` | array | Desplazamientos consecutivos de un transporte entre puntos de entrega sucesivos, sin interrupciones en el trayecto. |
| `length` | integer or number | Longitud física del tramo representado en el modelo. |
| `lift` | integer | Desplazamiento hacia arriba de una carga del modelo, en la unidad de longitud indicada. |
| `level` | string | Nombre exacto de la calificación ordinal asignada a una celda de la cuadrícula. |
| `levelLabel` | string | Encabezado de la leyenda que identifica qué evalúan los niveles de una escala ordinal, por ejemplo, «Madurez». |
| `levelNames` | array | Nombres de los niveles de una escala ordinal. |
| `letters` | array | Términos que forman una sigla, en el orden en que se escribe, cada uno representado por su inicial. |
| `levels` | array | Niveles ordenados de una pirámide o escala de madurez, o umbrales escalares indicados explícitamente para las curvas de nivel. |
| `likelihoodRatio` | number | Cociente entre las probabilidades de observar la evidencia dada la proposición y dado su complemento. |
| `ligands` | array | Sustituyentes distintos unidos a un mismo centro estereogénico tetraédrico. |
| `latitude` | number or integer | Latitud geográfica en la unidad angular y según el modelo de proyección indicados. |
| `lineItems` | array | Cantidades y precios unitarios presupuestados y facturados, emparejados para cada línea de factura identificada. |
| `loadAmount` | number | Magnitud de una fuerza o un peso en la unidad de carga indicada. |
| `loadPercent` | number | Carga como porcentaje de la capacidad del propio elemento. Un valor de 100 indica que se ha alcanzado exactamente la capacidad y uno superior a 100 indica sobrecarga. |
| `loadLabel` | string | Encabezado del eje que indica qué miden los valores de `loadPercent`, por ejemplo, «Utilización del equipo». |
| `losses` | array | Cantidades con nombre, en el orden indicado, cada una de las cuales reduce el nivel de la etapa que identifica. |
| `lossPercent` | integer | Porcentaje entero del flujo que llega a un obstáculo y queda detenido en él. El valor 20 representa el 20 %. |
| `loadIntervals` | array | Intervalos de potencia consumida constante, asociados a los identificadores exactos de los horarios. |
| `loadPosition` | integer | Posición horizontal de una fuerza aplicada respecto al origen de la plataforma. |
| `locations` | array | Puntos de servicio con coordenadas y demanda local observada. |
| `lots` | array | Entradas de unidades intercambiables con fecha y etiqueta, en el orden en que se les puede dar salida. |
| `longitude` | number or integer | Longitud geográfica en la unidad angular y según el modelo de proyección indicados. |
| `locations` | array | Lugares de trabajo consecutivos con nombre, ordenados por su posición a lo largo del recorrido indicado. |
| `loop` | string | Bucle al que pertenece una etapa. |
| `loopCount` | integer | Número de veces que se repite un tramo de un recorrido, por ejemplo, rondas de correcciones, nuevos envíos o contactos repetidos. |
| `loops` | array | Bucles de un ciclo doble, incluidas las secuencias cerradas exactas de conexiones dirigidas de un modelo causal con signos. |
| `loadUnit` | string | Unidad de la carga física, distribuida o concentrada según se indique, distinta de la unidad de longitud del tramo. |
| `localTime` | integer | Coordenada de la hora local que se consulta con respecto a las fases de tiempo exacto y los desfases indicados, todo en una unidad temporal común. |
| `load` | integer | Fuerza resistente del modelo de elevación indicado. |
| `loads` | array | Cargas eléctricas complejas que conservan los valores exactos de resistencia y reactancia. |
| `low` | string | Etiqueta del extremo inferior de la escala de un eje. |
| `lowInput` | string | Valor bajo de una variable de entrada que se pone a prueba en un análisis de sensibilidad, por ejemplo, −10 %. |
| `lowPrice` | number | Precio mínimo de la sesión en la unidad de precio común. |
| `lowValue` | number | Resultado que se obtiene con el valor bajo de una variable de entrada. |
| `machineSeconds` | number | Tiempo en segundos que el equipo funciona sin intervención tras la carga manual. |
| `manualSeconds` | number | Tiempo en segundos que un operador dedica a una estación. |
| `marks` | array | Marcas codificadas de una cuadrícula, situadas según `row` y `column`. |
| `markValue` | integer | Número entero de miembros que representa cada marca idéntica en un gráfico de unidades. |
| `marginLabel` | string | Nombre traducido del margen de una cadena de valor, que se indica junto con los demás nombres de grupo traducidos. |
| `marginPercent` | number | Margen expresado como porcentaje del mismo total que las participaciones de las actividades. El valor 1 representa el 1 %. |
| `margin` | number | Margen disponible de una reserva de seguridad, en la misma unidad que la exposición. |
| `massUnit` | string | Unidad común para la masa real, la volumétrica y la facturada. |
| `majorityLabel` | string | Nombre del número mínimo calculado de titulares con mayor participación que, en conjunto, superan la mitad del total, por ejemplo, «Factor autobús». |
| `maturities` | array | Plazos de una curva de tipos de interés, del más corto al más largo, cada uno con su etiqueta y su duración en años en `x`. |
| `maturity` | number | Capital de una cartera fija de obligaciones que vence en el período indicado. |
| `maximum` | integer or number | Límite superior de la cantidad representada. |
| `maxLeadTime` | integer | Plazo máximo de entrega aceptado en una comparación de ofertas, en días enteros e incluido el límite. |
| `measureLabel` | string | Nombre visible exacto de la magnitud que representan los recuentos registrados. |
| `members` | array | Personas de un departamento, identificadores exactos de los miembros de un conjunto o personas con nombre y voto ponderado que intervienen en una aprobación. |
| `merges` | array | Uniones de una agrupación jerárquica en orden de aparición. Cada una identifica sus dos miembros y la distancia a la que se unen. |
| `maxOccurs` | integer | Número total máximo de apariciones permitido para una cláusula de la gramática, incluido el límite. |
| `midpoint` | number | Valor de referencia que fija la política de remuneración dentro de una banda salarial. |
| `middleLabel` | string | Texto de la parte central que se deja vacía deliberadamente entre dos extremos ponderados, por ejemplo, «Nada en el medio». |
| `minimum` | integer or number | Límite inferior de una cantidad, un lote al que se aplica un cambio de precio o una franja definida por una política. |
| `minimumLabel` | string | Nombre del mínimo indicado que se representa mediante una línea de límite inferior, por ejemplo, «Mínimo contractual». |
| `minimumReturn` | number | Rendimiento marginal mínimo que justifica seguir invirtiendo. Se expresa como el resultado obtenido por cada unidad de gasto adicional, ambos en la misma unidad. El valor 1 indica el punto de equilibrio. |
| `minute` | integer | Minuto entero contado desde la medianoche local en un registro de demanda observada. |
| `mostLikely` | integer | Tiempo hasta la finalización con mayor probabilidad en una estimación de tres puntos. |
| `minOccurs` | integer | Número total mínimo de apariciones permitido para una cláusula de la gramática, incluido el límite. |
| `messageId` | string | Referencia exacta a uno de los mensajes indicados. |
| `messages` | array | Mensajes entre participantes, en el orden de envío. |
| `measurement` | object | Etiqueta y unidad común opcional de una serie de valores cuantitativos. |
| `metric` | string | Magnitud que se mide en una tarifa por consumo. |
| `metrics` | array | Indicadores de un panel de cifras o filas de mediciones de una comparación de rendimiento. |
| `metronomes` | array | Elementos dibujados como metrónomos piramidales sobre una misma escala de tempo, cada uno con su ritmo en una unidad común y, opcionalmente, un ritmo objetivo. |
| `milestones` | array | Puntos con fecha de una cronología u hoja de ruta, o hitos ordenados del recorrido de un equipo. |
| `model` | string | Supuesto matemático o estadístico del modelo utilizado para un cálculo. Lo declara el autor y no se verifica de forma independiente. |
| `month` | integer | Índice de observación mensual según los meses transcurridos desde el inicio indicado. |
| `months` | array | Meses del calendario gregoriano que coinciden total o parcialmente con el intervalo de fechas mostrado, con sus nombres. |
| `meter` | string | Indicación de compás musical. |
| `module` | integer | Módulo de los dientes de un engranaje, igual al diámetro primitivo dividido por el número de dientes, en la unidad de longitud indicada. |
| `movableTask` | object | Única tarea cuya posición varía entre las propuestas de calendario. |
| `movingPulleys` | integer | Número de poleas móviles unidas a la carga en el tipo de aparejo indicado. |
| `name` | string | Nombre propio de una entidad independiente. |
| `need` | string | Referencia exacta a una necesidad del usuario o cliente en una cadena de valor, una matriz de relaciones o un mapa de Wardley. |
| `negativeCount` | integer | Número entero de resultados negativos conocidos para una observación o puntuación concreta. |
| `negativeLabel` | string | Nombre de la clase negativa observada en una clasificación binaria. |
| `neither` | integer | Población que no pertenece a ninguno de los dos conjuntos de una instantánea de cobertura. |
| `netAssetValue` | number | Valor residual al cierre que permanece en el fondo, según el criterio del informe para inversores. |
| `netIncome` | number | Beneficio neto del período indicado en el informe, según el mismo criterio contable que los ingresos. |
| `newest` | object | Única unidad contabilizada más reciente. Se dibuja separada de la composición y se cuenta en el segmento que identifica su `group`. |
| `newHolder` | string | Nombre del titular que recibe todas las unidades nuevas de la emisión indicada. |
| `normalStressX` | number | Tensión normal con signo en una cara perpendicular al eje x, según la convención tensorial indicada. |
| `normalStressY` | number | Tensión normal con signo en una cara perpendicular al eje y, según la convención tensorial indicada. |
| `next` | string | Nota situada bajo el horizonte siguiente. |
| `nodes` | array | Nodos de un grafo, árbol o diagrama. |
| `nominal` | number | Dimensión nominal de una pieza o ranura física. |
| `motif` | object | Geometría del gráfico original cuya posición y dimensiones resultan de la transformación indicada. |
| `matches` | array | Resultados completos de los encuentros según el formato del cuadro de competición y el orden original de las posiciones. |
| `matchScores` | object | Las dos puntuaciones que forman el resultado de un encuentro. |
| `loserScore` | string | Resultado del competidor que perdió el encuentro, tal como se escribió. |
| `moves` | array | Posibles destinos identificados en el modelo finito de movimientos sobre un tablero. |
| `observations` | array | Serie de valores medidos o recuentos en las coordenadas, horas o fechas de observación indicadas. |
| `obstacleId` | string | Referencia exacta a un obstáculo situado en el plano indicado. |
| `obstacles` | array | Regiones espaciales identificadas según la convención de colisiones indicada. |
| `note` | object | Nota al margen junto a un paso. |
| `notes` | object | Notas explicativas agrupadas por sección o dirección del diagrama. |
| `now` | string | Nota situada bajo el horizonte actual. |
| `observationTime` | number | Instante en el que se muestra el estado de un modelo completo de eventos. |
| `observation` | string | Condición o síntoma observado, que se distingue de las hipótesis formuladas al respecto. |
| `numerator` | integer | Número de unidades seleccionadas en una proporción exacta. El valor explícito `null` indica que se desconoce ese número. |
| `objective` | object | Magnitud lineal con nombre que se busca maximizar en la región factible continua. |
| `objectives` | array | Objetivos de un árbol de OKR, cada uno con su título. |
| `offers` | array | Ofertas comparables de precio y plazo de entrega para un mismo alcance. |
| `offsetMinutes` | integer | Minutos enteros que se suman a la hora UTC para aplicar el desfase horario indicado para el lugar. |
| `offset` | integer | Desfase con signo del reloj local respecto al tiempo exacto durante una fase de desfase constante. |
| `onwardDistance` | number | Distancia de la ruta común desde el centro de transferencia hasta el destino del envío. |
| `openPrice` | number | Precio de apertura de una sesión observada. |
| `operators` | array | Operadores entre términos, uno menos que el número de términos. Pueden ser suma (`plus`), resta (`minus`), multiplicación (`times`) o división (`divide`). |
| `operations` | array | Operaciones simbólicas en el orden original, con las reglas exactas de consumo de la entrada o emisión de la salida. |
| `opportunities` | object or array | Cuadrante de oportunidades u oportunidades identificadas para mejorar un resultado con nombre. |
| `opportunity` | string | Posible mejora de una etapa del recorrido. |
| `optionName` | string | Referencia exacta a una de las opciones de decisión indicadas. |
| `options` | array | Opciones que se comparan. |
| `orbitals` | array | Niveles de energía de los orbitales con su identidad y ocupación. |
| `obstacle` | object | Barrera espacial en cuyo interior no puede entrar una ruta. |
| `orderCost` | number | Costo fijo de realizar un pedido de reposición. |
| `orders` | array | Pedidos con nombre y momento exacto en que están listos, referido a un mismo reloj. |
| `orientation` | string | Colocación horizontal (`horizontal`) o vertical (`vertical`) de la base fija de un mueble en un plano de planta. |
| `origins` | array | Puntos de origen, cada uno con su número de envíos y las distancias que se comparan. |
| `outages` | array | Instantes de inicio y fin de los períodos de indisponibilidad de los servicios identificados. |
| `outcome` | object | Punto en el que termina un flujo. |
| `outcomeLabel` | string | Etiqueta de un resultado medido o de lo que se ha definido como éxito a efectos del recuento. |
| `outcomes` | array | Todos los resultados aleatorios posibles, con sus probabilidades y los pagos correspondientes a las decisiones indicadas. |
| `outputs` | array | Resultados, productos o entregables que genera una transformación. |
| `outflows` | array | Cantidades que salen de los estados de un ciclo hacia el exterior. Cada salida indica el estado de origen, el destino y la cantidad. |
| `outCount` | integer | Número entero de salidas de una población durante un período, por ejemplo, bajas de personal o clientes perdidos. |
| `outLabel` | string | Nombre de las salidas de una población en cada período, por ejemplo, «Bajas». Se corresponde con `inLabel` para las entradas. |
| `outlet` | object | Cantidad que sale de un flujo lineal después de sus bucles, con su etiqueta y descripción. |
| `outputsLabel` | string | Encabezado de las salidas de una transformación. |
| `openingBacklog` | integer or number | Trabajo pendiente de atención al inicio de un modelo de colas. |
| `openingLabel` | string | Nombre de la columna que muestra el total indicado antes del primer período, por ejemplo, «Plan» o «Inicio». |
| `opening` | object | Dimensiones límite de una ranura física para una comprobación de holgura lineal. |
| `openingStock` | integer or number | Cantidad de existencias al inicio del ciclo de inventario indicado. |
| `otherCount` | integer | Número entero de personas que no pertenecen al grupo observado en un nivel determinado. |
| `otherLabel` | string | Nombre que reciben quienes no pertenecen al grupo observado, en correspondencia con `trackedLabel`. |
| `owners` | array | Personas o equipos en orden de lectura, cada uno con su propio recuento de elementos en espera. |
| `outside` | boolean | Indica si un grupo se encuentra fuera del límite. |
| `overhangDepth` | number | Proyección horizontal de un voladizo de protección solar más allá del plano de la pared. |
| `overhangHeight` | number | Altura del borde delantero del voladizo de protección solar respecto a la base del hueco que protege. |
| `overlap` | object | Parte común a dos conjuntos. |
| `overlaps` | object | Etiquetas de las intersecciones por pares. |
| `overlapLabel` | string | Encabezado de la intersección común calculada a partir de los intervalos o regiones indicados. |
| `overallLabel` | string | Encabezado de la proporción del total inicial que se conserva en el último nivel de una cascada, calculada y redondeada, por ejemplo, «OEE». |
| `overdueLabel` | string | Texto de la leyenda para las celdas que, según el cálculo, superan la antigüedad objetivo de su fila, por ejemplo, «Fuera del plazo del SLA». |
| `overrides` | array | Valores exactos que sustituyen la configuración y se definen explícitamente para un ámbito. |
| `owner` | string | Persona o equipo responsable de un elemento. |
| `ownerLabel` | string | Encabezado de la columna de responsables. |
| `ownershipPercent` | number | Porcentaje de participación calculado como si ya se hubiera convertido todo el capital convertible. |
| `packColumns` | integer | Número de columnas de posiciones para unidades en cada caja comprada. |
| `packRows` | integer | Número de filas de posiciones para unidades en cada caja comprada. |
| `painPoint` | string | Dificultad que experimenta una persona en una etapa del recorrido. |
| `pages` | array | Contenido completo de las páginas en orden de lectura, sin alterar sus números de orden. |
| `parcels` | array | Paquetes de envío con nombre, dimensiones exteriores y masa real. |
| `parent` | string | `id` del elemento superior de un nodo o grupo. |
| `partialLabel` | string | Significado de una marca parcial en la leyenda. Puede indicar una celda de cumplimiento parcial en una tabla de características o un elemento parcialmente alineado. |
| `parents` | array | Referencias exactas a quienes figuran como progenitores de los hijos. |
| `particles` | array | Estados de las partículas externas en su orden original. |
| `pairs` | array | Observaciones emparejadas con dos valores medidos o dos posiciones en dos ejes, según un criterio común. |
| `participants` | array | Participantes que intercambian mensajes en un diagrama de secuencia, cada uno con su línea de vida. |
| `partitionX` | number | Posición horizontal de un tabique desmontable respecto al origen de la planta de la habitación. |
| `parts` | array | Partes de un conjunto o de un todo medido, con los campos que corresponden a esa relación. |
| `partId` | string | Referencia exacta a una pieza indicada de las existencias o de un conjunto. |
| `partLabel` | string | Nombre de la única parte que se destaca en cada total, por ejemplo, la cuota de una empresa en el mercado de cada período. |
| `pass` | string | Etiqueta de la ruta que se sigue cuando se supera una comprobación. |
| `passivesLabel` | string | Nombre traducido de los pasivos en el Net Promoter Score, que dan una puntuación de 7 u 8. |
| `pattern` | string | Implicante booleano que conserva los bits fijos y las posiciones sin restricciones en el orden de variables indicado. |
| `payableDays` | number | Promedio de días que transcurren desde la compra hasta el pago al proveedor. |
| `payer` | string | Parte que debe pagar los gastos de transporte de un tramo del envío. |
| `pieces` | array | Piezas de ajedrez identificadas que forman una posición completa en un tablero finito. |
| `pitchRadius` | number | Distancia desde el centro del patrón de montaje hasta el centro de cada orificio. |
| `placements` | array | Piezas con sus posiciones exactas en cada distribución del material o configuración de ajuste nominal. |
| `plannedCount` | integer | Cantidad entera prevista en el plan indicado. |
| `plannedLabel` | string | Nombre de la cantidad prevista o actual que se muestra junto a su marcador, por ejemplo, «Plan de mayo». |
| `plannedValue` | number | Valor presupuestado acumulado del trabajo programado hasta la fecha del informe. |
| `platformDepth` | integer | Profundidad de una plataforma rectangular a lo largo del segundo eje. |
| `players` | array | Participantes identificados y referencias a las posiciones que se ha declarado que pueden ocupar. |
| `people` | array | Personas indicadas que representa la plantilla. |
| `period` | string | Período de facturación de un precio o referencia exacta a un período de observación definido. |
| `periods` | array | Columnas de tiempo. |
| `periodCount` | integer | Número entero de períodos de igual duración que abarca una serie calculada. |
| `periodLabel` | string | Encabezado que indica qué se cuenta en los períodos ordenados, por ejemplo, «Años de servicio». |
| `phases` | array | Tramos de una línea de tiempo. |
| `pillars` | array | Pilares de un marco de análisis. |
| `plan` | integer | Índice del plan que se destaca. |
| `plates` | array | Elementos que se mantienen en movimiento a la vez, cada uno dibujado como un plato giratorio cuya inclinación representa el valor indicado. |
| `platformLength` | integer | Longitud absoluta de la plataforma desde el origen indicado a la izquierda. |
| `plans` | array | Planes de precios. |
| `plugged` | boolean | Indica si se ha detenido una pérdida. En ese caso se dibuja un parche sin flujo de salida. |
| `points` | array | Frases breves de apoyo que se enumeran bajo un elemento. |
| `pointsLabel` | string | Encabezado de los `points` enumerados bajo cada lado, por ejemplo, «Asuntos pendientes». |
| `ports` | array | Orden establecido de los destinos de descarga. |
| `positiveCount` | integer | Número entero de resultados positivos conocidos para una observación o puntuación concreta. |
| `positiveLabel` | string | Nombre de la clase positiva observada en una clasificación binaria. |
| `power` | number | Potencia eléctrica demandada en kW durante un intervalo de carga. |
| `powerBudget` | number | Potencia eléctrica disponible en vatios. |
| `preference` | number | Importe preferente de liquidación que, por contrato, corresponde a la clase de acciones preferentes antes del reparto entre las acciones ordinarias. |
| `preferred` | object | Único resultado deseado que se destaca entre varias alternativas, con su título y descripción. |
| `priceUnit` | string | Unidad monetaria común de los precios y cargos. |
| `probabilities` | array | Probabilidades en el mismo orden que sus resultados correspondientes. Los supuestos del modelo se declaran por separado y no se verifican de forma independiente. |
| `probability` | number | Probabilidad del resultado indicado, expresada en porcentaje. |
| `probe` | object | Posición geométrica para evaluar la cobertura en el sistema de coordenadas espaciales indicado. |
| `paths` | array | Rutas geométricas identificadas que conservan las referencias exactas a los puntos de paso en el orden indicado. |
| `polarizers` | array | Filtros polarizadores ideales identificados en el orden de propagación, con los ángulos de giro indicados para sus ejes de transmisión. |
| `postings` | array | Conjunto completo de apuntes del debe o del haber, con referencias exactas a los asientos del libro diario y las cuentas del libro mayor. |
| `pins` | array | Pares ordenados de perno inferior y contraperno en el modelo de un cilindro. |
| `priors` | array | Probabilidades a priori identificadas para una misma proposición binaria. |
| `principal` | number | Capital tomado en préstamo en la unidad monetaria indicada, a partir del cual se calcula el calendario de amortización. |
| `primer` | object | Subintervalo de ARN situado en el extremo 5′ indicado de una hebra hija. |
| `priority` | integer | Prioridad indicada del ligando, donde 1 es la más alta y 4 la más baja. Nunca se deduce del texto de la etiqueta. |
| `poles` | array | Tres conceptos de igual rango situados en los vértices de un marco triangular. |
| `position` | string | Posición que ocupa un elemento. |
| `positionUnit` | string | Unidad común exacta de las posiciones y distancias indicadas. |
| `prefix` | string | Moneda o indicador que precede a un número. |
| `preciseWithin` | number | Dispersión máxima de las observaciones de un grupo respecto a su media para que se consideren precisas, en la unidad común. |
| `preferenceModel` | string | Regla explícita de preferencia entre recursos que se aplica a todas las partes indicadas. |
| `primaryLabel` | string | Nombre traducido del grupo de actividades primarias de una cadena de valor, que se indica junto con los títulos traducidos de los bloques. |
| `primaryActivities` | array | Actividades primarias de una cadena de valor en el orden en que fluye el valor, cada una con su título y su participación indicada. |
| `price` | number or string | Precio expresado como número si se representa en un gráfico o como texto si se muestra tal como se escribió. |
| `process` | object | Transformación que vincula los recursos de entrada con los resultados de salida. |
| `profiles` | array | Alternativas espaciales con nombre a las que corresponden secciones geométricas exactas y ordenadas. |
| `progress` | number | Porcentaje completado en un punto de control. |
| `progressPercent` | number | Avance exacto registrado en un punto de control, en puntos porcentuales. El valor 1 representa el 1 %. |
| `processLabel` | string | Encabezado de la transformación central. |
| `product` | string | Identificador exacto del producto en una compra observada. |
| `products` | array | Series de productos con nombre que se colocan en un surtido o se piden por cajas completas. |
| `project` | string | Identificador exacto del proyecto al que corresponde un flujo de caja. |
| `projectionLabel` | string | Nombre de una proyección solicitada que aplica el ritmo medio indicado a períodos posteriores. |
| `producers` | array | Nodos que envían datos a un nodo central. |
| `projects` | array | Proyectos de inversión que compiten entre sí y se valoran con un criterio común. |
| `promotersLabel` | string | Nombre traducido de los promotores en el Net Promoter Score, que dan una puntuación de 9 o 10. |
| `pros` | array | Argumentos a favor. |
| `prosLabel` | string | Encabezado de los argumentos a favor. |
| `purchases` | array | Relaciones observadas entre los productos comprados y las cestas a las que pertenecen. |
| `quadrant` | string | Cuadrante en el que se encuentra un elemento. |
| `quadrants` | array or object | Cuatro cuadrantes de una matriz. |
| `quantity` | integer | Unidades enteras consumidas o asignadas según un modelo de precios o de asignación de unidades indivisibles. |
| `question` | string | Pregunta que se plantea en una comprobación. |
| `queue` | integer | Número entero de elementos en espera antes de una etapa de un proceso ordenado. |
| `quote` | string | Palabras textuales de la persona citada. |
| `quotedQuantity` | integer | Número entero de unidades presupuestadas para una línea de factura cotejada. |
| `quotedUnitPrice` | number | Precio presupuestado por unidad para una línea de factura cotejada. |
| `quotes` | array | Citas textuales con el nombre de quien pronunció cada una. |
| `rampWidth` | integer | Ancho común de los tramos de una rampa a lo largo del segundo eje. |
| `ramps` | array | Cantidades que se incorporan a un flujo en curso o salen de él, en orden, cada una con su etiqueta, valor y dirección de entrada (`in`) o salida (`out`). |
| `racks` | array | Armarios de equipos dispuestos uno junto a otro, cada uno con su nombre, altura útil en unidades de bastidor y potencia disponible. |
| `rank` | integer | Puesto en una clasificación. |
| `ranking` | array | Referencias exactas ordenadas que expresan las preferencias de una papeleta. |
| `rate` | string | Tasa de conversión entre etapas de un embudo, tal como se escribió. |
| `ratePercent` | number | Tipo de interés por período de pago, en puntos porcentuales. El valor 1 representa el 1 %. |
| `rateLabel` | string | Encabezado de la proporción calculada y redondeada que conserva cada etapa respecto a la anterior, por ejemplo, «Retención respecto a la etapa anterior (redondeada)». |
| `ratings` | array | Puntuaciones correspondientes a un criterio. |
| `reachRadius` | number | Alcance en línea recta sobre el plano desde el punto de referencia de una instalación identificada. |
| `reasons` | array | Argumentos que respaldan una misma afirmación, con la identificación exacta de las pruebas. |
| `receivableDays` | number | Promedio de días que transcurren desde la venta hasta el cobro al cliente. |
| `receivedDate` | string | Fecha de recepción en el calendario, que se usa como inicio de una cuenta atrás. |
| `recordedDate` | string | Fecha en la que se anotó un suceso o cambio en un registro. |
| `relevantCount` | integer | Número entero de elementos pertinentes dentro del conjunto examinado. |
| `recoveredCount` | integer | Miembros devueltos para su corrección que después superaron la revisión. |
| `recovery` | array | Pasos que se ejecutan cuando falla la comprobación de un flujo de reintentos. |
| `records` | array | Registros de datos ordenados que conservan su identidad a lo largo de una transformación determinista. |
| `recoveryPointTarget` | number | Objetivo de punto de recuperación que fija cuántas horas de datos anteriores a una interrupción se acepta perder como máximo. |
| `recoveryTimeTarget` | number | Plazo máximo en horas fijado como objetivo para restablecer el nivel de servicio indicado. |
| `referencePath` | array | Puntos de paso exactos, en orden, de la ruta de referencia entre los extremos comunes a las rutas. |
| `regions` | array | Áreas delimitadas con nombre dentro de un espacio común, a las que se asignan las observaciones. |
| `relation` | string | Texto de la conexión entre un nodo y el sistema. |
| `relationKinds` | array | Tipos de relación definidos entre elementos, cada uno con una etiqueta y un tono opcional. Las conexiones hacen referencia exacta a estos tipos. |
| `releaseDate` | string | Primer día natural de soporte de la versión indicada. |
| `remainingLabel` | string | Encabezado de una cantidad restante calculada, como la capacidad sin usar o el trabajo pendiente dentro del alcance previsto. |
| `sourceLabel` | string | Nombre del total que entra en un flujo antes de que se separen las corrientes. |
| `streams` | array | Cantidades que salen de un flujo a lo largo de su recorrido, en orden, cada una con su etiqueta, valor y dirección. |
| `total` | integer or number | Cantidad total con la que comienza un flujo y respecto a la cual se dibujan sus partes. |
| `towers` | array | Iniciativas medidas en unidades enteras, cada una dibujada como una torre construida hasta el recuento real en relación con el previsto. |
| `upCount` | integer | Número entero de incorporaciones a un nivel desde el inmediatamente inferior durante un período, por ejemplo, ascensos. Se corresponde con `inCount` para las incorporaciones externas. |
| `upLabel` | string | Nombre de la clase de corrientes que se separan de un flujo hacia arriba. |
| `removed` | array | Trabajo excluido al revisar un plan o su alcance. |
| `reachedLabel` | string | Texto de la leyenda para las piezas de una cadena en serie que se comprueban y funcionan antes del primer fallo, por ejemplo, «Responden». |
| `removedLabel` | string | Encabezado del trabajo excluido al revisar un plan o su alcance. |
| `repeatEvery` | integer | Intervalo positivo entre los vencimientos de una rutina recurrente. |
| `repeatLabel` | string | Regla que indica la frecuencia con que se repite una etapa o la condición que pone fin a las repeticiones. |
| `repeatStage` | string | Título exacto de la única etapa de un proceso lineal que se repite antes de que el proceso avance. |
| `required` | integer | Número entero de personas necesarias durante un período, que se compara con el número de personas presentes (`count`). |
| `requirements` | array | Comprobaciones de preparación vinculadas a los identificadores exactos de una etapa y una línea de trabajo. |
| `response` | string | Respuesta a una objeción o un cuestionamiento concreto. |
| `responseScale` | number | Parámetro de escala del gasto en una curva de respuesta exponencial. |
| `restrainingForces` | array | Factores cualitativos indicados explícitamente que frenan un cambio propuesto. |
| `restsOn` | array | Nombres exactos de las piezas en las que se apoya directamente otra pieza. |
| `responses` | array | Número entero de respuestas para cada puntuación de una escala fija, en el orden de las puntuaciones. |
| `retained` | array | Trabajo de un plan o alcance anterior que se mantiene en la versión revisada. |
| `retention` | number | Importe retenido en cada suceso antes de aplicar la cobertura por evento. |
| `retentionTiers` | array | Niveles de un calendario de retención, ordenados por intervalo creciente. Cada nivel conserva un número entero de copias separadas por un número fijo de días. |
| `retainedLabel` | string | Encabezado del trabajo que se mantiene al revisar un plan o su alcance. |
| `retryLabel` | string | Etiqueta de la flecha que vuelve a un paso anterior. |
| `retryTo` | string | `id` del paso al que se vuelve al reintentar. |
| `residual` | object | Celda que se prevé que ocupe una entrada tras el tratamiento, identificada por `row` y `column`. |
| `resources` | array | Recursos sujetos a carga, cada uno con su carga actual y la capacidad que admite. |
| `result` | object | Resultado que producen los términos de una ecuación. |
| `reactance` | number | Componente imaginaria con signo de la impedancia de una carga eléctrica. |
| `revisions` | array | Valores sucesivos de una misma meta, desde el más antiguo, cada uno con su fecha y motivo. El último es el vigente. |
| `reference` | object | Serie de referencia que se repite junto a cada serie comparada, por ejemplo, un promedio general o un plan. |
| `referenceLine` | object | Referencia de comparación o umbral que se dibuja como una línea etiquetada. En un gráfico con clasificación también se indican las etiquetas de la leyenda para las marcas situadas en la línea o por debajo de ella y para las situadas por encima. |
| `rejectedCount` | integer | Número de unidades retiradas de la cohorte que llega a un punto de inspección concreto. |
| `receiptQuantity` | integer or number | Cantidad recibida en una reposición de existencias. |
| `reorderPoint` | integer or number | Nivel de existencias a partir del cual se pide una reposición en el modelo de inventario indicado. El pedido se realiza si las existencias son iguales o inferiores a ese nivel. |
| `referenceResistance` | number | Resistencia eléctrica de referencia real y positiva que se usa para normalizar las impedancias de carga. |
| `radius` | integer or number | Radio medido desde el centro indicado, en la unidad espacial común. |
| `recipients` | array | Destinatarios identificados con sus pesos relativos según la regla de asignación indicada. |
| `relationships` | array | Conjunto completo de relaciones entre las necesidades de los clientes y las características técnicas, con sus intensidades conocidas. |
| `resistance` | number | Componente real de la impedancia de una carga eléctrica. |
| `resizedSize` | object | Dimensiones deseadas para el mismo gráfico original según el modelo de cambio de tamaño indicado. |
| `returnedCount` | integer | Miembros de la cohorte original enviados a una ronda de correcciones. |
| `revenue` | number | Ingresos reconocidos en el período y la moneda indicados. |
| `reviewDates` | array | Fechas en orden cronológico en las que se registraron las previsiones de los hitos. |
| `reviewMonth` | integer | Mes en el que se revisa el calendario conjunto, contado desde el inicio. |
| `right` | object or integer or number | Lado derecho o distancia hacia dentro desde el límite derecho, en la unidad de coordenadas indicada. |
| `rightLabel` | string | Nombre del segundo lado o lado derecho de una comparación por pares. |
| `rightSampleCount` | integer | Número de muestras medidas en el lado derecho de un segmento emparejado. |
| `rightSuccessCount` | integer | Número de éxitos observados en el lado derecho de un segmento emparejado. |
| `rightSupport` | integer | Posición horizontal del apoyo derecho respecto al origen de la plataforma. |
| `riserCount` | integer | Número de contrahuellas del tramo recto de escalera con peldaños uniformes. |
| `riserHeight` | integer or number | Altura vertical uniforme de cada contrahuella de la escalera. |
| `ring` | integer | Anillo en el que se encuentra un elemento. |
| `rings` | array | Anillos alrededor de un núcleo o bandas concéntricas que se ensanchan desde un origen o centro. |
| `riskHolder` | string | Parte que asume el riesgo de la carga durante el desplazamiento indicado. |
| `role` | string | Función que se atribuye en su contexto a una persona, un estado externo o un componente de un argumento. |
| `roomDepth` | integer | Profundidad de la planta rectangular de una habitación, en la unidad de longitud indicada. |
| `roomWidth` | integer | Ancho de la planta rectangular de una habitación, en la unidad de longitud indicada. |
| `rotation` | integer or number | Giro con signo según la unidad angular y la convención de orientación definidas explícitamente. |
| `roof` | object | Cubierta situada sobre los pilares. |
| `rootLabel` | string | Nombre de la medida de inversión oculta que se representa como profundidad bajo la línea del suelo, por ejemplo, «Capital invertido hasta la fecha». |
| `rootValue` | number | Inversión oculta de una etapa, representada a escala como profundidad bajo la línea del suelo junto a su `value` visible. |
| `rounds` | array | Pasadas sucesivas por las mismas etapas que se repiten, en orden. |
| `roundLabels` | array | Un encabezado por ronda de un cuadro de eliminatorias, desde la primera ronda hasta la final. |
| `routeId` | string | Referencia exacta a una ruta continua con nombre. |
| `routes` | array | Rutas físicas o de servicio con nombre que conservan sus tramos en orden, o rutas alternativas asignadas a etapas concretas de un modelo de fiabilidad. |
| `routines` | array | Actividades recurrentes con nombre, primer vencimiento e intervalo de repetición. |
| `row` | integer or string | Fila de una celda. Puede ser un índice a partir de 0 o el identificador exacto de la fila, según lo que especifique el contrato. |
| `rotated` | boolean | Indica si una pieza rectangular se coloca con un cuarto de vuelta que intercambia sus dos dimensiones. |
| `rowAxis` | string | Etiqueta del eje de filas. |
| `rows` | array | Filas de una tabla o cuadrícula. |
| `ruleRegions` | array | Límites rectangulares de reglas que se evalúan de forma independiente en dos ejes numéricos definidos. |
| `runtimeVersion` | string | Referencia exacta a la versión del entorno de ejecución en una combinación de versiones compatibles entre sí. |
| `runtimeVersions` | array | Conjunto completo de etiquetas del eje de versiones del entorno de ejecución. |
| `satellites` | array | Elementos distribuidos alrededor de un núcleo. |
| `scale` | string | Indica si el gráfico evalúa por niveles o por puntuaciones. |
| `scenarioName` | string | Referencia exacta a uno de los escenarios indicados. |
| `scopeId` | string | Referencia exacta a un ámbito del árbol de herencia de configuración. |
| `scoreMax` | integer or number | Puntuación máxima posible. |
| `seats` | integer | Número real de sillas asignadas a una mesa en la distribución indicada. |
| `secondOnly` | integer | Población que pertenece exclusivamente al segundo conjunto en una instantánea de cobertura. |
| `selectedAdapter` | string | Versión exacta del adaptador que se compara en distintos entornos de ejecución. |
| `selectedClient` | string | Versión exacta del cliente que se compara en distintos entornos de ejecución. |
| `selectedId` | string | Identificador exacto del registro cuya relación medida se destaca. |
| `selectedLabel` | string | Encabezado del enunciado asociado al registro seleccionado. |
| `serviceDepth` | number | Distancia en línea recta que se extiende una zona de servicio hacia fuera desde un lado de la superficie ocupada. |
| `settingId` | string | Referencia exacta a uno de los parámetros de configuración indicados. |
| `settings` | array | Parámetros de configuración identificados con sus valores predeterminados en el ámbito raíz. |
| `settlementUnit` | string | Nombre exacto de la moneda nacional que se usa para comparar los costos de liquidación. |
| `sharePercent` | number | Participación de una parte en el total, expresada en porcentaje. El valor 1 representa el 1 %. |
| `shares` | integer | Número entero de unidades que posee un titular identificado en su clase de participación. |
| `sizeUnit` | string | Unidad común para el tamaño de los elementos. |
| `shelf` | string | Etiqueta exacta del estante en el que se coloca una serie de productos. |
| `shelves` | array | Niveles ordenados de los estantes en un planograma comercial. |
| `sideSeats` | integer | Número de asientos en cada uno de los dos bloques laterales de una fila. |
| `slabThickness` | integer | Espesor vertical del material representado en una sección. |
| `slackLabel` | string | Término para el tiempo calculado que puede retrasarse una línea de trabajo paralela sin desplazar la fecha de finalización, por ejemplo, «Holgura» o «Margen». |
| `spend` | number | Importe gastado según el criterio monetario común. |
| `spotRate` | number | Importe en moneda nacional por unidad de moneda extranjera para un escenario de cambio al contado. |
| `stack` | integer | Posición lateral de una pila en una bahía de estiba, contada a partir de 1. |
| `stacks` | integer | Número de posiciones para pilas a lo ancho de una bahía de contenedores. |
| `stops` | array | Paradas en orden de un itinerario de viaje. |
| `strands` | array | Identificadores distintos de las hebras continuas de una trenza, en su orden inicial. |
| `sheet` | object | Dimensiones originales de la hoja plana y unidad espacial común exacta. |
| `scores` | array | Puntuaciones de un candidato. |
| `scenarios` | array | Condiciones de funcionamiento con nombre o series alternativas de previsiones, en el orden indicado. |
| `scope` | array | Total acumulado que se debe alcanzar al final de cada período en un gráfico de trabajo completado (burn-up). Puede cambiar entre períodos. |
| `scopeLabel` | string | Encabezado del total acumulado al que se aproxima el trabajo completado en un gráfico de avance (burn-up). |
| `samples` | array | Observaciones numéricas originales identificadas con la indicación exacta del grupo al que pertenece cada una. |
| `sampleSize` | integer | Número de observaciones independientes evaluadas con una misma regla de muestreo de aceptación. |
| `section` | string | Sección a la que pertenece una tarea. |
| `sections` | array | Secciones ordenadas de un documento o perfil físico, con su función, contenido o geometría medida. |
| `setupDuration` | integer or number | Duración de cada preparación en el modelo de trabajo repetitivo indicado. |
| `segment` | integer | Segmento fijo que se destaca en un modelo con nombre. |
| `segments` | array | Sectores de un gráfico de anillo, sectores del mismo nivel de una rueda esquemática, segmentos de una contribución aditiva o de una composición que empareja recuentos y valores, o segmentos fijos de población de una curva de adopción. |
| `selectedIndex` | integer | Índice de la salida discreta o de la muestra de cobertura cuyo cálculo se destaca. |
| `sensitivities` | array | Variables de entrada inciertas de un análisis de sensibilidad que modifica una variable a la vez. Cada una incluye los valores bajo y alto probados y sus resultados. |
| `series` | array | Series de valores con nombre de un gráfico, con un valor por categoría. |
| `sequences` | array | Secuencias completas de símbolos identificadas con sus funciones y desplazamientos respecto al origen. |
| `sequence` | string | Símbolos exactos de una secuencia en el orden indicado. |
| `shearStress` | number | Componente simétrica con signo de la tensión cortante según la convención de caras ortogonales indicada. |
| `shearHeight` | integer | Altura común del límite entre el rotor y el cuerpo del cilindro respecto a la línea de referencia de apoyo de la llave. |
| `serviceId` | string | Referencia exacta a uno de los servicios indicados. |
| `services` | array | Servicios representados como tarjetas o identificados en los carriles de interrupciones. |
| `sessionCount` | integer | Número entero de sesiones registradas que comienzan en la parte superior de la página. |
| `sets` | array | Conjuntos con nombre, representados por contornos de pertenencia o por filas de pertenencia identificadas en una leyenda. |
| `sides` | array | Lados de una comparación. |
| `sites` | array | Ubicaciones con su posición y atributos como los volúmenes medidos o los horarios de trabajo exactos y los desfases respecto a UTC. |
| `side` | string | Bando al que pertenece una pieza de ajedrez en la posición indicada del tablero, o lado de una comparación por pares al que pertenece un elemento. |
| `slopes` | array | Acumulaciones representadas como pendientes de una misma ladera, cada una con la cantidad que se añade por período y su profundidad crítica. |
| `slots` | array | Franjas horarias a lo largo del lateral de una cuadrícula de calendario. |
| `softLabel` | string | Encabezado de los elementos blandos de un marco de análisis que distingue entre elementos duros y blandos. |
| `solutions` | array | Soluciones propuestas vinculadas a oportunidades concretas. |
| `species` | string | Identidad de la partícula, elegida entre las admitidas. |
| `span` | object | Subintervalo de una serie de períodos ordenados, definido por los nombres exactos de los extremos `start` y `end`. |
| `standingPercent` | integer | Porcentaje entero de un elemento que sigue en pie respecto a su estado intacto. El valor 100 indica que está intacto. |
| `spins` | array | Ocupaciones de espín de un orbital según la convención indicada. |
| `spools` | array | Partidas dibujadas como carretes de hilo, cada una con su cantidad original y la que queda. |
| `standard` | string | Nombre de la norma, regla o práctica que permite conservar el avance logrado con una mejora. |
| `stage` | string | Etapa en la que se encuentra un elemento. |
| `stages` | array | Etapas de un proceso, ciclo, embudo o recorrido. |
| `stageNames` | array | Encabezados traducidos de las etapas fijas de un marco de análisis, en el orden de las etapas. |
| `stations` | array | Estaciones con nombre de un esquema de viaje o referencias exactas a estaciones en el orden en que se recorre la ruta. |
| `stackLabel` | string | Contenido del conjunto examinado que se dibuja como un pajar, por ejemplo, «Pagos con tarjeta analizados». |
| `stitchCount` | integer | Número de posiciones de bucle en el fragmento representado de cada pasada de hilo. |
| `start` | integer or number or string | Extremo inicial de un intervalo. Puede ser una fecha tal como se escribió, una cota numérica o el índice entero de una posición. |
| `startCount` | integer | Número de unidades originales que llegan al primer punto de inspección de una cohorte cerrada. |
| `startLabel` | string | Nombre del punto de inicio de una ruta, en correspondencia con el `outcome` al que llega. |
| `stateCode` | string | Clave exacta de dos letras del estado en el atlas geográfico indicado. |
| `startMinute` | integer | Minutos transcurridos desde la medianoche local hasta el inicio de un horario de trabajo recurrente. |
| `startPercent` | number | Valor inicial del límite indicado, en puntos porcentuales. El valor 1 representa el 1 %. |
| `states` | array | Estados definidos en una máquina de estados o en una cohorte con dos clasificaciones emparejadas. |
| `stats` | array | Indicadores complementarios. |
| `status` | string | Texto del estado. |
| `statusLabel` | string | Encabezado de la columna de estados. |
| `staves` | array | Factores puntuados que se dibujan como duelas de un barril. La altura de cada una corresponde a su puntuación y la más corta determina el nivel que retiene el barril. |
| `steps` | array | Pasos de un proceso. |
| `systems` | array | Sistemas, recursos o responsabilidades a los que tienen acceso distintas personas, cada uno con el número entero de titulares de ese acceso. |
| `stones` | array | Piedras negras o blancas identificadas y situadas en intersecciones exactas de un tablero finito completo. |
| `strategies` | array | Acciones propuestas con referencias exactas a los factores que combinan. |
| `safetyStock` | integer or number | Cantidad de reserva que se mantiene al recibir un pedido en el modelo de inventario indicado. |
| `strengths` | object | Cuadrante de fortalezas. |
| `strings` | array | Conjunto completo y ordenado de cuerdas del instrumento, cada una con su estado indicado de cuerda pisada, al aire o silenciada. |
| `submittedCount` | integer | Tamaño de la cohorte original que entra en el proceso de revisión indicado. |
| `sunElevation` | number | Ángulo del Sol en grados sobre el horizonte en el plano perpendicular a la pared. |
| `supplier` | string | Identificador exacto del proveedor común a varias categorías de gasto. |
| `supplierId` | string | Referencia exacta al proveedor asignado originalmente a una tarea. |
| `suppliers` | array | Proveedores identificados en un modelo de cobertura uno a uno. |
| `supportedCombinations` | array | Lista completa de las combinaciones permitidas de versiones exactas que pueden usarse simultáneamente. |
| `swingLength` | integer | Alcance radial de un panel con bisagras a lo largo del arco de giro indicado. |
| `tables` | array | Mesas situadas en coordenadas exactas, con la superficie que ocupa cada una y su número de sillas en la distribución de la sala. |
| `taktSeconds` | number | Segundos de producción disponibles por cada unidad requerida. |
| `targetDate` | string | Fecha fijada como objetivo independiente para el hito. |
| `tariffPeriods` | array | Intervalos de tiempo contiguos a lo largo de un mismo día, con los precios unitarios exactos indicados. |
| `thickness` | number | Espesor del material o profundidad radial de la estructura, en la unidad espacial indicada. |
| `threshold` | integer | Valor numérico de corte que define el límite de una distribución o de una aprobación. |
| `timing` | object | Conjunto completo de duraciones transcurridas y su unidad común. |
| `thresholds` | array | Límites ordenados de una política que se usan para clasificar los estados medidos. |
| `tiersHigh` | integer | Número máximo de niveles de contenedores que pueden sostenerse apilados verticalmente. |
| `time` | number | Instante de la observación o el suceso en una línea de tiempo común definida explícitamente. |
| `tooCheap` | number | Proporción de encuestados que consideran demasiado bajo un precio determinado. |
| `tooExpensive` | number | Proporción de encuestados que consideran demasiado alto un precio determinado. |
| `topHeight` | integer | Altura a la que se sitúa el borde superior de una pantalla vertical. |
| `tradedUnits` | integer | Volumen negociado en una sesión de mercado observada. |
| `transientRate` | number | Margen de contribución neto por habitación vendida a clientes individuales. |
| `turns` | integer | Número de vueltas completas en un modelo geométrico. |
| `variantCount` | integer | Total de sujetos observados en el grupo de un experimento que recibe la variante. |
| `variantSuccesses` | integer | Conversiones observadas en el grupo que recibe la variante. |
| `versions` | array | Versiones de hardware o software con los límites exactos de sus períodos de soporte. |
| `verticalRise` | integer | Altura vertical que se gana a lo largo de un tramo de rampa. |
| `viewpoints` | array | Posiciones de observación en una sección que muestra las líneas de visión. |
| `volatility` | number | Desviación estándar del rendimiento en el mismo horizonte temporal, expresada en porcentaje. |
| `volumeDivisor` | number | Volumen del paquete por unidad de masa volumétrica según la regla de envío indicada. |
| `voteWeight` | integer | Peso de voto entero que controla una persona con nombre que interviene en la aprobación. |
| `walkSeconds` | number | Tiempo en segundos que tarda en desplazarse el operador después del paso actual. |
| `warpEnds` | array | Hilos longitudinales de la urdimbre identificados y ordenados en el esquema de entrelazado local. |
| `watts` | number | Carga eléctrica prevista en la planificación, en vatios. |
| `weftPicks` | array | Pasadas transversales de la trama identificadas y ordenadas en el esquema de entrelazado local. |
| `subcauses` | array | Factores que contribuyen a una causa y se sitúan un nivel por debajo de ella en un análisis de causa y efecto. Cada uno explica por qué se produce esa causa. |
| `subject` | object | Objeto de la descripción o evaluación. |
| `subjectLabel` | string | Encabezado del tema común. |
| `peerLabel` | string | Nombre del grupo de referencia con el que se compara al sujeto evaluado. |
| `subtext` | string | Línea que aparece bajo el título del diagrama. |
| `suffix` | string | Unidad o indicador de magnitud que sigue a un número. |
| `support` | string | Proceso o sistema interno que permite prestar el servicio en una etapa del recorrido. |
| `supportEnd` | string | Fecha de fin del soporte establecido para una versión, excluida del período de cobertura. |
| `supportLabel` | string | Nombre traducido del grupo de actividades de apoyo de una cadena de valor, que se indica junto con los títulos traducidos de los bloques. |
| `supports` | array | Fuentes con nombre de las que depende una entidad, cada una con su cantidad y la indicación de si se mantiene, está en riesgo o se ha perdido. |
| `supportActivities` | array | Actividades de apoyo de una cadena de valor de arriba abajo, cada una con su título y su participación indicada. |
| `symbols` | array | Definiciones exactas de los símbolos de una gramática de unidades léxicas, como literales o referencias opacas a símbolos no terminales. |
| `targetLabel` | string | Nombre de los valores objetivo o previstos, por ejemplo, junto a la meta de un indicador o sobre una columna del plan. |
| `targetLevel` | string | Nombre exacto del nivel que se pretende alcanzar para un elemento. |
| `targetPeriod` | string | Categoría exacta que fija el plazo de finalización del trabajo y se marca a lo largo del gráfico. |
| `system` | object | Sistema que describe un diagrama de contexto. |
| `target` | integer or number | Cantidad de referencia con la que se compara un valor medido. |
| `targetPercent` | number | Porcentaje objetivo de un intervalo de tiempo. El valor `99.9` representa el 99,9 %. La diferencia hasta el 100 % es el margen permitido. |
| `tieBreak` | string | Regla explícita de desempate cuando los restos calculados en una asignación son exactamente iguales. |
| `teeth` | integer | Número real de dientes de un engranaje. |
| `tags` | array | Etiquetas en forma de cápsula de un elemento. |
| `takeaways` | array | Conclusiones principales numeradas. |
| `tasks` | array | Tareas de una lista de verificación, matriz o calendario, o líneas de trabajo con nombre y estimaciones del tiempo de finalización. |
| `terms` | array | Partes de una expresión o ecuación en el orden de lectura original. |
| `text` | string | Texto de una celda o nota. |
| `thought` | string | Lo que piensa la persona en una etapa del recorrido. |
| `threats` | object | Cuadrante de amenazas. |
| `tier` | integer | Nivel que se destaca. |
| `tierName` | string | Nombre del nivel de la gama al que pertenece una oferta. |
| `timeUnit` | string | Nombre de la unidad de tiempo común para las cantidades de un modelo temporal. |
| `timeToPlateau` | string | Tiempo que tarda un elemento en llegar a la meseta de productividad y generalizar su uso, elegido de una escala fija. |
| `timeToPlateauLabel` | string | Encabezado traducido de la leyenda del tiempo hasta la meseta de productividad, que se indica junto con los nombres traducidos de las etapas. |
| `timeReference` | string | Referencia temporal común para los sucesos medidos o los intervalos de observación. |
| `timeRange` | object | Intervalo de tiempo seleccionado en un eje temporal común. El inicio y el fin se expresan mediante las coordenadas numéricas de ese eje o fechas exactas del calendario. |
| `timers` | array | Intervalos de temporización asociados a referencias exactas de mensajes. |
| `tiers` | array | Niveles de precios. |
| `tiles` | array | Partes de un mapa de árbol con áreas proporcionales a sus valores, cada una con el nombre de su grupo. |
| `title` | string | Encabezado de una tarjeta, un bloque o el diagrama completo. |
| `to` | string | Identificador exacto del registro de destino de una relación u operación. |
| `todayDoor` | integer | Número de la casilla de la cuenta atrás correspondiente al día actual, contado a partir de 1. |
| `toCardinality` | string | Número de instancias de la entidad `to` que participan en una relación. |
| `tone` | string | Color de un elemento que transmite un significado. |
| `topLeft` | string | Etiqueta del cuadrante superior izquierdo. |
| `topRight` | string | Etiqueta del cuadrante superior derecho. |
| `tools` | array | Funciones representadas como herramientas de una multiherramienta. El grado de apertura de cada una indica su nivel de adopción. |
| `topic` | string | Tema central de un mapa mental. |
| `topic` | string | Canal en el que publica un productor o del que lee un consumidor, indicado en la conexión correspondiente. |
| `totalCount` | integer | Número entero total de elementos del conjunto examinado. |
| `totalLabel` | string | Etiqueta de un total calculado. |
| `touchpoints` | array | Puntos en los que la persona entra en contacto con el producto en una etapa del recorrido. |
| `tracks` | array | Secuencias paralelas de pasos. |
| `trackedCount` | integer | Número entero de integrantes del grupo observado en un nivel concreto. |
| `trackedLabel` | string | Nombre del grupo cuya proporción se sigue a lo largo de los distintos niveles. |
| `traits` | array | Rasgos enumerados para uno de los lados. |
| `turn` | string | Bando al que le corresponde mover en la posición indicada de un tablero finito. |
| `turnLabel` | string | Encabezado de `turn`, que identifica al bando cuyo reloj está en marcha o al que le toca mover, por ejemplo, «Su turno». |
| `transitions` | array | Transiciones entre estados, cada una desde un identificador de estado exacto hasta otro, con recuentos de una cohorte emparejada. |
| `unalignedLabel` | string | Significado de una marca desalineada en la leyenda, por ejemplo, «Sin alinear» en el idioma de la solicitud. |
| `unavailable` | integer | Unidades enteras de la capacidad (`capacity`) de una persona que no se pueden usar durante el período, por ejemplo, días de permiso. |
| `unavailableLabel` | string | Encabezado que identifica las unidades de capacidad que no se pueden usar, por ejemplo, «Permisos». |
| `uncapturedLabel` | string | Texto que identifica las observaciones contabilizadas por debajo del menor precio o umbral indicado, a las que no llega ningún nivel, por ejemplo, «Excluidos por el precio». |
| `unknownLabel` | string | Etiqueta visible para las observaciones no disponibles o sin especificar, que se distinguen de un valor conocido de cero. |
| `unions` | array | Parejas de progenitores con la relación exacta de hijos de cada una. |
| `unit` | string | Unidad de los valores. |
| `uniformLoad` | number | Magnitud positiva de una carga que actúa uniformemente sobre el tramo representado en el modelo. |
| `unitDuration` | integer or number | Tiempo de procesamiento por unidad entera en el modelo de trabajo indicado. |
| `unitValue` | number | Cantidad que representa cada marca de un gráfico de unidades (ficha, pieza o bloque), con el mismo prefijo y orden de magnitud que los valores a los que divide sin dejar resto. |
| `utilizationLabel` | string | Encabezado de la proporción calculada y redondeada de la capacidad que se usa o está en línea, por ejemplo, «En funcionamiento (redondeado)». |
| `unitPrice` | integer or number | Importe monetario no negativo cobrado por unidad dentro de un tramo de consumo o en un modelo lineal de costos. |
| `variableCost` | integer | Costo variable no negativo por unidad en el modelo indicado, expresado en subunidades monetarias enteras. |
| `value` | integer or number or string | Cantidad representada. Es un número o recuento de unidades enteras si se dibuja a escala y un texto si se muestra tal como se escribió. |
| `viewportHeight` | integer | Altura en píxeles de la parte de la página visible inicialmente, antes de desplazarse. |
| `valueLabel` | string | Encabezado de los valores, por ejemplo, la magnitud que representa el tamaño de una burbuja o el tramo de datos reales de una previsión. |
| `values` | array | Un valor por columna, opción, categoría o muestra indexada. |
| `variables` | array | Definiciones de las entradas booleanas en el orden indicado. |
| `verdict` | string | Conclusión de una evaluación. |
| `vertices` | array | Vértices ordenados de un polígono plano en el sistema de coordenadas indicado. |
| `via` | string | Protocolo o tiempo que indica cómo llega una solicitud de un punto al siguiente, mostrado en la conexión entre ambos. |
| `vitalStatus` | string | Indicación de si una persona vive o ha fallecido, aunque se desconozcan las fechas. |
| `wait` | integer or number | Tiempo de espera desde el fin de la actividad anterior hasta el inicio de la actual, en la unidad común de las actividades. |
| `wholeLabel` | string | Encabezado de una cantidad total que se representa junto a otra menor, por ejemplo, «Todas las fuentes de datos». |
| `weakPeriod` | string | Nombre exacto del período en el que se añade una capa frágil, que se señala dentro de una acumulación. |
| `weaknesses` | object | Cuadrante de debilidades. |
| `weight` | integer | Peso de un criterio en un total ponderado, expresado como porcentaje entero. |
| `weights` | array | Cantidades con nombre situadas en las posiciones indicadas de un plano de dos ejes. Cada una atrae al centro ponderado calculado en proporción a su magnitud. |
| `weekdays` | array | Nombres visibles de los siete días de la semana, de lunes a domingo. |
| `weekdayIndex` | integer | Índice de 0 a 6 en la secuencia indicada de lunes a domingo. |
| `words` | array | Apariciones exactas de las palabras en el orden original. Solo se incluyen las funciones gramaticales indicadas y las referencias de dependencia cuando el modelo las utiliza. |
| `winner` | string | Referencia exacta al competidor que ganó el encuentro según el resultado indicado. |
| `winnerScore` | string | Resultado del ganador de un encuentro, tal como se escribió. |
| `workingDaysDue` | integer | Número de días computables que se deben contar después de la recepción. |
| `workingWeekdays` | array | Días de la semana que el calendario cuenta normalmente como laborables, indicados mediante sus números de orden. |
| `workstreamId` | string | Referencia exacta a una de las líneas de trabajo indicadas. |
| `x` | integer or number or string | Posición o componente del desplazamiento en el eje horizontal. Puede ser un nivel con nombre o un número si se dibuja a escala. |
| `voltage` | integer or number | Diferencia de potencial eléctrico expresada en voltios. |
| `width` | integer or number | Extensión horizontal de una figura espacial o de la caja de una línea de texto renderizada, en la unidad de coordenadas indicada. |
| `workstreams` | array | Líneas de trabajo paralelas identificadas con un calendario que abarca lugares ordenados. |
| `xLower` | integer | Límite horizontal inferior de la región de una regla definida en dos ejes. |
| `xUpper` | integer | Límite horizontal superior de la región de una regla definida en dos ejes. |
| `yearIndex` | integer | Año transcurrido desde la fecha de inversión, contado a partir de 1. |
| `yLower` | integer | Límite vertical inferior de la región de una regla definida en dos ejes. |
| `yUpper` | integer | Límite vertical superior de la región de una regla definida en dos ejes. |
| `zIndex` | integer | Nivel entero de apilamiento CSS distinto de `auto` dentro del contexto de apilamiento del elemento padre de una caja posicionada. |
| `treadDepth` | integer or number | Profundidad horizontal de la huella de cada peldaño en el tramo de escalera indicado. |
| `top` | integer or number | Distancia hacia dentro desde el límite superior del original, en la unidad de coordenadas indicada. |
| `waypoints` | array | Coordenadas espaciales identificadas o referencias exactas y ordenadas a esas coordenadas según el contrato de la ruta. |
| `xAxis` | object | Eje horizontal. |
| `xReversed` | boolean | Indica que los valores del eje horizontal aumentan hacia la izquierda, como en la matriz clásica de crecimiento y participación. Los datos y su significado se mantienen. |
| `xSplit` | number | Punto en el que una línea divisoria cruza el eje horizontal, expresado en la escala numérica del propio eje. |
| `y` | integer or number or string | Posición o componente del desplazamiento en el eje vertical. Puede ser un nivel con nombre o un número si se dibuja a escala. |
| `yAxis` | object | Eje vertical. |
| `zones` | array | Intervalos con nombre que se sombrean a lo largo de una escala numérica. |
| `zone` | object | Único intervalo adecuado de una escala numérica, ni demasiado bajo ni demasiado alto, con su etiqueta y los límites `start` y `end`. |
| `ySplit` | number | Punto en el que una línea divisoria cruza el eje vertical, expresado en la escala numérica del propio eje. |
| `lowerQuartile` | number | Percentil 25 de una distribución. |
| `median` | number | Valor central de una distribución. |
| `upperQuartile` | number | Percentil 75 de una distribución. |
| `upperMultiple` | number | Valor máximo del intervalo de estimación en un hito, expresado como múltiplo del valor final o de referencia. |
| `lowerMultiple` | number | Valor mínimo del intervalo de estimación en un hito, expresado como múltiplo del valor final o de referencia. |
| `estimateMultiple` | number | Estimación realizada en un hito, expresada como múltiplo del valor final o de referencia. |
| `conditions` | array | Nombres ordenados de las condiciones booleanas. |
| `rules` | array | Casos de decisión que no se solapan, cada uno con sus pruebas y una acción indicada. |
| `tests` | array | Un requisito por cada condición booleana, en orden. Puede exigir sí (`yes`), no (`no`) o admitir cualquier valor (`any`). |
| `sources` | array | Nombres ordenados de los orígenes de los flujos medidos. |
| `destinations` | array | Nombres ordenados de los destinos de los flujos medidos. |
| `year` | string | Año al que corresponde una entrada. |
| `roles` | array | Funciones con nombre que asignan responsabilidades en una matriz RACI. |
| `assignments` | array | Letras de responsabilidad en el orden establecido de las funciones, o salidas booleanas asignadas a combinaciones exactas de bits de entrada. |
| `operator` | string | Operación indicada para una puerta booleana o para combinar los factores de un nodo en un árbol de factores. El nodo puede multiplicar (`times`), sumar (`plus`), restar (`minus`) o dividir (`divide`). Las hojas requieren el valor `none`. |
| `outputLabel` | string | Nombre de la salida calculada de una puerta booleana. |
| `axes` | array | Dimensiones numéricas ordenadas con las escalas indicadas para cada una. |
| `driving` | array | Fuerzas que favorecen el cambio especificado. |
| `restraining` | array | Fuerzas que se oponen al cambio especificado. |
| `drivingLabel` | string | Encabezado del lado de las fuerzas que favorecen el cambio especificado. |
| `restrainingLabel` | string | Encabezado del lado de las fuerzas que se oponen al cambio especificado. |
| `strength` | integer | Intensidad de una fuerza o relación, expresada como número entero en la escala ordinal indicada. |
| `strengthLevels` | array | Nombres de los grados de intensidad en la escala ordinal, del más débil al más fuerte. |
| `placed` | boolean | Indica si una pieza del conjunto está en su sitio o falta. |
| `placedLabel` | string | Nombre del estado de las piezas que están en su sitio, tal como aparece en la leyenda. |
| `missingLabel` | string | Nombre del estado de las piezas que faltan, tal como aparece en la leyenda. |
| `placedCount` | integer | Número entero de piezas de un grupo que están en su sitio. |
| `missingCount` | integer | Número entero de piezas de un grupo que aún faltan. |
| `missed` | integer | Número entero de elementos de un grupo que quedaron fuera al cumplirse el plazo. |
| `missedLabel` | string | Nombre del estado de los elementos que quedaron fuera al cumplirse el plazo, por ejemplo, «Perdieron el barco». |
| `shipped` | integer | Número entero de elementos de un grupo que llegaron a tiempo para el cierre. |
| `shippedLabel` | string | Nombre del estado de los elementos que llegaron a tiempo para el cierre, por ejemplo, «Incluidos en la versión». |
| `doneLabel` | string | Nombre del estado de los pasos terminados, tal como aparece en la leyenda. |
| `pendingLabel` | string | Nombre del estado de los pasos pendientes, tal como aparece en la leyenda. |
| `currentMember` | string | Nombre exacto del miembro al que le corresponde el turno actual en una rotación. |
| `availableLabel` | string | Nombre del estado de los miembros disponibles para cubrir su turno, tal como aparece en la leyenda. |
| `awayLabel` | string | Nombre del estado de los miembros ausentes durante su turno, tal como aparece en la leyenda. |
| `threat` | string | Amenaza inicial que se enfrenta a una serie de defensas. |
| `loss` | string | Daño que se produce cuando un peligro supera todas las defensas. |
| `lostLabel` | string | Encabezado de las unidades que un embudo pierde entre etapas y que se reúnen en un mismo lugar, por ejemplo, «Descartados» o «No contratados». |
| `lossAmount` | number | Pérdida monetaria o de magnitud comparable asociada a un solo suceso. |
| `hazard` | object | Fuente de daño potencial en un análisis de riesgos de tipo corbatín (bow-tie). |
| `topEvent` | object | Pérdida de control sobre un peligro, que se distingue de sus posibles consecuencias. |
| `consequences` | array | Posibles resultados de un suceso de pérdida de control. |
| `barriers` | array | Controles de prevención o recuperación asignados a rutas concretas de causas o consecuencias. |
| `path` | string | Identificador exacto de la ruta de causas o consecuencias a la que pertenece una barrera. |
| `times` | array | Límites temporales en orden estrictamente creciente. Cada par de límites consecutivos delimita un intervalo de observación de la señal. |
| `trajectories` | array | Trayectorias completas de las cohortes por todas las etapas con nombre. Se conservan los nodos exactos de cada trayectoria y el recuento correspondiente al recorrido completo. |
| `vectors` | array | Componentes cartesianas con nombre y signo de una misma magnitud, dibujadas a una escala euclídea común. |
| `flows` | array | Transferencias de material entre las reservas acumuladas y los límites explícitos del modelo, cada una identificada por la válvula que regula su caudal. |
| `polarity` | string | Influencia causal positiva (`positive`) o negativa (`negative`). Al cambiar el origen, el destino varía en el mismo sentido o en el opuesto, manteniendo constantes las demás influencias. |
| `windowSize` | integer | Número de observaciones consecutivas que se usan en un cálculo móvil retrospectivo. |
| `window` | string | Ámbito de observación o intervalo de tiempo común de los intercambios medidos entre pares. |
| `windowDays` | integer | Duración en días enteros del intervalo de tiempo al que se aplica un objetivo o margen permitido. |
| `terminals` | array | Terminales eléctricos con nombre de una red de resistencias. |
| `triangles` | array | Triángulos que forman una malla, cada uno con tres referencias exactas a nodos. |
| `resistors` | array | Resistencias identificadas de valor positivo y funciones que se les asignan entre las admitidas por la red. |
| `focalLength` | integer or number | Distancia focal o distancia al plano de proyección en el modelo óptico ideal indicado, en la unidad espacial común. |
| `objectDistance` | number | Distancia del objeto al plano óptico de una lente delgada ideal. |
| `objectHeight` | number | Altura del objeto sobre el eje óptico, en la unidad espacial común del modelo de lente. |
| `exons` | array | Intervalos genómicos de los exones o referencias exactas y ordenadas de un transcrito a esos intervalos. |
| `transcripts` | array | Isoformas completas con la secuencia exacta de exones que compone cada una. |
| `strand` | string | Sentido de transcripción genómica, positivo (`plus`) o negativo (`minus`), según una convención de coordenadas definida explícitamente. |
| `pressure` | integer or number | Presión de un estado termodinámico. |
| `pressureUnit` | string | Unidad exacta indicada para la presión de los estados. |
| `volume` | integer or number | Volumen físico. |
| `volumeUnit` | string | Unidad exacta indicada para el volumen físico. |
| `compressionRatio` | integer or number | Cociente entre el volumen inicial del gas y su volumen final durante la compresión. |
| `heatPressureRatio` | integer or number | Relación entre las presiones posterior y anterior al aporte de calor a volumen constante indicado. |
| `policies` | array | Fragmentos alternativos de las reglas que rigen un proceso. |
| `activity` | object | Única tarea activa indicada. |
| `completion` | object | Tarea que se ejecuta a continuación en el curso normal del proceso. |
| `handler` | object | Tarea condicional de gestión de un evento. |
| `cancelActivity` | boolean | Indica si un evento asociado a una actividad pone fin a esa actividad. |
| `pallet` | object | Superficie rectangular útil de apoyo. |
| `cartons` | array | Paquetes rectangulares identificados y dispuestos en una sola capa, con sus dimensiones originales, posición en el plano y orientación. |
| `parameter` | number | Parámetro sin unidades del método indicado para construir una curva. |
| `samplingRate` | integer or number | Número de muestras por unidad de tiempo en un muestreo uniforme. |
| `frequency` | integer or number | Número de ciclos por unidad de tiempo. |
| `signals` | array | Modelos analíticos identificados de las señales. |
| `density` | integer or number | Masa por unidad de volumen de un material homogéneo especificado. |
| `densityUnit` | string | Unidad exacta indicada para la masa por unidad de volumen. |
| `baseline` | integer or number | Separación entre los centros ópticos de las cámaras en el modelo estereoscópico indicado. |
| `backlog` | object | Etapa en la que esperan los elementos antes de un cuello de botella, con su etiqueta y el número entero de elementos en espera. |
| `constraint` | object | Cuello de botella por el que pasa una cola, con su etiqueta y su capacidad por unidad de tiempo indicada. |
| `passed` | object | Etapa a la que llegan los elementos tras superar un cuello de botella, con su etiqueta y el número entero de elementos que han pasado. |
| `closed` | boolean | Indica si en este momento no pasa nada por un canal y, por tanto, no se le asigna una tasa de flujo. |
| `tubes` | array | Recipientes de una misma gradilla, cada uno lleno hasta el valor indicado en relación con su propio objetivo. |
| `concluded` | boolean | Indica si una prueba o un programa ha concluido o sigue en curso. |
| `concludedLabel` | string | Nombre del estado de finalización en los términos de la solicitud. Se indica si algún elemento ha concluido. |
| `controls` | array | Medidas de protección con nombre que sostienen un mismo elemento, cada una con la indicación de si está intacta o cortada. |

## Opciones

| Nombre | Tipo | Significado |
| --- | --- | --- |
| `accent` | color | Único color de acento, asignado por el tema. |
| `accents` | colors | Un color de acento por lado o serie, asignado por el tema. |
| `alignment` | choice | Opción compartida que define la alineación del texto. |
| `avatarShape` | choice | Opción compartida que define la forma del avatar. |
| `borderWeight` | choice | Opción compartida que define el grosor del borde de las tarjetas. |
| `cardFill` | choice | Opción compartida que define el relleno de las tarjetas. |
| `cardShape` | choice | Opción compartida que define el radio de las esquinas de las tarjetas. |
| `colors` | choice | Opción compartida que permite usar un solo color de acento o un color por elemento. |
| `columns` | number | Opción compartida que fija el número de columnas de la cuadrícula. |
| `finish` | choice | Opción compartida que define el material. |
| `iconPaint` | choice | Opción compartida que define el relleno de los iconos. |
| `iconShape` | choice | Opción compartida que define la forma de la insignia que contiene el icono. |
| `iconShell` | boolean | Opción compartida que activa o desactiva el soporte blanco alrededor de la insignia del icono. |
| `iconSize` | choice | Opción compartida que define el tamaño de la insignia del icono. |
| `lineStyle` | choice | Opción compartida que define el patrón de trazo de los conectores. |
| `lineWeight` | choice | Opción compartida que define el grosor de las líneas. |
| `markerKind` | choice | Opción compartida que define el tipo de marcador de los hitos. |
| `markerSize` | choice | Opción compartida que define el tamaño de los marcadores de los hitos. |
| `palette` | colors | Opción compartida que define la paleta de colores del estilo. |
| `shadow` | choice | Opción compartida que define la sombra de las tarjetas. |
| `spacing` | choice | Opción compartida que define el espaciado. |
| `totals` | boolean | Indica si se muestran los totales calculados. |
| `typography` | choice | Opción compartida que define la escala tipográfica. |
