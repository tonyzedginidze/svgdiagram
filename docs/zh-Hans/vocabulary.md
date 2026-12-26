# 字段与选项约定

[返回中文指南](../zh-Hans.md) · [贡献指南](./contributing.md) · [英文词表](../vocabulary.md)

本页列出稳定版图表模板的内容字段和选项名称。模型会在每个响应结构定义中读取这些名称，开发者和审阅者也要跨模板使用它们。因此，同一个概念在所有模板中都用同一个名称。

下表是[英文词表](../vocabulary.md)的中文对照版。`designVocabularyIssues` 从英文词表读取约定。运行 `npm run check -- <id>` 即可调用 `node bin/svgdiagram.js check` 检查模板。使用未收录的名称、为已有名称指定未列出的类型，或修改共享选项中标签和默认值以外的属性，都会导致检查失败。开发模板的完整流程见[贡献指南](./contributing.md)。

## 命名规则

- 一个名称只表示一个概念。只有含义相同、数据形式不同的字段才能列出多种类型。例如，按比例绘制的 `value` 是数值，按原样显示的 `value` 是文本。
- 新增名称前，先确认下表中是否已有对应概念。确实没有时，才在提交新模板的同一次改动中补充名称、类型和含义。
- 根据用途选择标题或标签字段。
  - `title` 是卡片、内容块或整张图的标题。
  - `name` 是独立对象的名称，如人名、方案名、选项名、集合名、泳道名或组名。
  - `label` 是卡片以外的图形标记上的短文本，如节点、连线、条形、扇区、事件、统计指标或坐标轴的标签。
- 上述标题或名称下的辅助文字，不论长短，都用 `description`。具体长度由字段限制和填写说明规定。在某一条目下分条列出的辅助短语用 `points`。
- 名称要反映字段在结构中的作用。例如，主示例即使写的是受众和渠道，表示分支和标签的字段也应使用 `branches` 和 `tag`，而非 `audiences` 和 `channel`。只有当模板的主题固定时，才用与该主题相关的名称，如特定框架的组成部分、推荐用语和应避免的用语。
- 集合用所含条目的复数形式命名，如 `steps`、`nodes`、`stages`。成对的角色分别命名，如 `pros` 和 `cons`、`dos` 和 `donts`。角色或列上方的标题用 `<role>Label`，如 `prosLabel`、`statusLabel`。
- 范围的起止用 `start` 和 `end`。连线的起点和终点用 `from` 和 `to`，取值是相应节点的 `id`。
- 从固定集合中选择的变体用 `kind`，表示特定含义的颜色用 `tone`。状态文字用 `status`，对应的颜色用 `tone`。
- 共享样式选项应从 `DESIGN_STYLE_OPTIONS`、`LINE_STYLE_OPTIONS`、`TIMELINE_STYLE_OPTIONS`、`GRID_STYLE_OPTIONS` 和 `PERSON_STYLE_OPTIONS` 原样展开。模板只能改动两项内容。一是标签，用来说明选项在当前模板中控制什么，如 `Sub-item markers`（子项标记）。二是默认值，可根据构图需要调整，例如蜿蜒的路线图用虚线表示路径更清楚。共享选项集中没有的选项也列在下方的[选项](#选项)表中。

## 内容字段

| 名称 | 类型 | 含义 |
| --- | --- | --- |
| `ab` | string | 第一个集合与第二个集合重叠区域的标签。 |
| `aboveLabel` | string | 图例中对参考线上方标记的说明，例如“亏损”。 |
| `absoluteColumn` | boolean | 复制公式时是否保持给定的列坐标不变。 |
| `absoluteRow` | boolean | 复制公式时是否保持给定的行坐标不变。 |
| `acceptanceNumber` | integer | 在给定的验收抽样规则下，允许检出的最大缺陷数。 |
| `ac` | string | 第一个集合与第三个集合重叠区域的标签。 |
| `accessSide` | string | 设备占地区域中朝向指定墙面的一侧。检修区从这一侧向外延伸。 |
| `accurateWithin` | number | 一组观测结果仍可判为准确时，平均落点与中心之间允许的最大距离。使用统一的距离单位。 |
| `acquisitionCost` | number | 获取同一批客户的成本，计量口径与该批客户后续的边际贡献一致。 |
| `active` | array | 组内当前在办事项的规模，按各事项的开始顺序排列，每项对应一个标记。 |
| `activeCount` | integer | 组内正在使用的单元数量，取整数，不得超过该组的 `capacity`。 |
| `actualCost` | number | 截至报告日实际发生的累计支出。 |
| `actualCount` | integer | 实际完成的数量，取整数，计量口径与计划数量一致。 |
| `added` | integer | 一个周期内新增到工作范围中的工作量，取整数，与同期完成的工作量对照。 |
| `adoptionPercent` | number | 目标用户或账户中使用某项功能的百分比，1 表示 1%。省略表示该功能尚未可用。 |
| `actualMass` | number | 包裹或包装件的实测质量。 |
| `ad` | string | 第一个集合与第四个集合重叠区域的标签。 |
| `accounts` | array | 一组完整、有限的记账分录涉及的总账科目，每个科目都有标识。 |
| `accountId` | string | 对该笔分录所记入的总账科目的精确引用。 |
| `action` | string | 用户在旅程某一阶段所采取的行动。 |
| `actors` | array | 上下文图中使用该系统的人员或客户端。 |
| `adapterVersion` | string | 在多项版本必须同时兼容的组合中，对指定适配器版本的精确引用。 |
| `adapterVersions` | array | 适配器版本轴上的全部标签。 |
| `addressableCount` | integer | 按指定分类判定为可处理的记录数，属于记录总数的一部分。 |
| `ageIndex` | integer | 同一起始批次内的发展期序号，从 1 开始。 |
| `ageMonths` | integer | 某项事物已存在或尚未结清的整月数。 |
| `ages` | array | 当前各项工作已经持续的整天数，按请求中的顺序排列，每项对应一个标记。 |
| `agents` | array | 资源偏好模型中指定的各参与方，每一方都有标识。 |
| `ageRange` | object | 在共用年龄轴上选定的精确年龄区间。 |
| `after` | object or string or number | 对比中代表变化后状态的一侧，或某一行变化后的值。按比例绘制时使用数值。 |
| `afterLabel` | string | 前后对比图的图例中表示变化后状态的名称。 |
| `aisle` | integer | 仓储通道编号，从 1 开始。 |
| `aisleClearance` | integer | 从抽屉闭合时的前面板沿抽拉方向量到净空边界平面的距离。 |
| `aisles` | integer | 相互平行的仓储通道数量。 |
| `aisleSpacing` | number | 相邻通道中心线之间的距离，单位为米。 |
| `alignedLabel` | string | 图例中对已对齐标记的说明，例如用请求所用的语言表示“已对齐”。 |
| `aliveThrough` | integer | 未提供死亡年份时，最后一次确认此人仍在世的年份。 |
| `allocations` | array | 一整套资源中分配给各参与方或各组项目的份额，每份都有标识。 |
| `alternatePath` | array | 备选路线在共同起终点之间依次经过的精确途经点。 |
| `alternatives` | array | 给定文法产生式中互斥的备选序列，每个序列按顺序精确引用各符号。 |
| `angleUnit` | string | 给定角度量的单位。 |
| `annualDemand` | number | 预计一年内消耗的库存单位数。 |
| `answer` | string | 决策树中指向某节点的连线上标示的答案。 |
| `answerSeconds` | number | 接通一次联络前允许等待的目标上限，单位为秒。 |
| `appliedLoads` | array | 指定静力学模型中的外加载荷，以及每个载荷的精确作用位置或作用范围。 |
| `area` | number | 楼层或套间的面积，采用统一的空间计量单位。 |
| `arrival` | integer or number | 一条记录在统一时间坐标中的到达时刻。 |
| `arrivalRate` | integer or number | 排队模型中每个指定时间单位内到达的工作量。 |
| `arrivals` | array | 同一泳道内各记录的到达时刻，使用同一天的统一时钟。 |
| `aspect` | string | 前后对比图中某一行比较的方面。 |
| `artboard` | object | 指定平面图稿区域的边界。 |
| `assemblies` | array | 组装一件成品所需的各个子装配件及其用量，每种子装配件都有标识。 |
| `assemblyId` | string | 对给定装配件或子装配件的精确引用。 |
| `assessments` | array | 针对岗位与候选人的匹配资格或就绪程度所作的评估。每种岗位与候选人的组合只出现一次。 |
| `asset` | object | 带标识的原始图形及其几何尺寸。 |
| `assets` | array | 投资组合在同一投资期限内可选的金融资产。 |
| `assignedSeats` | integer | 一组办公桌中分配给某团队的工位数。 |
| `asOf` | string | 记录状态快照的时刻，采用 24 小时制，格式为 `HH:MM`。 |
| `attributes` | array | 比较各备选方案时所依据的属性。 |
| `atoms` | array | 指定的有限路易斯结构模型中的原子，每个原子都有标识。 |
| `atRiskLabel` | string | 图例中对连带风险部件的说明。这些部件依靠脆弱部件支撑，因此也存在风险，例如“随之倒塌”。 |
| `atRiskTimes` | array | 从 0 开始严格递增的一组时刻。生存图在这些时刻标出时间轴刻度，并列表显示计算得到的风险集人数。 |
| `audience` | string | 计划或图中所示服务的目标人群。 |
| `averageAssets` | number | 报告期内的平均总资产。 |
| `averageEquity` | number | 报告期内的平均所有者权益，归属口径与净利润一致。 |
| `axis` | object | 表示连续变化的单一具名坐标轴，包括轴标签和高低两端的名称。 |
| `averageLabel` | string | 计算所得平均值所在行或对应标记的标题。 |
| `backLabel` | string | 双排布局中后排的名称。后排放置有意推迟处理的事项，例如“暂缓处理”。 |
| `backstage` | string | 旅程某一阶段中客户看不到的后台服务活动。 |
| `ballots` | array | 各种不同的排序选票记录及各自的票数。 |
| `bands` | array | 按用量计费时划分的用量区间。 |
| `bandwidth` | number or integer | 指定密度模型中平滑核支撑区间的半宽，单位与观测值所在坐标轴相同。 |
| `bankTransactions` | array | 银行对账单中的各笔记录。已明确对账分组时，一并提供所属组。 |
| `bars` | array | 条形图中的条形或柱状图中的柱形。 |
| `base` | number | 基准情景的结果，敏感性分析以此衡量结果的波动。 |
| `baseCharge` | integer | 应用各档用量费率之前应付的固定金额。 |
| `baseLabel` | string | 敏感性分析中基准情景的标题，例如“基准情景”。 |
| `baselineCount` | integer | 用于估计过程控制参考界限的初始测量次数。 |
| `basket` | string | 一笔已记录的采购所属购物篮的确切标识。 |
| `baskets` | array | 表示商品被一同购买的具名购物篮或购物小票。 |
| `bay` | integer | 从前方横向通道起算的拣货位编号，从 1 开始。 |
| `bays` | integer | 沿一排工位或一条通道重复排列的作业位或储位数量。 |
| `baySpacing` | number | 相邻拣货位之间的距离，单位为米。 |
| `benefit` | integer | 归属于某个入选项目的收益，以整单位计，可与其他项目的收益相加。 |
| `benefitUnit` | string | 各项目的可加总收益所采用的统一单位。 |
| `better` | string | 指标向好的方向。数值越高越好时用 `higher`，越低越好时用 `lower`。 |
| `ball` | object | 在指定的球场站位快照中，沿朝向球门的方向用作参照的球的位置。 |
| `basis` | string | 图中各值是实际数量，还是占同一整体的百分比。 |
| `bearing` | integer | 以指定的北向和东向为坐标轴，顺时针量取的来风方向角，单位为度。无风时须明确填入 `null`。 |
| `bids` | array | 配售订单簿中的各笔申购委托，每笔都有标识、报价和数量。 |
| `billedQuantity` | integer | 已匹配发票明细行上的计费数量，取整数。 |
| `billedUnitPrice` | number | 已匹配发票明细行上实际收取的单价。 |
| `bleed` | number | 图稿在最终裁切线以外各边预留的出血宽度。 |
| `bonds` | array | 指定的有限模型中带标识的化学键，每条键连接两个明确指定的原子。 |
| `boats` | array | 画成系泊船的各个条目。船浮在给定的基准水位上，每艘船都按各自的数值与该水位对照。 |
| `both` | integer | 两个集合在某一时点同时覆盖的人数，即交集人数。 |
| `backgroundTint` | integer or number | 指定的一种印刷色料在背景中的色调值。 |
| `bc` | string | 第二个集合与第三个集合重叠区域的标签。 |
| `before` | object or string or number | 对比中代表变化前状态的一侧，或某一行变化前的值。按比例绘制时使用数值。 |
| `beforeLabel` | string | 前后对比图的图例中表示变化前状态的名称。 |
| `belowLabel` | string | 图例中对参考线上或参考线下方标记的说明，例如“按此价格可盈利”。 |
| `bestFor` | string | 适合选择该方案的情形。 |
| `billingMode` | string | 各用量区间采用的计费方式。 |
| `birthAssignment` | string | 明确提供的出生时指定性别，也可注明出生时未指定性别。 |
| `birthYear` | integer | 某人出生的公历年份。 |
| `bins` | array | 给定的数值区间及各区间的观测次数。 |
| `binWidth` | integer | 等宽分组分布中每个区间的宽度。 |
| `booked` | number | 按报告所用币种和期间统计的已签约金额。 |
| `bottomHeight` | integer | 竖向显示区域底边的给定高度。 |
| `breakdown` | array | 从整体中选出某一部分后进一步拆分出的各子项。子项的合计值必须与该部分的值完全相等。 |
| `breakdownOf` | string | 整体中要进一步拆分的那一部分的确切标签。 |
| `breakers` | array | 按编号排列的配电盘支路。每条支路都给出负载、自身容量以及是否跳闸。 |
| `bits` | string | 按指定布尔变量顺序给出的确切输入比特组合。 |
| `block` | string | 该条目填入画布上的哪一个固定区块。 |
| `blockers` | array | 共同构成一道障碍的各个阻碍因素，按从下到上的顺序绘制，每个因素对应一层墙砖。 |
| `blockersLabel` | string | 各个阻碍因素共同构成的障碍名称，作为它们上方的标题。 |
| `blocks` | array | 画布上带标签的各个区块，每个区块包含若干要点。也可表示特定框架的固定组成部分。 |
| `boardSize` | integer | 完整、有限的棋盘在每个轴向上的交点数。 |
| `borderWidth` | integer or number | 原图边框的粗细，以指定的坐标单位计。 |
| `bottomLeft` | string | 左下象限的标签。 |
| `bottomRight` | string | 右下象限的标签。 |
| `bottom` | integer or number | 从原图下边界向内缩进的距离，以指定的坐标单位计。 |
| `boundary` | object | 包含其余所有组的最外层分组。 |
| `boxes` | array | 已定位的不透明矩形框所占的区域，以及每个框所属的完整层叠上下文层级和原始堆叠层级。 |
| `branches` | array | 从中心主题延伸出的各个分支。 |
| `branchLabel` | string | 分支名称上方的标题。 |
| `budget` | integer or number | 一组商品、符合条件的优惠方案或承诺支出台账的支出上限，按指定的金额单位计。 |
| `buffers` | array | 各项安全缓冲。每项都列出可用余量和可能消耗这部分余量的风险敞口，二者使用同一单位。 |
| `buffer` | integer | 计划或分阶段推行方案中明确预留的应急储备，取整数。 |
| `bufferUsed` | integer | 截至某个检查点已动用的应急储备数量，按整单位计。 |
| `buckets` | array | 各有容量上限的层级。将一笔给定的总量严格按优先级依次分配，本级先填至容量上限，多余部分才流入下一级。 |
| `cabinetDepth` | integer | 沿抽屉移动轴线，从柜体背面到抽屉闭合时前面板的距离。 |
| `calendars` | array | 带标识的日程表，逐一列明通常计入的星期几。 |
| `callouts` | array | 指向主体各个部位的标注。 |
| `candidateLabel` | string | 候选项所在列的标题。 |
| `candidates` | array | 需要评分或排序的决策选项。 |
| `candidateStarts` | array | 对比中可移动任务的两个备选起始位置，每个位置都带有标签。 |
| `capitalCall` | number | 指定期间内投资者向基金实际缴付的出资额。 |
| `cards` | array | 卡片式布局中的各张卡片。 |
| `capacity` | integer or number | 明确给出的资源可用量，计量口径与各项承诺用量一致。 |
| `capacityLabel` | string | 标明资源可用量的标题。 |
| `cars` | array | 具名的电梯轿厢或电梯组，以及各自停靠的确切楼层。 |
| `cartonLength` | number | 沿托盘长度方向量取的纸箱底面长度。 |
| `cartonWidth` | number | 沿托盘宽度方向量取的纸箱底面宽度。 |
| `cashFlows` | array | 归属于各投资项目的货币收支及发生日期。 |
| `cashReceived` | number | 指定合同或完整结算台账在该期间内实际收取的现金。 |
| `caught` | integer | 安全网、控制措施或政策拦截的单位数，取整数，与从漏洞中通过的数量对照。 |
| `ceiling` | number | 具有饱和效应的渠道在模型中能达到的响应上限。 |
| `censored` | integer | 在指定的随访时间点结束观察时仍未观察到目标事件的对象数，即删失数。 |
| `centerSeats` | integer | 一排座位中间区块的座位数。 |
| `challenges` | array | 针对具体支持理由提出的质疑及对应的回应。 |
| `changeLabel` | string | 相对上一期计算出的变化值上方的标题，例如“与 7 月相比”。 |
| `channels` | array | 具名的媒体渠道及其投放金额和响应模型参数。 |
| `cheap` | number | 认为给定价格便宜的受访者比例，包括认为价格过低的人。 |
| `checkpoints` | array | 已记录的检查点，例如恢复副本、带日期的状态记录或带日期的预测时间窗。 |
| `choice` | string | 某一结果所属的决策方案。 |
| `choices` | array | 分别归属于指定具名维度的分类选项。 |
| `claim` | string | 论证图要检验的核心命题。 |
| `claims` | array | 按同一套单次事故规则评估的各个独立损失案例。 |
| `classes` | array | 各个具名票种及其票面金额。 |
| `clientVersion` | string | 在多项版本必须同时兼容的组合中，对指定客户端版本的精确引用。 |
| `clientVersions` | array | 客户端版本轴上的全部标签。 |
| `cliffMonths` | integer | 首次获得归属权益前需要服务的月数。 |
| `closePrice` | number | 一个观测交易时段的收盘价。 |
| `closures` | array | 暂停原定工作的例外日期。 |
| `cohort` | string | 某条观测记录所属的确切批次。 |
| `color` | string | 剖视图中实际材料或配料的颜色，用六位十六进制色值表示。 |
| `combinations` | array | 各个具名组合，每个分类维度都从给定选项中恰好选取一项。 |
| `completed` | integer | 在一个周期内完成并从未完成工作量中扣除的工作量，取整数。 |
| `commissionPercent` | number | 某一档内按计入销售业绩的签约金额计算的边际佣金率，用百分比表示。 |
| `commitments` | array | 各项计划资源需求。需求合计可能低于可用容量，也可能超出容量。 |
| `compartments` | array | 同一容器中大小固定且相等的各个分隔区，按给定顺序排列。每格按给定数量绘制可逐个计数的单位。 |
| `capInsets` | object | 以原图坐标表示的各边内缩量，用于界定固定的角部区域以及每个轴向上位于中间的一段可拉伸区域。 |
| `categories` | array | 图表分类轴上按序排列的标签，或按类别分组的原因分支。 |
| `category` | string | 卡片标题上方的分类小标题，或某项已统计原因所属类别的精确引用。 |
| `cells` | array | 网格中的单元格，每个单元格由 `row` 和 `column` 定位。 |
| `children` | array | 按原始顺序列出的子女及其归属关系。 |
| `chromosomes` | array | 用于示意的一整套染色体中带有着丝粒的同源染色体记录，每条记录都有标识。 |
| `clauses` | array | 按指定顺序排列的词元文法产生式，每条保留其备选序列和出现次数上下限。 |
| `classLabels` | object | 分类图中固定类别的完整译名，可选填。 |
| `cliffLabel` | string | 有序状态可能突然转为无序状态的临界边界标题，例如“自满悬崖”。 |
| `causes` | array | 因果分析中的各项原因，可按类别分组，也可用来标明导致失控事件的确切路径。 |
| `center` | string | 画在圆环、重叠区域或拟议变更面板中央的标签。 |
| `cd` | string | 第三个集合与第四个集合重叠区域的标签。 |
| `centerLabel` | string | 说明 `center` 所代表内容的标题，例如“共同目标”。 |
| `championLabel` | string | 淘汰赛对阵图中最终胜者的称号，例如“冠军”。 |
| `change` | string | 给定的指标变化情况，按原文显示。 |
| `changeovers` | array | 在明确指定的运行状态之间按给定方向切换所需的准备时间。 |
| `changes` | array | 前后对比图中的各行。 |
| `attacks` | array | 按给定顺序排列的各次起音及相应的持续时长，时长以指定的拍值为单位。 |
| `barres` | array | 单指在同一品位上横按的范围，明确指定所跨的琴弦。 |
| `baseId` | string | 确定多面体折叠方向时作为基准的原始面的确切标识。 |
| `characteristics` | array | 要展示相互关系及两两相关性的技术特性。 |
| `characteristicId` | string | 对给定技术特性的精确引用。 |
| `characteristicIds` | array | 对无序相关性配对中两项技术特性的精确引用。 |
| `check` | object | 重试流程中用于判断是否继续循环的决策节点。 |
| `checked` | boolean | 任务是否已完成。 |
| `chasm` | string | 对采用曲线中早期采用者与早期大众之间差距的说明。 |
| `chip` | string | 步骤上小标签中的简短文字。 |
| `chipKind` | string | 步骤上的小标签所显示的内容类型。 |
| `code` | string | 标记的简码，为单个字母或数字，对应 `codes` 中的一项。 |
| `codes` | array | 编码网格的图例，列出各个代码及其含义。 |
| `cohorts` | array | 同期开始的各组。每组列出初始人数和随后各期留存的成员。 |
| `colorants` | array | 指定分色模型中的全套印刷油墨成分，每种都有标识。 |
| `column` | integer or string | 单元格所在的列。按接口约定使用从 0 开始的列索引，或给定的确切列标识。 |
| `committed` | number | 销售管道中额外承诺成交的金额，不含已经签约的业务。 |
| `comparisonLabel` | string | 给定对照组或对照序列的确切显示名称。 |
| `comparisonValue` | number | 对照对象在同一观测口径下的同期数值。 |
| `componentUses` | array | 各个带标识的子装配件中，每件所需的零部件数量。 |
| `containers` | array | 带标识的集装箱，列明所在层、箱列和卸货目的地。 |
| `contracts` | array | 各份具名商业协议及其通知日期和续约日期。 |
| `contribution` | number | 产品扣除变动成本后的边际贡献，货币单位与收入相同。 |
| `controlCount` | integer | 实验中对照组的受试对象观测总数。 |
| `controlSuccesses` | integer | 对照组中实际观测到的转化次数。 |
| `coreRadius` | number | 卷料内侧卷芯的外表面半径，不含卷绕在上面的材料。 |
| `correlation` | number | 指定的两项资产之间的收益率相关系数。 |
| `cost` | integer or number | 不可拆分项目所需的投资额，或按可比口径计算的某项报价总额。 |
| `costCells` | array | 所有明确指定的情景与方案组合对应的完整成本观测值。 |
| `courses` | array | 截取区域内各针织横列的记录，按指定顺序排列，每条记录都有标识。 |
| `columnAxis` | string | 列轴的标签。 |
| `columns` | array | 表格或网格的各列。 |
| `components` | array | 一件装配体的组成零件，或某一层内列出的组成部分。 |
| `coefficients` | array | 顺序给出的线性系数，与具名的 X、Y 变量逐一对应。 |
| `conclusion` | object | 从部分给定节点中得出的结论，包括结论标签以及按环路顺序排列的成员节点。 |
| `constraints` | array | 界定连续可行域的各个具名线性不等式。 |
| `contours` | array | 在明确指定的空间模型中给出的闭合目标边界，每条边界都有标识。 |
| `cons` | array | 反对的要点。 |
| `consLabel` | string | 反对要点上方的标题。 |
| `consumers` | array | 从中心枢纽读取数据的节点。 |
| `contenderLabel` | string | 说明哪些对象竞逐固定名额的标题，例如“候选人”或“SKU”。 |
| `contenders` | array | 竞逐固定名额（`capacity`）的各个对象的确切名称。请求中已指定入选的对象排在前面。 |
| `continuation` | array | 重试检查通过后要执行的步骤。 |
| `condition` | string | 给定的表型，图例用来区分各人该表型的观察状态。 |
| `consultandId` | string | 对前来寻求咨询的那个人的精确引用。 |
| `count` | integer | 数量。可指区间、同期群、类别组合或完整轨迹中的观测数或成员数，完整的百单位构成中的单位数，Petri 网某个库所中明确给出的令牌数，指定路易斯结构化学键中的共用电子对数，或指定操作连续读入或输出的符号数。 |
| `countLabel` | string | 给定数量上方的标题，例如同期群各行旁边的“初始人数”。 |
| `counts` | array | 连续等宽分布区间内各自的观测次数。 |
| `cutoff` | integer | 赶得上某一发运班次的最晚时刻，以从起点算起的经过时间表示，包含该时刻。 |
| `days` | number | 处于当前状态已经过的天数。 |
| `deadline` | integer | 在指定模型下，从开始到完成全部必需任务所允许的最长时间。 |
| `deals` | array | 计入同一佣金结算期的已成交销售业务，按成交时间先后排列。 |
| `defectPercentages` | array | 采用固定抽样规则时给定的各个总体缺陷百分比，取值范围为 0 至 100。 |
| `deliverySite` | object | 货物最终目的地的坐标和标签。 |
| `demand` | integer | 一个容量规划期内预计的散客需求量，按单位数计。 |
| `peakDemand` | number | 预计某项资源必须承受的峰值需求，单位与该资源的 `capacity` 相同。 |
| `demandLabel` | string | 说明给定峰值需求衡量什么的标题，例如“预测需求峰值”。 |
| `devices` | array | 已安装的设备及其机架位置和用电负载。 |
| `dimensionUnit` | string | 测量各包装件外部尺寸时使用的统一长度单位。 |
| `directDistance` | number | 从某一起点沿直达路线到收货地点的距离。 |
| `dispatches` | array | 各个具名的发运班次及其截止时刻，所有班次使用同一时钟。 |
| `displayDistance` | integer | 显示屏在共用剖面坐标轴上的水平位置。 |
| `displayPlane` | object | 显示屏在视线剖面图中的位置及其上下边界。 |
| `distance` | integer | 在指定的字面量与复制解码模型中，从当前输出位置向后回溯的字节数。 |
| `densityModel` | string | 明确给出的数学平滑模型，须与实测值和推断出的总体分布区分开来。 |
| `correlations` | array | 明确指定的各对技术特性之间的定性相关关系。 |
| `coverage` | string | 明确说明所给观测记录是否完整。涉及初始条件时，也须注明该条件。 |
| `crossings` | array | 按原始顺序给出的各次局部交叉操作，指明哪一股从上方跨过，哪一股从下方穿过。 |
| `crossoverLabel` | string | 计算所得的累计增值首次达到累计存入金额的那一期所用的标注，例如“增值超过累计投入”。 |
| `criteria` | array | 评价候选对象或方案的标准。 |
| `critical` | number | 使某个持续积累的储量系统变得不稳定的临界值，量纲与其中的储量相同。 |
| `currentLabel` | string | 所给当前值或评估值的名称，例如成熟度图例中表示当前水平的标记名称。 |
| `currentLevel` | string | 当前评估认定某项所处等级的确切名称。 |
| `currentStage` | string | 旅程目前已到达的阶段的确切标题。 |
| `currentMarker` | object | 确切的当前等级及用于标记该等级的说明文字。 |
| `cta` | string | 价格方案中引导用户采取行动的文字。 |
| `cycles` | array | 按时间顺序排列的连续改进周期。每个周期包含所处时段、达到的水平和维持该水平的标准。 |
| `customerNeeds` | array | 给定的客户需求，以及明确指定的各项需求的相对重要性权重。 |
| `cut` | object | 在纸张最终折叠状态的坐标系中，表示要切透所有纸层的区域的多边形。 |
| `dataType` | string | 数据字段的类型，按原文显示，如 `uuid`、`text`、`timestamp`。 |
| `date` | string | 事件的发生时间，按原文显示。 |
| `dateLabel` | string | 日期列上方的标题。 |
| `delta` | number | 统计指标的变化量。 |
| `deltaUnit` | string | 统计指标变化量的单位。 |
| `department` | string | 成员所属的部门。 |
| `deathYear` | integer | 某人去世的公历年份。 |
| `delay` | string | 延误事项超出原定时间的时长，按原文显示，例如“2 wk”。 |
| `deceased` | boolean | 明确给出的是否已故的状态。 |
| `departure` | number | 一条已匹配记录在统一时间坐标中的离开时刻。 |
| `departments` | array | 一位负责人下辖的各个部门。 |
| `denominators` | array | 给定的各项总数，按索引与分子或类别一一对应。 |
| `denominator` | integer | 用来计算确切占比的单位总数。明确填入 `null` 表示总数未知。 |
| `description` | string | 标题、名称或标签下方的辅助文字。 |
| `depth` | integer or number | 房间或家具的占地区域沿第二个坐标轴的水平跨度。 |
| `destination` | object | 条目将移至的位置，用 `x` 和 `y` 表示，所用坐标轴与当前位置相同。 |
| `detailLabel` | string | 各分支针对共同主题分别调整的内容上方的标题。 |
| `detractorsLabel` | string | 净推荐值中贬损者群体的本地化名称，指打分为 0 至 6 分的人。 |
| `dimensions` | array | 各个具名的分类因素及其给定的备选项。 |
| `direction` | string | 变化或流动方向。统计指标可上升（`up`）、下降（`down`）或持平（`unchanged`）。分流可从主流的上方（`up`）或下方（`down`）流出。 |
| `downLabel` | string | 从主流向下流出的那类分流的名称。 |
| `distanceFromStart` | number | 某站沿所属线路到首站的距离，以 `distanceUnit` 为单位。首站取 0。 |
| `distanceUnit` | string | 各条路线距离使用的统一单位。 |
| `distribution` | number | 该期间内以现金形式分配给基金投资者的金额。 |
| `doLabel` | string | 建议做法上方的标题。 |
| `dontLabel` | string | 应避免的做法上方的标题。 |
| `dropLabel` | string | 各阶段相对上一阶段的流失率标题。比例由系统计算并四舍五入，例如“相对上一阶段的流失比例（已四舍五入）”。 |
| `donts` | array | 应避免的做法。 |
| `dos` | array | 建议采取的做法。 |
| `doors` | array | 倒计时中依次编号的各个格子。每格对应的工作完成后，才打开该格。 |
| `dropped` | array | 组内放弃或未能兼顾的各事项的规模，每项对应一个标记。 |
| `drawerDepth` | integer | 沿抽拉方向量取的抽屉长度。 |
| `drawerHeight` | integer | 抽屉在竖直方向上的高度。 |
| `drawers` | array | 柜子中从上到下排列的各个抽屉，每个抽屉对应一个类别，并给出该类别的整数计数。 |
| `drawerTravel` | integer | 要求将抽屉从完全收回的位置沿抽拉方向移出的距离。 |
| `drawerWidth` | integer | 沿垂直于抽拉方向的轴线量取的抽屉宽度。 |
| `drivingForces` | array | 明确提供的、支持拟议变更的定性因素。 |
| `drivers` | array | 推动飞轮转动的各项动力。 |
| `driverId` | string | 指定机械传动系统中主动部件的确切标识。 |
| `driverLength` | integer | 上弹子的长度，以指定的空间单位计。 |
| `duration` | integer or number | 一项活动的耗时，采用统一的时间单位。 |
| `durations` | array | 各项活动的耗时，顺序与对应的活动一致。 |
| `demandRate` | integer or number | 模型中每个指定时间单位内消耗的库存量。 |
| `deposit` | number | 按复利计算余额时，每期开始时等额存入的金额。 |
| `depositLabel` | string | 表示存入复利账户金额的标题，例如“你的累计投入”。 |
| `depletionLabel` | string | 表示按当前各项消耗速率计算出的可用容量耗尽时刻的标题，例如“工时用尽”。 |
| `durationLabel` | string | 说明图中时长所表示内容的标题，例如“在该阶段平均停留的天数”。 |
| `durationUnit` | string | 各段持续时间采用的确切统一单位。 |
| `earliest` | integer | 三点估算中最早可完工的时刻，以从起点算起的经过时间表示。 |
| `earliestDate` | string | 明确记录的预测时间窗中最早的交付日期。 |
| `elapsed` | integer | 从一系列连续时段开始到现在已经过的时间，单位与各时段的时长相同。 |
| `earnedValue` | number | 截至报告日已完成工作的累计预算价值，即累计挣值。 |
| `edgeLabel` | string | 图例中对节点间连线含义的说明，例如“已集成”或“共用账户”。 |
| `edges` | array | 节点之间的连线。 |
| `effect` | object | 因果分析所要解释的问题或结果。 |
| `effectiveDate` | string | 记录中的事件或变更实际生效的日期。 |
| `effectLabel` | string | 对各项原因进行计数的因果图中，观测结果的简称。 |
| `elements` | array | 集合或重叠区域中的成员。 |
| `end` | integer or number or string | 范围的终点，可为按原文显示的日期、数值边界或整数位置索引。 |
| `exposure` | number | 给定的压力或需求，用于与安全缓冲的余量或风险限额对照，计量单位相同。 |
| `exposureLabel` | string | 说明各项风险敞口衡量什么的标题，例如“下行情景对 EBITDA 的冲击”。 |
| `risks` | array | 各项风险及其风险偏好、容忍度、承受能力的上限和当前风险敞口，采用统一的衡量标准。 |
| `appetite` | number | 组织主动接受的风险上限，计量口径与风险敞口一致。 |
| `tolerance` | number | 风险超出偏好水平后可接受的波动上限，计量口径与风险敞口一致。 |
| `endLabel` | string | 各路线终点的名称，与 `startLabel` 对应。 |
| `endMinute` | integer | 周期性工作时段的结束时刻，以当地午夜起算的分钟数表示。 |
| `endPercent` | number | 给定边界的终止值，以百分点计，1 表示 1%。 |
| `energyReference` | string | 各能量坐标共用的参考基准。 |
| `entries` | array | 列表、时间轴、排名或具名有序量表中的记录。 |
| `entrances` | array | 供人通行的各个并列入口。每个入口给出当前等候人数、统计时段内放行的人数以及是否关闭。 |
| `entities` | array | 数据模型中的各个实体，每个实体画成一个框，框内列出其字段。 |
| `endpoints` | array | 连线或路线在空间中的起点和终点。 |
| `entity` | string | 字段所属实体的 `id`。 |
| `equipment` | array | 指定楼层平面内各台设备的占地区域和所需的检修区，每台设备都有标识。 |
| `eventCount` | integer | 在给定的随访时间点，仍处于风险集中的受试对象发生目标事件的观测次数。 |
| `eventDate` | string | 具名变更生效的确切日历日期。 |
| `eventLabel` | string | 在事件或变更的边界处绘制的简短标签。 |
| `events` | array | 时间轴上的时点，或明确给出起止边界的时间段。 |
| `evidence` | string | 支持论证的观测结果或来源命题，也包括对其条件似然比进行建模的实测命题。 |
| `evidenceRecords` | array | 给定的证据记录，准确注明每条记录所源自的唯一上级记录。 |
| `excessLabel` | string | 表示计划承诺用量超出容量的计算结果的标题。 |
| `expectedReturn` | number | 指定投资期限内资产的预期收益率，以百分比表示。 |
| `expensive` | number | 认为给定价格昂贵的受访者比例，包括认为价格过高的人。 |
| `experiments` | array | 各项拟开展的测试，分别对应明确指定的候选解决方案。 |
| `expiryYear` | integer | 租约到期的日历年份。 |
| `externals` | array | 范围内系统所使用的外部系统，或调用范围内系统的外部系统。 |
| `entrants` | array | 指定完整赛事对阵表中的参赛者，每位都有标识。 |
| `electronPairs` | array | 各个带标识的非成键电子对。每对包含两个电子，归属于一个确切指定的原子。 |
| `exclusion` | object | 指定文本排版模型中预留的区域，行内文字不能排入该区域。 |
| `eyeDistance` | integer | 眼睛在共用剖面坐标轴上的水平位置。 |
| `eyeHeight` | integer | 视线剖面中眼睛所在的高度。 |
| `facings` | integer | 同一种商品连续陈列时，并排可见的包装件数。 |
| `factor` | number | 某个测量值每经过一个完整间隔所乘的变化倍数。 |
| `factors` | array | 备选策略所引用的内部和外部因素，每项因素都有标识。 |
| `faces` | array | 各个多面体面板及其在平面网格中的确切位置，每个面板都有标识。 |
| `failedSupplierId` | string | 对从分配模型中移除的供应商的精确引用。 |
| `failure` | string | 流程中唯一标为故障的阶段出了什么问题。 |
| `firstAcceptedCount` | integer | 原始同期群中首次审核即通过的成员数。 |
| `firstCompletion` | integer | 周期性操作首次完成时已经过的时间。 |
| `firstDue` | integer | 从周期性工作时段起点算起的第一个到期时刻。 |
| `firstOnly` | integer | 覆盖情况快照中只属于第一个集合的人数。 |
| `floats` | array | 可用于满足各项 `commitments` 的资源量，均按同一口径计量。 |
| `floor` | string | 指定租约所对应的确切楼层。 |
| `floors` | array | 一处物业中从低到高排列的各楼层及各自的可出租面积。 |
| `focusLabel` | string | 标明唯一需要强调的观测值的确切标签。 |
| `foreignAmount` | integer | 指定比较方案中待结算的外币名义金额。 |
| `foreignUnit` | string | 指定结算模型中一个外币单位的确切名称。 |
| `forwardRate` | number | 指定固定汇率结算方案中，每单位外币对应的本币金额。 |
| `fragments` | array | 在规定的复制叉示意图位置上给出的子链区间，每个区间都有标识。 |
| `fragile` | string | 图中要追踪其失效影响的那个部件的确切名称。 |
| `fragileLabel` | string | 图例中对给定脆弱部件的说明，例如“单点故障”。 |
| `formalCharge` | integer | 按指定的路易斯电子分配约定给出的原子的形式电荷。 |
| `frame` | string | 观察帧的选取约定，指明在哪个事件发生时观察各对象的位置。 |
| `frames` | array | 从蜂箱中提取的巢框，按请求中的顺序排列。每个团队或资源对应一个巢框，给出其负载占自身容量的百分比。 |
| `frictions` | array | 旅程中按阶段顺序排列的受阻点。每个阶段最多一个，各点都要注明所在阶段、原因以及在此流失的人数占到达人数的百分比。 |
| `finger` | integer | 在乐器某个接触点上，演奏者所用手指的编号。 |
| `folds` | array | 按指定折叠约定给出的纸张折叠步骤，按操作顺序排列。 |
| `forecastDates` | array | 已记录的里程碑预计达成日期，与各报告日期按顺序一一对应。 |
| `gates` | array | 相邻阶段之间的决策关口，每个关口注明要做的决定和通过标准。 |
| `gears` | array | 带标识的各个齿轮及其实际齿数。 |
| `grade` | string | 在职人员薪酬观测记录对应的确切薪级。 |
| `grades` | array | 按顺序排列的各个薪级及相应的薪资范围。 |
| `grants` | array | 各笔股权授予记录，分别注明股数和归属时间表。 |
| `groupRate` | number | 为拟接待的团体分配客房时，每间客房带来的净贡献。 |
| `handleSeconds` | number | 一次转入的联络占用一名客服人员的平均时长，单位为秒。 |
| `hedgedAmount` | integer | 由固定汇率合约覆盖的外币名义金额，按整单位计。 |
| `highPrice` | number | 某交易时段的最高价，使用统一的价格单位。 |
| `holders` | array | 同一类所有权份额的现有持有人，各人持有的份额数均为整数。 |
| `holdingPercent` | number | 年持有成本占单位价值的百分比。 |
| `holes` | array | 各个给定的条目，每项画成一个高尔夫球洞，计划次数对应标准杆数，实际次数对应击球杆数。 |
| `holeRadius` | number | 安装孔位图中每个圆孔的半径。 |
| `horizonLength` | integer | 从时刻 0 开始计算的模型时间窗长度。 |
| `horizontalRun` | integer | 一段坡道的水平距离。 |
| `hubDistance` | number | 从发货起点到中转枢纽的距离。 |
| `hypothesis` | string | 二元概率模型中要与其严格互补命题进行对照的给定命题。 |
| `hypotheses` | array | 有待调查的各项并列假设，不表示这些假设已经被证实是原因。 |
| `fail` | string | 检查未通过时所走分支的标签。 |
| `feature` | string | 表格中某一行描述的功能或特征。 |
| `features` | array | 产品、方案或卡片布局中的各项功能或特征。 |
| `feeling` | string | 用户在旅程某一阶段的感受。 |
| `feelingLabel` | string | 描述该感受的文字。 |
| `fields` | array | 数据模型中注明所属实体的字段，或协议帧中按顺序排列并给出各自长度的字段。 |
| `flagged` | boolean | 某项是否带有模板指定的旗标，其含义由 `flagLabel` 说明。 |
| `flagLabel` | string | 图例中对条目上旗标含义的说明。 |
| `footer` | array | 表格的末行，每列提供一个值，例如各列合计。 |
| `fixedCost` | integer | 指定成本模型中的非负固定成本，以整数个货币辅币单位计。 |
| `focus` | string | 图表中特别突出的那一部分的确切标签，例如每个圆环中心显示的份额，或关系矩阵中整行高亮的条目。 |
| `footnote` | string | 条目下方的来源说明或备注。 |
| `foundCount` | integer | 在被检索的总体中实际找出的相关项数，取整数。 |
| `foundLabel` | string | 对检索范围内已找到的相关项的说明，例如“被规则标出”。 |
| `foundation` | object | 支柱下方的基座。 |
| `from` | string | 关系或指定操作中来源记录的确切标识。 |
| `fullSupportEnd` | string | 全面支持的截止日期，不含当天。从该日起进入维护支持阶段。 |
| `extendedSupportEnd` | string | 可选的付费延长支持的截止日期，不含当天。延长支持期接在该版本的 `supportEnd` 之后。 |
| `fromCardinality` | string | 一项关系中有多少个 `from` 端的实体参与。 |
| `frontLabel` | string | 双排布局中前排的名称。前排放置当前正着力推进的事项，例如“优先处理”。 |
| `frontstage` | string | 旅程某一阶段中客户看得到的前台服务活动。 |
| `growthLabel` | string | 表示账户余额中由复利带来的增值部分的标题，不包括累计存入的本金，例如“投资增值”。 |
| `group` | string | 条目所属的组。 |
| `goods` | array | 给定的各项资源及其全部可用数量和单位，每项资源都有标识。 |
| `goal` | string | 一组具体目标共同服务的总体目标。 |
| `goals` | array | 要为之预留资金的各项目标，每项列出已达到的金额和目标金额，使用同一单位。 |
| `gender` | string | 明确给出的性别类别。 |
| `gapLabel` | string | 当前状态与目标状态之间差距的名称，标在横跨该差距的括号旁。 |
| `gaps` | array | 安全网覆盖范围中的各处缺口，每处给出仍未覆盖的风险敞口和从中漏过的单位数。 |
| `groups` | array | 包含条目的各个组。 |
| `handoffs` | array | 相邻阶段之间按顺序排列的交接环节，比阶段数少一个。每个环节给出交接名称和在此流失的数量。 |
| `headline` | object | 最主要的统计指标。 |
| `hardLabel` | string | 在将要素分为硬性和软性两组的框架中，硬性要素一组的标题。 |
| `heat` | string | 网格单元格的强度值。 |
| `height` | integer or number | 空间图形的竖直跨度，以指定的坐标单位计。 |
| `heightLabel` | string | 说明立体图形高度所表示的第二个量的标题，例如“增长率”或“风险评分”。这是每一部分除 `value` 之外的另一个量。 |
| `heightUnit` | string | 所有 `heightValue` 共用的单位。 |
| `heightValue` | number | 某一部分的第二个量，从零起按比例绘制为立体图形的高度。该部分的角度或面积同时表示 `value`。 |
| `hydrogens` | integer | 明确给出的相连氢原子数，按指定的化学简写方式显示。 |
| `forecastLabel` | string | 在实际历史数据之后接续显示预测数据时，预测区段上方的标题。 |
| `forecast` | object | 成对提供的预测区段标识。`start` 是预测开始的确切期间，`label` 是显示的标签。 |
| `foreground` | object | 按指定绘制顺序处于最上层的图稿所占的区域，带有标识。 |
| `foregroundTint` | integer or number | 指定的一种印刷色料在前景中的色调值。 |
| `hero` | object | 重点突出的主卡片。 |
| `high` | string | 坐标轴高值端的标签。 |
| `highInput` | string | 敏感性分析中要测试的某个输入量的较高设定值，例如 +10%。 |
| `highValue` | number | 输入量采用较高设定值时的给定结果。 |
| `highlight` | object | 需要重点显示的条目及其徽标。 |
| `hops` | array | 请求按顺序经过的各个站点。 |
| `horizon` | string | 条目在路线图中所属的规划阶段。 |
| `horizons` | array | 增长三层面模型中按顺序排列的各个固定发展阶段。 |
| `hourglasses` | array | 并排画成沙漏的各项有限额度，每项给出总额度和已使用量。 |
| `hub` | object | 其余所有对象都连接到的中心枢纽。 |
| `hurdles` | array | 朝目标前进时依次遇到的障碍，每项画成一道跨栏，栏高与该项评分对应。 |
| `housings` | array | 各个被跟踪的条目，每项画成一组信号灯，从底部向上亮至对应分数的位置。 |
| `icon` | string | 图标 ID。 |
| `id` | string | 供连线和父级关系引用的标识符。 |
| `importance` | integer | 给定客户需求的相对重要性权重，无量纲。 |
| `inset` | number | 从裁切边界向内到达安全区的距离，各边相同。 |
| `instrument` | string | 给定的无固定音高乐器的名称。 |
| `inbound` | boolean | 上下文图中某个节点的连线是否指向系统。 |
| `hiddenLabel` | string | 对检索范围内没有找到的相关项的说明，例如“仍未检出”。 |
| `inCount` | integer | 一个周期内新进入某一群体的数量，取整数，例如新入职人数或新增客户数。 |
| `inLabel` | string | 每期新进入群体的对象的名称，例如“新入职人员”，与 `outLabel` 对应。 |
| `inService` | string | 容量受限的资源当前正在服务的对象的标签，不包括仍在排队等候的对象。 |
| `initiatives` | array | 安排在路线图上的各项工作。 |
| `input` | object | 作为离散变换输入源的具名采样序列。 |
| `inputs` | array | 一次变换消耗的资源、数据或请求，或逻辑门中依次排列的具名布尔输入。 |
| `intensity` | integer or number | 在指定单位和传播模型下给出的入射强度。 |
| `intervalDays` | integer | 某一保留层级所保留的相邻两份副本之间相隔的整天数。 |
| `intervalLength` | integer | 每个被观测的运行时段共同的持续时间。 |
| `introduced` | array | 修订计划或范围时新增的工作。 |
| `introducedLabel` | string | 标明修订后的计划或范围中新增工作的标题。 |
| `inputsLabel` | string | 变换的各项输入上方的标题。 |
| `inflows` | array | 从循环外部流入各状态的数量。每笔流入注明目标状态、来源和流入量。 |
| `inflow` | number | 一个周期内的流入量，用于与当期 `capacity` 对照。 |
| `inflowLabel` | string | 说明每期有哪些对象到达、要与可用容量对照的标题。 |
| `inlet` | object | 在任何回路将部分流量送回之前，进入线性流程的初始数量及其标签和说明。 |
| `issuedCount` | integer | 按指定出库顺序从可用入库批次中提取的单位总数。 |
| `issuedShares` | integer | 本次指定发行中新增的所有权份额数，取整数。 |
| `issues` | array | 各个隐而未现的问题。每项给出按同一单位衡量的规模及其已隐藏的整月数。 |
| `jobs` | array | 单个处理器按到达顺序接收的各项作业及其服务时长。 |
| `inviteCount` | integer | 邀请或推荐循环中向某一代发送的邀请总数，取整数。其中 `value` 是获接受的邀请数。 |
| `inventoryDays` | number | 库存平均在库天数。 |
| `investment` | number | 初始投资支出，以正数表示，在项目启动时扣除。 |
| `itemLabel` | string | 条目列上方的标题。 |
| `items` | array | 按时间跨度安排在路线图中的记录。 |
| `journalEntries` | array | 各笔带标识的日记账分录。在指定模型内，每笔分录的全部借方与贷方金额相等。 |
| `entryId` | string | 对某笔过账记录所属日记账分录的精确引用。 |
| `itinerary` | array | 按顺序给出的各段行程。每段行程连接两个由引用指定的站点，并注明所走的确切路线名称。 |
| `kernel` | object | 与给定输入序列做卷积运算的具名采样响应序列。 |
| `kerf` | number | 沿切割路径去除的材料的总宽度，路径位于切缝中央，宽度按指定的空间单位计。 |
| `kind` | string | 从固定集合中选取的一种变体。 |
| `kindCounts` | array | 将同一条目归入框架各固定类别的问卷回答数，按类别顺序排列，各项均为整数。 |
| `kinks` | array | 沿同一股流依次遇到的各个阻碍因素，每个因素会阻断到达该处的流量中的一定百分比。 |
| `kinds` | array | 按类别顺序给出的框架各固定类别的译名和说明。 |
| `keys` | array | 按原始弹子孔顺序给出的各把钥匙的完整支承高度轮廓。 |
| `keyLifts` | array | 钥匙在各个弹子孔处的支承高度，保持弹子孔原有顺序。 |
| `keyResults` | array | OKR 中各目标的可衡量关键结果。每项用 `group` 指明所属目标，并给出起始值、当前值和目标值。 |
| `label` | string | 卡片以外的图形标记上的短文本。 |
| `latestDate` | string | 明确记录的预测时间窗中最晚的交付日期。 |
| `ledgerEntries` | array | 给定的账簿收款记录。已明确对账分组时，一并提供所属组。 |
| `leftLabel` | string | 成对比较中的第一方或左侧一方的名称。 |
| `leftSampleCount` | integer | 某个配对分段左侧实际测得的样本数。 |
| `leftSuccessCount` | integer | 某个配对分段左侧实际测得的成功次数。 |
| `limit` | number | 扣除自留额后，每次事故的最高赔付金额。 |
| `latest` | integer | 三点估算中最晚的完工时刻，以从起点算起的经过时间表示。 |
| `layout` | string | 某个摆放位置所属的确切家具布置方案或物料配置。 |
| `lane` | string | 条目所在的泳道。 |
| `laneLabel` | string | 泳道列上方的标题。 |
| `lanes` | array | 泳道布局中的各行。 |
| `landingDepth` | integer or number | 楼梯上端平台沿梯段水平方向的长度。 |
| `later` | string | 较远期规划下方的说明。 |
| `layer` | string | 条目所在的层。 |
| `layers` | array | 系统中上下叠放的各个层级。 |
| `leader` | object | 组织中居于最高层的人员。 |
| `leadTime` | integer or number | 指定库存模型中从下单到收货所经过的时间。 |
| `leanPercentage` | number | 堆叠物体的中心相对于下方物体中心的横向偏移量，以占下方物体半宽的百分比表示。向左偏移时取负值。 |
| `leases` | array | 物业租金明细表中全部已出租的套间。 |
| `left` | object or integer or number | 左侧的内容，或以指定坐标单位给出的左边界内缩距离。 |
| `leftSupport` | integer | 左侧支点相对于平台原点的水平位置。 |
| `legs` | array | 相邻交接点之间首尾相接的各段运输过程。 |
| `length` | integer or number | 模型中某一跨度的实际长度。 |
| `lift` | integer | 模型中载荷向上移动的距离，以指定的长度单位计。 |
| `level` | string | 网格单元格所对应的有序评级的确切名称。 |
| `levelLabel` | string | 说明有序量表各等级评价什么的标题，显示在图例上方，例如“成熟度”。 |
| `levelNames` | array | 有序量表各等级的名称。 |
| `letters` | array | 构成首字母缩略词的各个词语，按拼写顺序排列，每项用其首字母表示。 |
| `levels` | array | 按顺序排列的金字塔层级或成熟度等级，或明确给出的标量等值线阈值。 |
| `likelihoodRatio` | number | 给定命题成立时观测到某项证据的条件概率，与其互补命题成立时观测到同一证据的条件概率之比。 |
| `ligands` | array | 指定四面体立体中心上各不相同的取代基。 |
| `latitude` | number or integer | 按指定角度单位和投影模型给出的地理纬度。 |
| `lineItems` | array | 各个带标识的发票明细行中相互匹配的报价数量、报价单价、计费数量和计费单价。 |
| `loadAmount` | number | 给定的力或重量的大小，以指定的载荷单位计。 |
| `loadPercent` | number | 负载占某项自身容量的百分比。100 表示刚好满载，超过 100 表示超载。 |
| `loadLabel` | string | 说明各 `loadPercent` 值衡量什么的标题，显示在对应坐标轴上，例如“团队利用率”。 |
| `losses` | array | 各笔具名损失量，每笔都从其指定阶段的水平中扣除，按给定顺序绘制。 |
| `lossPercent` | integer | 某个阻碍因素拦下的流量占到达该处流量的整数百分比，20 表示 20%。 |
| `loadIntervals` | array | 各个确切用电计划下功率保持恒定的时间段。 |
| `loadPosition` | integer | 外力作用点相对于平台原点的水平位置。 |
| `locations` | array | 各个服务地点及其坐标和当地实测需求量。 |
| `lots` | array | 可相互替代的同类物品的各个入库批次，注明日期和标签，按可出库的顺序排列。 |
| `longitude` | number or integer | 按指定角度单位和投影模型给出的地理经度。 |
| `locations` | array | 连续的具名作业地点，按其在指定推进路线上的位置依次排列。 |
| `loop` | string | 阶段所属的循环。 |
| `loopCount` | integer | 一条路线重复走过同一路段的次数，例如返工轮数、重新提交次数或重复联系次数。 |
| `loops` | array | 双环循环中的各个回路，包括带正负号的因果模型中精确给出的闭合有向边序列。 |
| `loadUnit` | string | 给定物理载荷的单位。按声明区分分布载荷和集中载荷，须与跨度的长度单位区分。 |
| `localTime` | integer | 要查询的本地时钟读数。该读数与指定的准确时间各阶段及其时钟偏移量使用同一时间单位。 |
| `load` | integer | 指定提升模型中阻碍提升的力。 |
| `loads` | array | 给定的复数电气负载，保留各自精确的电阻值和电抗值。 |
| `low` | string | 坐标轴低值端的标签。 |
| `lowInput` | string | 敏感性分析中要测试的某个输入量的较低设定值，例如 −10%。 |
| `lowPrice` | number | 某交易时段的最低价，使用统一的价格单位。 |
| `lowValue` | number | 输入量采用较低设定值时的给定结果。 |
| `machineSeconds` | number | 人工上料后设备无人值守运行的时长，单位为秒。 |
| `manualSeconds` | number | 操作员在某工位上作业的时长，单位为秒。 |
| `marks` | array | 网格中的编码标记，每个标记由 `row` 和 `column` 定位。 |
| `markValue` | integer | 单位图中每个相同标记代表的成员数，取整数。 |
| `marginLabel` | string | 价值链中利润部分的译名，与其他分组的译名一并提供。 |
| `marginPercent` | number | 利润占整体的百分比，分母与各项活动所占比例的分母相同，1 表示 1%。 |
| `margin` | number | 安全缓冲的可用余量，单位与对应的风险敞口相同。 |
| `massUnit` | string | 实际重量、体积重量和计费重量采用的统一单位。 |
| `majorityLabel` | string | 表示过半所需最少持有人数的名称，例如“巴士系数”。人数按份额从大到小累加计算，直至合计份额严格超过整体的一半。 |
| `maturities` | array | 利率曲线上从短到长排列的各个期限。每项给出一个标签，并用 `x` 表示以年为单位的期限。 |
| `maturity` | number | 在固定的一组债务中，给定期间内到期的本金。 |
| `maximum` | integer or number | 图中所示数量的给定上限。 |
| `maxLeadTime` | integer | 比较报价时可接受的最长交货期，以整天计，包含该上限。 |
| `measureLabel` | string | 所记录的计数代表的指标的确切显示名称。 |
| `members` | array | 各部门的人员、集合中成员的确切标识，或具名审批人及其投票权重。 |
| `merges` | array | 层次聚类中按发生顺序排列的各次合并，每次都指明合并的两个成员及合并时的距离。 |
| `maxOccurs` | integer | 给定文法产生式允许出现的最多总次数，包含该上限。 |
| `midpoint` | number | 给定薪资区间内用作薪酬政策参考的数值。 |
| `middleLabel` | string | 两个有权重的端点之间特意留空的中间区域的说明文字，例如“中间没有任何项”。 |
| `minimum` | integer or number | 给定数量、享受分档价格的批量或政策区间的下限。 |
| `minimumLabel` | string | 画成底线的给定最低值的名称，例如“契约规定的最低值”。 |
| `minimumReturn` | number | 仍值得继续投入的最低边际回报，即每增加一个单位的支出所增加的产出，投入与产出使用相同单位。1 表示盈亏平衡。 |
| `minute` | integer | 需求观测记录对应的当地时刻，以当地午夜起算的整分钟数表示。 |
| `mostLikely` | integer | 三点估算中最可能的完工时刻，即完工耗时的众数。 |
| `minOccurs` | integer | 给定文法产生式允许出现的最少总次数，包含该下限。 |
| `messageId` | string | 对给定消息的精确引用。 |
| `messages` | array | 参与者之间按发送顺序排列的消息。 |
| `measurement` | object | 一组定量数值的标签，以及可选填的共用单位。 |
| `metric` | string | 按用量计费时具体计量的对象。 |
| `metrics` | array | 统计布局中的各项统计指标，或基准测试中逐行列出的测量项。 |
| `metronomes` | array | 用同一速度刻度上的金字塔形节拍器表示的各个条目。每项给出以统一单位计的速率，也可提供目标速率。 |
| `milestones` | array | 时间轴或路线图上带日期的节点，或某个团队轨道上按顺序排列的里程碑。 |
| `model` | string | 计算所依据的数学或统计模型假设。该假设由作者声明，未经独立验证。 |
| `month` | integer | 从指定起点算起的逐月观测序号。 |
| `months` | array | 与所显示日期范围有交集的各个公历月份，附月份名称。 |
| `meter` | string | 指定的音乐拍号。 |
| `module` | integer | 给定的齿轮模数，即分度圆直径除以齿数所得的值，以指定的长度单位计。 |
| `movableTask` | object | 在各个候选日程中安排位置不同的那一项任务。 |
| `movingPulleys` | integer | 在指定穿绳方式下，随载荷一起移动的滑轮数量。 |
| `name` | string | 可以独立存在的对象的专有名称。 |
| `need` | string | 对价值链、关系矩阵或沃德利地图中某一给定用户需求或客户需求的精确引用。 |
| `negativeCount` | integer | 在给定观测值或评分下，已知结果为负类的数量，取整数。 |
| `negativeLabel` | string | 二元分类中实际观测到的负类的名称。 |
| `neither` | integer | 覆盖情况快照中既不属于第一个集合也不属于第二个集合的人数。 |
| `netAssetValue` | number | 按投资者报告口径计算的期末基金剩余资产净值。 |
| `netIncome` | number | 指定报告期内的净利润，会计口径与收入一致。 |
| `newest` | object | 最近计入的一个单位。绘图时单独列出，计数时归入其 `group` 所指定的分组。 |
| `newHolder` | string | 在本次指定发行中获得全部新增份额的持有人名称。 |
| `normalStressX` | number | 按指定张量约定给出的、垂直于 x 轴的截面上的法向应力，保留正负号。 |
| `normalStressY` | number | 按指定张量约定给出的、垂直于 y 轴的截面上的法向应力，保留正负号。 |
| `next` | string | 下一阶段规划下方的说明。 |
| `nodes` | array | 图、树或图表中的节点。 |
| `nominal` | number | 零件或实际槽位的公称尺寸。 |
| `motif` | object | 给定的原始图形几何形状，其位置和范围按指定的变换确定。 |
| `matches` | array | 按指定对阵表格式及原始签位顺序给出的全部比赛结果。 |
| `matchScores` | object | 一场比赛结果中给出的双方得分。 |
| `loserScore` | string | 一场比赛中败方的成绩，按原文显示。 |
| `moves` | array | 在指定的有限棋盘移动模型中给出的候选落点，每个落点都有标识。 |
| `observations` | array | 在指定观测坐标、时刻或日期上给出的一系列实测值或计数。 |
| `obstacleId` | string | 对给定平面图中已放置障碍物的精确引用。 |
| `obstacles` | array | 按指定碰撞判定约定给出的空间区域，每个区域都有标识。 |
| `note` | object | 步骤旁的一条附注。 |
| `notes` | object | 按图表分区或方向分组的说明文字。 |
| `now` | string | 当前阶段规划下方的说明。 |
| `observationTime` | number | 展示完整事件模型的状态时所取的观测时刻。 |
| `observation` | string | 实际观察到的状况或症状，须与解释该状况或症状的假设区分开来。 |
| `numerator` | integer | 计算确切占比时选中的单位数。明确填入 `null` 表示选中数量未知。 |
| `objective` | object | 在连续可行域内要求最大化的具名线性目标量。 |
| `objectives` | array | OKR 树中的各项目标，每项目标都有标题。 |
| `offers` | array | 针对相同范围、可相互比较的各份报价，包含价格和交货期。 |
| `offsetMinutes` | integer | 某地点的本地时间相对于 UTC 的偏移量，以需加到 UTC 上的整分钟数表示。 |
| `offset` | integer | 在指定的偏移量恒定阶段内，本地时钟与准确时间之间的偏移量，保留正负号。 |
| `onwardDistance` | number | 从中转枢纽到货物目的地的共用路线距离。 |
| `openPrice` | number | 一个观测交易时段的开盘价。 |
| `operators` | array | 各项之间的运算符，数量比项数少一个，可为加（`plus`）、减（`minus`）、乘（`times`）或除（`divide`）。 |
| `operations` | array | 按原始顺序给出的符号操作，明确每项操作如何消耗输入或产生输出。 |
| `opportunities` | object or array | 机会象限，或有助于改善某个具名结果的各项带标识的机会。 |
| `opportunity` | string | 可以改善旅程某一阶段的做法或条件。 |
| `optionName` | string | 对某个给定决策方案的精确引用。 |
| `options` | array | 被比较的各个选项。 |
| `orbitals` | array | 给定的各个轨道能级、轨道标识和占据情况。 |
| `obstacle` | object | 指定的空间障碍物，路线不得进入其内部。 |
| `orderCost` | number | 每下一笔补货订单所需的固定成本。 |
| `orders` | array | 各笔具名订单及其确切的备妥时刻，使用同一时钟。 |
| `orientation` | string | 在平面图中摆放尺寸固定的家具时，占地区域的朝向。横放用 `horizontal`，竖放用 `vertical`。 |
| `origins` | array | 各个发货地点，每个地点给出发运次数和用于比较的各段距离。 |
| `outages` | array | 各个带标识的服务不可用的起止时刻。 |
| `outcome` | object | 流程的终点。 |
| `outcomeLabel` | string | 给定的测量结果标签，或对计为成功的情形所用的标签。 |
| `outcomes` | array | 指定方案下所有可能的随机结果及各自的发生概率和收益。 |
| `outputs` | array | 变换产生的结果、产品或交付物。 |
| `outflows` | array | 从循环内各状态流向外部的数量。每笔流出注明来源状态、去向和流出量。 |
| `outCount` | integer | 一个周期内离开某一群体的数量，取整数，例如离职人数或流失客户数。 |
| `outLabel` | string | 每期离开群体的对象的名称，例如“离职人员”，与 `inLabel` 对应。 |
| `outlet` | object | 经过各个回路后从线性流程中流出的数量及其标签和说明。 |
| `outputsLabel` | string | 变换的各项输出上方的标题。 |
| `openingBacklog` | integer or number | 排队模型开始时等待处理的工作量。 |
| `openingLabel` | string | 显示第一期开始前给定总量的列名，例如“计划”或“期初”。 |
| `opening` | object | 进行一维间隙检查时，给定实体槽位的尺寸上下限。 |
| `openingStock` | integer or number | 指定库存周期开始时的库存数量。 |
| `otherCount` | integer | 某个层级中不属于所跟踪群体的所有其他人员的总数，取整数。 |
| `otherLabel` | string | 所有不属于跟踪群体的人员的名称，与 `trackedLabel` 对应。 |
| `owners` | array | 按阅读顺序排列的人员或团队，每一方给出各自的待办事项数。 |
| `outside` | boolean | 某个组是否位于边界以外。 |
| `overhangDepth` | number | 遮阳板伸出墙面以外的水平投影长度。 |
| `overhangHeight` | number | 遮阳板前缘相对于被遮挡洞口底边的高度。 |
| `overlap` | object | 两个集合共有的部分。 |
| `overlaps` | object | 各个两两重叠区域的标签。 |
| `overlapLabel` | string | 标明由给定区间或区域计算出的共同交集的标题。 |
| `overallLabel` | string | 表示逐级递减后最后一级保留的数量占初始总量的比例的标题。该比例由系统计算并四舍五入，例如“设备综合效率（OEE）”。 |
| `overdueLabel` | string | 图例中对计算后判定已超过所在行目标时长的单元格的说明，例如“超过 SLA 时限”。 |
| `overrides` | array | 在某一作用域内明确指定的替代设置，逐项给出确切值。 |
| `owner` | string | 对某项工作负责的人员或团队。 |
| `ownerLabel` | string | 负责人所在列的标题。 |
| `ownershipPercent` | number | 按股权全部转换后的口径计算的持股百分比。 |
| `packColumns` | integer | 采购的每箱商品内部，单件商品摆放位置的列数。 |
| `packRows` | integer | 采购的每箱商品内部，单件商品摆放位置的行数。 |
| `painPoint` | string | 用户在旅程某一阶段遇到的痛点。 |
| `pages` | array | 按读者阅读顺序给出的完整页面内容，保留各页不可更改的原始序号。 |
| `parcels` | array | 各个具名的运输包裹及其外部尺寸和实际质量。 |
| `parent` | string | 节点或组的父级 `id`。 |
| `partialLabel` | string | 图例中对“部分”标记的说明，可指功能表中表示部分支持的单元格，也可指只对齐了一部分的元素。 |
| `parents` | array | 对子女所对应的父母的精确引用。 |
| `particles` | array | 按原始顺序给出的外部粒子状态。 |
| `pairs` | array | 配对的观测记录，每对包含按同一口径测得的两个数值或两个二维坐标位置。 |
| `participants` | array | 时序图中相互传递消息的各方，每一方都有一条生命线。 |
| `partitionX` | number | 可拆卸房间隔断相对于房间占地范围原点的水平位置。 |
| `parts` | array | 属于同一装配体的零部件，或构成某一可计量整体的各部分。各项使用与相应关系匹配的字段。 |
| `partId` | string | 对给定原料部件或装配零件的精确引用。 |
| `partLabel` | string | 在各个整体中单独突出的同一部分的名称，例如某家公司在各期市场中的份额。 |
| `pass` | string | 检查通过时所走分支的标签。 |
| `passivesLabel` | string | 净推荐值中被动者群体的本地化名称，指打分为 7 分或 8 分的人。 |
| `pattern` | string | 给定的布尔蕴含项，按指定变量顺序保留固定位和不受约束的位置。 |
| `payableDays` | number | 从采购到向供应商付款的平均天数。 |
| `payer` | string | 给定运输区段中承担运费的一方。 |
| `pieces` | array | 在完整、有限的国际象棋棋盘局面中占据各格的棋子，每枚棋子都有标识。 |
| `pitchRadius` | number | 安装孔位图的中心到每个孔中心的距离。 |
| `placements` | array | 各个原料排样方案或公称尺寸配合方案中已精确定位的零件。 |
| `plannedCount` | integer | 按给定计划预计达到的数量，取整数。 |
| `plannedLabel` | string | 显示在标记旁的给定计划量或当前量的名称，例如“5 月计划”。 |
| `plannedValue` | number | 截至报告日按进度计划应完成工作的累计预算价值，即累计计划价值。 |
| `platformDepth` | integer | 矩形平台沿第二个坐标轴的深度。 |
| `players` | array | 带标识的各位参与者及其按规定可担任的位置的引用。 |
| `people` | array | 图中要描绘的各个人物。 |
| `period` | string | 价格的计费周期，或对某个指定观测期的精确引用。 |
| `periods` | array | 表示不同时段的各列。 |
| `periodCount` | integer | 计算所得序列覆盖的等长周期总数，取整数。 |
| `periodLabel` | string | 说明依次排列的各期所计量内容的标题，例如“服务年限”。 |
| `phases` | array | 时间轴上的各个时段。 |
| `pillars` | array | 构成框架的各根支柱。 |
| `plan` | integer | 要突出显示的方案的序号。 |
| `plates` | array | 需要同时持续推进的各个事项。每项画成一只旋转的盘子，用倾斜程度表示给定值。 |
| `platformLength` | integer | 从指定的左侧原点起量取的平台绝对长度。 |
| `plans` | array | 各种定价方案。 |
| `plugged` | boolean | 给定的损失是否已经止住。止住时画上补丁，不再显示流出量。 |
| `points` | array | 在条目下方分条列出的简短辅助说明。 |
| `pointsLabel` | string | 两侧各自的 `points` 列表上方的标题，例如“待处理事项”。 |
| `ports` | array | 指定的卸货目的地顺序。 |
| `positiveCount` | integer | 在给定观测值或评分下，已知结果为正类的数量，取整数。 |
| `positiveLabel` | string | 二元分类中实际观测到的正类的名称。 |
| `power` | number | 某个负载时段内的电力需求，单位为千瓦（kW）。 |
| `powerBudget` | number | 可用的电力负载预算，单位为瓦。 |
| `preference` | number | 根据合同，在向普通股股东分配之前应优先支付给优先股股东的清算金额。 |
| `preferred` | object | 从一系列备选结果中单独选出的唯一理想结果，包含标题和说明。 |
| `priceUnit` | string | 价格和收费金额共用的货币单位。 |
| `probabilities` | array | 各项结果对应的给定概率，顺序与结果一致。模型假设另行声明，未经独立验证。 |
| `probability` | number | 指定结果发生的概率，以百分比表示。 |
| `probe` | object | 在指定空间坐标系中，用来判断几何覆盖情况的位置。 |
| `paths` | array | 带标识的几何路线，准确保留对各个途经点的引用及其先后顺序。 |
| `polarizers` | array | 按传播顺序排列的理想偏振片，每片给出标识和指定的透光轴旋转角度。 |
| `postings` | array | 完整的各笔借方或贷方过账记录，分别精确引用对应的日记账分录和总账科目。 |
| `pins` | array | 锁芯模型中按顺序排列的各对下弹子与上弹子。 |
| `priors` | array | 针对同一个指定二元命题给出的各个先验概率，每个概率都有标识。 |
| `principal` | number | 给定的借款本金，以指定的货币单位计，用来推算还款计划。 |
| `primer` | object | 子链指定的 5′ 端处给出的 RNA 子区间。 |
| `priority` | integer | 给定的配体优先次序，1 为最高，4 为最低。不得根据标签文字推断。 |
| `poles` | array | 三角形框架三个顶点上地位同等的三个概念。 |
| `position` | string | 条目所在的位置。 |
| `positionUnit` | string | 所给位置和距离共用的确切单位。 |
| `prefix` | string | 数字前的货币符号或其他标记。 |
| `preciseWithin` | number | 一组观测结果仍可判为精密时，各观测值围绕平均值所允许的最大离散程度，以统一单位计。 |
| `preferenceModel` | string | 明确给出的资源偏好规则，适用于每个指定的参与方。 |
| `primaryLabel` | string | 价值链中基本活动组的译名，与各区块标题的译名一并提供。 |
| `primaryActivities` | array | 按价值流动顺序排列的各项价值链基本活动，每项给出标题和所占份额。 |
| `price` | number or string | 价格。按数值绘图时使用数字，按原文显示时使用文本。 |
| `process` | object | 将输入资源转化为输出结果的过程。 |
| `profiles` | array | 各个具名的空间备选方案，每个方案都对应按确切顺序排列的几何截面。 |
| `progress` | number | 在某个检查点给出的完成百分比。 |
| `progressPercent` | number | 在某个检查点明确给出的完成程度，以百分点计，1 表示 1%。 |
| `processLabel` | string | 中间的变换过程上方的标题。 |
| `product` | string | 一次已观测购买行为中商品的确切标识。 |
| `products` | array | 在商品组合中连续陈列或按整箱订购的各组具名商品。 |
| `project` | string | 某笔现金流所属的确切项目。 |
| `projectionLabel` | string | 按请求将给定的平均进度外推到后续各期所得的预测名称。 |
| `producers` | array | 向中心枢纽发送数据的各节点。 |
| `projects` | array | 按同一估值口径相互竞争的各个投资项目。 |
| `promotersLabel` | string | 净推荐值中推荐者群体的本地化名称，指打分为 9 分或 10 分的人。 |
| `pros` | array | 赞成的要点。 |
| `prosLabel` | string | 赞成要点上方的标题。 |
| `purchases` | array | 实际观测到的已购商品与购物篮之间的归属关系。 |
| `quadrant` | string | 条目所在的象限。 |
| `quadrants` | array or object | 矩阵的四个象限。 |
| `quantity` | integer | 按指定计价模型或不可拆分的分配模型消耗或分配的单位数量，取整数。 |
| `question` | string | 执行检查时提出的问题。 |
| `queue` | integer | 有序流程中在某个阶段之前排队等候的事项数，取整数。 |
| `quote` | string | 发言者所说的话，逐字引用。 |
| `quotedQuantity` | integer | 与某条发票明细行相匹配的报价中所列单位数量，取整数。 |
| `quotedUnitPrice` | number | 与某条发票明细行相匹配的报价中所列的单价。 |
| `quotes` | array | 各条引语及各自的发言者。 |
| `rampWidth` | integer | 坡道各段沿第二个坐标轴的共同宽度。 |
| `ramps` | array | 按先后顺序汇入或离开主流的各股流量，每项给出标签、数值和方向（`in` 表示流入，`out` 表示流出）。 |
| `racks` | array | 并排放置的机柜，每个给出名称、以机架单位计的可用高度以及电力预算。 |
| `rank` | integer | 在排名中所处的名次。 |
| `ranking` | array | 一张选票中按偏好顺序给出的各个精确引用。 |
| `rate` | string | 漏斗相邻阶段之间的转化率，按原文显示。 |
| `ratePercent` | number | 每个还款期的利率，以百分点计，1 表示 1%。 |
| `rateLabel` | string | 各阶段相对上一阶段的留存率标题。比例由系统计算并四舍五入，例如“上一阶段的留存比例（已四舍五入）”。 |
| `ratings` | array | 针对同一项标准的各个评分。 |
| `reachRadius` | number | 从带标识的设施基准点出发，在平面内沿直线可达的距离。 |
| `reasons` | array | 支持同一命题的各条论据及其确切对应、带标识的证据。 |
| `receivableDays` | number | 从售出商品到收到客户付款的平均天数。 |
| `receivedDate` | string | 作为倒计时起点的收件日历日期。 |
| `recordedDate` | string | 事件或变更登记在册的日期。 |
| `relevantCount` | integer | 检索范围内相关项的总数，取整数。 |
| `recoveredCount` | integer | 被退回的成员中，返工后通过审核的成员数。 |
| `recovery` | array | 重试检查未通过后要执行的步骤。 |
| `records` | array | 经过确定性变换的各条带标识的数据记录，按给定顺序排列。 |
| `recoveryPointTarget` | number | 发生中断时，最多允许丢失中断前多少小时的数据，即恢复点目标。 |
| `recoveryTimeTarget` | number | 恢复到指定服务水平所允许的最长时间，单位为小时，即恢复时间目标。 |
| `referencePath` | array | 参考路线在共同起终点之间依次经过的精确途经点。 |
| `regions` | array | 同一空间范围内边界明确的各个具名区域，用于确定各项观测结果归属哪个区域。 |
| `relation` | string | 节点与系统之间连线上标示的关系文字。 |
| `relationKinds` | array | 明确声明的条目间关系类型，供各条连线精确引用。每种类型都包含标签，也可指定表示含义的颜色。 |
| `releaseDate` | string | 指定版本开始获得支持的第一个日历日。 |
| `remainingLabel` | string | 标明计算所得剩余量的标题，例如尚未使用的容量或给定范围内尚未完成的工作量。 |
| `sourceLabel` | string | 各股分流离开之前进入流程的整体的名称。 |
| `streams` | array | 沿主流依次分出的各股流量，每项给出标签、数值和方向。 |
| `total` | integer or number | 流程开始时给出的总量，绘制各个部分时以此为参照。 |
| `towers` | array | 以整单位计的各项工作，每项画成一座塔。塔的计划高度对应计划数量，实际建成高度对应实际数量。 |
| `upCount` | integer | 一个周期内从紧邻的下一级升入本级的数量，取整数，例如晋升人数。与从外部进入的 `inCount` 相对应。 |
| `upLabel` | string | 从主流向上流出的那类分流的名称。 |
| `removed` | array | 修订计划或范围时排除的工作。 |
| `reachedLabel` | string | 图例中对串联系统首次失效之前依次到达并确认正常工作的各部件的说明，例如“有响应”。 |
| `removedLabel` | string | 标明修订后的计划或范围中已排除工作的标题。 |
| `repeatEvery` | integer | 周期性例行任务相邻两个到期时刻之间的间隔，必须为正数。 |
| `repeatLabel` | string | 给定的阶段重复规则，例如每隔多久重复一次，或重复到满足什么条件为止。 |
| `repeatStage` | string | 在线性流程中，进入后续步骤之前唯一需要重复的阶段的确切标题。 |
| `required` | integer | 某个时段所需的人数，取整数，与该时段实际在场人数 `count` 对照。 |
| `requirements` | array | 与明确指定的阶段和工作流相对应的各项就绪检查。 |
| `response` | string | 对某一具体异议或质疑的回应。 |
| `responseScale` | number | 指数响应曲线中的支出尺度参数。 |
| `restrainingForces` | array | 明确提供的、阻碍拟议变更的定性因素。 |
| `restsOn` | array | 位于某个部件正下方并直接支撑它的各部件的确切名称。 |
| `responses` | array | 固定评分量表中每个分值对应的回答数，按分值顺序排列，各项均为整数。 |
| `retained` | array | 原计划或原范围中的工作，在修订后继续保留的部分。 |
| `retention` | number | 每次事故在保险赔付生效前先自行承担的金额，即每次事故的自留额。 |
| `retentionTiers` | array | 按保留间隔从短到长排列的各个保留层级。每级保留给定整数份副本，同一级的相邻副本相隔固定天数。 |
| `retainedLabel` | string | 标明修订后的计划或范围中继续保留的工作的标题。 |
| `retryLabel` | string | 回到前面步骤的循环箭头的标签。 |
| `retryTo` | string | 重试时返回的步骤的 `id`。 |
| `residual` | object | 预计条目经过处置后所处的单元格，由 `row` 和 `column` 定位。 |
| `resources` | array | 承受负载的各项资源，每项都给出当前负载和可承载的容量。 |
| `result` | object | 等式中各项运算得到的结果。 |
| `reactance` | number | 负载阻抗的虚部，即电抗，保留正负号。 |
| `revisions` | array | 同一目标历次修订后的值，从最早一次开始排列。每次注明日期和原因，最后一次为当前值。 |
| `reference` | object | 在每个被比较的序列旁重复显示的同一组参考数据，例如总体平均值或计划值。 |
| `referenceLine` | object | 作为带标签的线绘制的给定参考值或阈值。分类图还须给出两类标记的图例文字，一类表示位于线上或线下，另一类表示位于线上方。 |
| `rejectedCount` | integer | 在指定检验关口从到达该处的同一批次中剔除的单位数。 |
| `receiptQuantity` | integer or number | 一次库存补货中实际收到的数量。 |
| `reorderPoint` | integer or number | 指定库存模型中的再订货点。库存降至该水平或更低时，下达补货订单。 |
| `referenceResistance` | number | 用于对负载阻抗进行归一化的参考电阻，必须为正实数。 |
| `radius` | integer or number | 从指定圆心量起的半径，以统一的空间单位计。 |
| `recipients` | array | 指定分配规则下的各个接收方及其相对权重，每个接收方都有标识。 |
| `relationships` | array | 客户需求与技术特性之间已知强度的全部对应关系。 |
| `resistance` | number | 负载阻抗的实部，即电阻。 |
| `resizedSize` | object | 在指定缩放模型下，同一原始图形要调整到的目标尺寸。 |
| `returnedCount` | integer | 原始同期群中被退回进行一轮返工的成员数。 |
| `revenue` | number | 按指定期间和币种口径确认的收入。 |
| `reviewDates` | array | 记录各次里程碑预测的日期，按时间先后排列。 |
| `reviewMonth` | integer | 复核汇总计划时，从起点算起已经过的月数。 |
| `right` | object or integer or number | 右侧的内容，或以指定坐标单位给出的右边界内缩距离。 |
| `rightLabel` | string | 成对比较中的第二方或右侧一方的名称。 |
| `rightSampleCount` | integer | 某个配对分段右侧实际测得的样本数。 |
| `rightSuccessCount` | integer | 某个配对分段右侧实际测得的成功次数。 |
| `rightSupport` | integer | 右侧支点相对于平台原点的水平位置。 |
| `riserCount` | integer | 指定等阶直梯段中竖向升高的级数。 |
| `riserHeight` | integer or number | 每级等高台阶的竖直高度。 |
| `ring` | integer | 条目所在的环的编号。 |
| `rings` | array | 围绕中心枢纽的各个环，或从原点或中心向外扩展的同心环带。 |
| `riskHolder` | string | 在给定运输区段中承担货物风险的一方。 |
| `role` | string | 在指定情境中，某个人、给定的外部状态或论证组成部分所起的作用。 |
| `roomDepth` | integer | 房间矩形平面图的进深，以指定的长度单位计。 |
| `roomWidth` | integer | 房间矩形平面图的宽度，以指定的长度单位计。 |
| `rotation` | integer or number | 按明确指定的角度单位和方向约定给出的旋转量，保留正负号。 |
| `roof` | object | 支柱上方的顶部结构。 |
| `rootLabel` | string | 用地面线以下的深度表示的隐性投入指标的名称，例如“截至目前已投入的资本”。 |
| `rootValue` | number | 某个阶段的隐性投入，按比例绘制为地面线以下的深度，与可见的 `value` 对照。 |
| `rounds` | array | 按先后顺序排列的各轮循环，每轮都要经过相同的阶段。 |
| `roundLabels` | array | 淘汰赛对阵表从第一轮到决赛的各轮标题，每轮一个。 |
| `routeId` | string | 对给定具名连续路线的精确引用。 |
| `routes` | array | 保留各区段原有顺序的具名服务路线或实际路线，也可表示属于指定可靠性阶段的备选路线。 |
| `routines` | array | 各项具名的周期性活动，以及给定的首次到期时刻和重复间隔。 |
| `row` | integer or string | 单元格所在的行。按接口约定使用从 0 开始的行索引，或给定的确切行标识。 |
| `rotated` | boolean | 是否将矩形零件旋转四分之一圈后放置，使长宽两个尺寸互换。 |
| `rowAxis` | string | 行轴的标签。 |
| `rows` | array | 表格或网格的各行。 |
| `ruleRegions` | array | 定义在两个指定数值轴上的矩形规则区域，每个区域的边界独立判定。 |
| `runtimeVersion` | string | 在多项版本必须同时兼容的组合中，对指定运行时版本的精确引用。 |
| `runtimeVersions` | array | 运行时版本轴上的全部标签。 |
| `satellites` | array | 分布在中心枢纽周围的各个条目。 |
| `scale` | string | 图表按等级还是按分数进行评价。 |
| `scenarioName` | string | 对某个给定情景的精确引用。 |
| `scopeId` | string | 对设置继承树中某个作用域的精确引用。 |
| `scoreMax` | integer or number | 可以达到的最高分数。 |
| `seats` | integer | 给定布局中实际分配给某张桌子的椅子数。 |
| `secondOnly` | integer | 覆盖情况快照中只属于第二个集合的人数。 |
| `selectedAdapter` | string | 在各个运行时之间进行比较的确切适配器版本。 |
| `selectedClient` | string | 在各个运行时之间进行比较的确切客户端版本。 |
| `selectedId` | string | 需要突出显示其测量关系的那条记录的确切标识。 |
| `selectedLabel` | string | 所选记录所附陈述上方的标题。 |
| `serviceDepth` | number | 检修区从设备占地区域的某一侧直线向外延伸的距离。 |
| `settingId` | string | 对某个给定设置项的精确引用。 |
| `settings` | array | 各个带标识的设置项，以及它们在根作用域中的默认值。 |
| `settlementUnit` | string | 用于比较结算成本的本币的确切名称。 |
| `sharePercent` | number | 某一部分占整体的百分比，1 表示 1%。 |
| `shares` | integer | 某一带标识的持有人在其所属权益类别中持有的份额数，取整数。 |
| `sizeUnit` | string | 各条目规模共用的单位。 |
| `shelf` | string | 连续陈列同一种商品的目标货架层的确切标签。 |
| `shelves` | array | 零售货架陈列图中按顺序排列的各层货架。 |
| `sideSeats` | integer | 一排座位左右两侧区块各自的座位数。 |
| `slabThickness` | integer | 剖面图中所绘材料在竖直方向上的厚度。 |
| `slackLabel` | string | 表示并行工作流可用时差的名称，例如“时差”或“浮动时间”。该时长由系统计算，指在不推迟最终完工时间的前提下，这项工作最多可以延误多久。 |
| `spend` | number | 按统一货币口径计的支出金额。 |
| `spotRate` | number | 在某个即期汇率情景下，每单位外币对应的本币金额。 |
| `stack` | integer | 积载贝位中沿横向排列的箱列编号，从 1 开始。 |
| `stacks` | integer | 集装箱贝位横向可排布的箱列数。 |
| `stops` | array | 给定行程中按顺序排列的各个停靠点。 |
| `strands` | array | 编织物中各股连续股线的不同标识，按初始顺序排列。 |
| `sheet` | object | 原始平面纸张的尺寸和确切的共用空间单位。 |
| `scores` | array | 某个候选对象的各项得分。 |
| `scenarios` | array | 按指定顺序排列的具名运行条件或备选预测序列。 |
| `scope` | array | 燃起图中各期末应达到的累计总量，各期之间可以不同。 |
| `scopeLabel` | string | 表示燃起图中已完成工作量要达到的累计总量的标题。 |
| `samples` | array | 带标识的原始数值观测记录，明确注明每条记录所属的组。 |
| `sampleSize` | integer | 按同一验收抽样规则进行评估的独立观测数。 |
| `section` | string | 任务所属的分区。 |
| `sections` | array | 文档或实体剖面中按顺序排列的各个区段，列明其用途、内容或实测几何形状。 |
| `setupDuration` | integer or number | 指定重复作业模型中每次准备工作的持续时间。 |
| `segment` | integer | 具名模型中要突出显示的固定分段的编号。 |
| `segments` | array | 圆环图的各扇区、示意轮盘中同级的扇区、可加总贡献量的各个分段、数量与数值配对构成中的各部分，或采用曲线的固定人群细分。 |
| `selectedIndex` | integer | 给定的离散输出索引或覆盖采样索引，用于指明要突出展示哪一项的计算过程。 |
| `sensitivities` | array | 单因素敏感性分析中的各个不确定输入。每项给出测试时的高低设定值及相应结果。 |
| `series` | array | 图表中的各个具名数值序列，每个类别对应一个值。 |
| `sequences` | array | 各个带标识的完整符号序列，以及指定的角色和相对于原始序列的偏移量。 |
| `sequence` | string | 某一指定序列中按原顺序给出的确切符号。 |
| `shearStress` | number | 按指定正交面约定给出的对称剪应力分量，保留正负号。 |
| `shearHeight` | integer | 锁胆与外壳交界面相对于指定钥匙支承基线的共同高度。 |
| `serviceId` | string | 对某个给定服务的精确引用。 |
| `services` | array | 以卡片形式展示的服务，或在中断时间泳道中标明的服务。 |
| `sessionCount` | integer | 从页面顶部进入的实测会话总数，取整数。 |
| `sets` | array | 各个具名集合，用界定成员归属的边界或带图例的成员归属行表示。 |
| `sides` | array | 对比中的各方。 |
| `sites` | array | 位置已给定的各个站点及其属性，例如实测业务量，或确切的工作时段和相对于 UTC 的偏移量。 |
| `side` | string | 在指定国际象棋局面中某枚棋子所属的一方，或在成对比较中某项所属的一方。 |
| `slopes` | array | 用同一座山的不同坡面表示的各个累积储量。每项给出每期增加的量及其临界深度。 |
| `slots` | array | 沿日历网格一侧从上向下排列的各个时间段。 |
| `softLabel` | string | 在将要素分为硬性和软性两组的框架中，软性要素一组的标题。 |
| `solutions` | array | 各项拟议解决方案，分别对应明确指定的机会。 |
| `species` | string | 给定的、模型所支持的粒子种类标识。 |
| `span` | object | 按顺序排列的各期中的一段子范围，用 `start` 和 `end` 两期的确切名称表示。 |
| `standingPercent` | integer | 某项仍然完好的部分占原本完整状态的百分比，取整数，100 表示完好无损。 |
| `spins` | array | 按常规自旋表示法给出的某个轨道的电子占据情况。 |
| `spools` | array | 画成线轴的各个明细项，每项都给出原始数量和剩余数量。 |
| `standard` | string | 用于巩固改进成果的标准、规则或惯例的名称。 |
| `stage` | string | 条目所在的阶段。 |
| `stages` | array | 流程、循环、漏斗或旅程中的各个阶段。 |
| `stageNames` | array | 按阶段顺序给出的框架各固定阶段的标题译文。 |
| `stations` | array | 行程示意图中的各个具名站点，或按路线途经顺序给出的站点精确引用。 |
| `stackLabel` | string | 以草堆表示的检索总体包含哪些对象，例如“已筛查的银行卡支付交易”。 |
| `stitchCount` | integer | 各指定针织横列中，截取区域内的线圈位置数。 |
| `start` | integer or number or string | 范围的起点，可为按原文显示的日期、数值边界或整数位置索引。 |
| `startCount` | integer | 在成员固定的同一批次中，到达第一个检验关口的原始单位数。 |
| `startLabel` | string | 路线起点的名称，与路线最终到达的 `outcome` 对应。 |
| `stateCode` | string | 指定地理图集中由两个字母构成的确切州代码。 |
| `startMinute` | integer | 周期性工作时段的开始时刻，以当地午夜起算的分钟数表示。 |
| `startPercent` | number | 给定边界的起始值，以百分点计，1 表示 1%。 |
| `states` | array | 状态机中声明的各个状态，或同一批对象在配对分类中声明的各个状态。 |
| `stats` | array | 起辅助说明作用的统计指标。 |
| `status` | string | 状态文字。 |
| `statusLabel` | string | 状态列上方的标题。 |
| `staves` | array | 用木桶侧板表示的各项评分因素，每块侧板的高度对应得分，最短的侧板决定木桶能盛水的高度。 |
| `steps` | array | 流程中的各个步骤。 |
| `systems` | array | 人员拥有访问权限的各个系统、资源或职责，以及各项权限的持有人数，人数取整数。 |
| `stones` | array | 在完整、有限的棋盘局面中位于确切交点的黑子或白子，每枚棋子都有标识。 |
| `strategies` | array | 各项拟议行动，精确引用每项行动所结合的因素。 |
| `safetyStock` | integer or number | 在指定库存模型中，收货时仍然保有的储备数量。 |
| `strengths` | object | 优势象限。 |
| `strings` | array | 乐器上按顺序排列的全部琴弦，以及每根弦的按弦、空弦或消音状态。 |
| `submittedCount` | integer | 进入给定审核流程的原始同期群的成员数。 |
| `sunElevation` | number | 在垂直于墙面的平面内，太阳高于地平线的角度，单位为度。 |
| `supplier` | string | 各类支出中共用的确切供应商标识。 |
| `supplierId` | string | 对最初获分配某项任务的供应商的精确引用。 |
| `suppliers` | array | 在指定的一一对应覆盖模型中给出的各个供应商，每个供应商都有标识。 |
| `supportedCombinations` | array | 允许同时使用的全部确切版本组合清单。 |
| `swingLength` | integer | 铰接面板按指定范围摆动时，沿半径方向可达的距离。 |
| `tables` | array | 指定房间布局中各张桌子的确切坐标、占地区域和配椅数量。 |
| `taktSeconds` | number | 每生产一个需求单位可用的生产时间，单位为秒。 |
| `targetDate` | string | 为独立里程碑目标指定的达成日期。 |
| `tariffPeriods` | array | 同一天的时钟上首尾相接的各个时段，以及每个时段给定的确切单价。 |
| `thickness` | number | 给定的材料厚度或沿半径方向的构造深度，以指定空间单位计。 |
| `threshold` | integer | 用于界定分布边界或审批界限的给定数值阈值。 |
| `timing` | object | 全部持续时长及其共用的单位。 |
| `thresholds` | array | 为实测状态分类而提供的各个策略边界，按顺序排列。 |
| `tiersHigh` | integer | 竖直方向上能够支撑的集装箱最大堆叠层数。 |
| `time` | number | 在明确指定的共同时间轴上，观测或事件发生的时刻。 |
| `tooCheap` | number | 认为给定价格过低的受访者比例。 |
| `tooExpensive` | number | 认为给定价格过高的受访者比例。 |
| `topHeight` | integer | 竖向显示区域顶边的给定高度。 |
| `tradedUnits` | integer | 某个市场观测交易时段内的成交量。 |
| `transientRate` | number | 销售给散客的每间客房带来的净贡献。 |
| `turns` | integer | 几何模型中完整旋转的圈数。 |
| `variantCount` | integer | 实验中变体组的受试对象观测总数。 |
| `variantSuccesses` | integer | 变体组中实际观测到的转化次数。 |
| `versions` | array | 给定的硬件或软件版本及其确切的支持期限边界。 |
| `verticalRise` | integer | 沿某一段坡道上升的竖直高度。 |
| `viewpoints` | array | 视线剖面图中给出的各个观测位置。 |
| `volatility` | number | 同一投资期限内收益率的标准差，以百分比表示。 |
| `volumeDivisor` | number | 在指定运输计费规则下，每单位体积重量所对应的包裹体积。 |
| `voteWeight` | integer | 具名审批人掌握的投票权重，取整数。 |
| `walkSeconds` | number | 当前步骤完成后操作员移动所需的时间，单位为秒。 |
| `warpEnds` | array | 给定局部交织方案中按顺序排列的纵向经纱，每根都有标识。 |
| `watts` | number | 指定的规划用电负载，单位为瓦。 |
| `weftPicks` | array | 给定局部交织方案中按顺序排列的各次横向引纬，每次都有标识。 |
| `subcauses` | array | 因果分析中某项原因下一层的各个影响因素，分别解释该原因为什么会出现。 |
| `subject` | object | 描述或评判的对象。 |
| `subjectLabel` | string | 共同主题上方的标题。 |
| `peerLabel` | string | 用于与评估对象进行基准比较的同类群体的名称。 |
| `subtext` | string | 图表标题下方的一行副标题。 |
| `suffix` | string | 数字后表示单位或数量级的文字。 |
| `support` | string | 旅程某一阶段中为服务交付提供支持的内部流程或系统。 |
| `supportEnd` | string | 指定版本的支持截止日期，不含当天。 |
| `supportLabel` | string | 价值链中支持活动组的译名，与各区块标题的译名一并提供。 |
| `supports` | array | 某一主体所依赖的各个具名支撑来源，每项给出数量以及当前是否仍然有效、面临风险或已经失去。 |
| `supportActivities` | array | 价值链中从上到下排列的各项支持活动，每项给出标题和所占份额。 |
| `symbols` | array | 词元文法中确切给出的字面词元定义或不解析其内部结构的非终结符引用定义。 |
| `targetLabel` | string | 指定目标值或计划值的名称，例如仪表目标标记旁的名称或计划列上方的标题。 |
| `targetLevel` | string | 某项要达到的指定等级的确切名称。 |
| `targetPeriod` | string | 工作最迟应完成的时期所对应的确切类别，在图中横跨绘图区标出。 |
| `system` | object | 上下文图所描述的系统。 |
| `target` | integer or number | 为某个实测值给出的参考量。 |
| `targetPercent` | number | 指定时间窗内的目标百分比，`99.9` 表示 99.9%。从 100% 中扣除该比例后，剩余部分即为允许的余量。 |
| `tieBreak` | string | 当计算得出的分配余数完全相等时，用来确定先后顺序的明确规则。 |
| `teeth` | integer | 齿轮的实际齿数。 |
| `tags` | array | 条目上的胶囊形标签。 |
| `takeaways` | array | 依次编号的要点。 |
| `tasks` | array | 清单、矩阵或日程中的任务，或给出预计完工时间的具名工作流。 |
| `terms` | array | 表达式或等式的各个组成项，按原文阅读顺序排列。 |
| `text` | string | 单元格或备注中的文字。 |
| `thought` | string | 用户在旅程某一阶段的想法。 |
| `threats` | object | 威胁象限。 |
| `tier` | integer | 要突出显示的档位的编号。 |
| `tierName` | string | 某个方案在给定产品系列中所属档位的名称。 |
| `timeUnit` | string | 时间模型中各个量共用的时间单位名称。 |
| `timeToPlateau` | string | 从固定量表中选取的时长，表示某项达到主流生产力水平还需要多久。 |
| `timeToPlateauLabel` | string | 达到生产力稳定期所需时间的图例标题译文，与各阶段的译名一并提供。 |
| `timeReference` | string | 测量事件或观测时间段时共用的时间坐标参考基准。 |
| `timeRange` | object | 在指定的共同时间轴上选定的时间区间。起止点使用该时间轴上的数值坐标或确切的日历日期。 |
| `timers` | array | 给定的各个计时器区间，每个区间与一条精确引用的消息关联。 |
| `tiers` | array | 各个定价档位。 |
| `tiles` | array | 矩形树图中面积与数值成比例的各个区块，每个区块注明所属的组。 |
| `title` | string | 卡片、内容块或整张图的标题。 |
| `to` | string | 关系或指定操作中目标记录的确切标识。 |
| `todayDoor` | integer | 倒计时中当天所对应的格子编号，从 1 开始。 |
| `toCardinality` | string | 一项关系中有多少个 `to` 端的实体参与。 |
| `tone` | string | 用于表达条目含义的颜色。 |
| `topLeft` | string | 左上象限的标签。 |
| `topRight` | string | 右上象限的标签。 |
| `tools` | array | 以同一把多功能工具上的各件工具表示的能力，每件工具按给定的采用率展开。 |
| `topic` | string | 思维导图的中心主题。 |
| `topic` | string | 生产者发布消息或消费者读取消息的频道，显示在相应连线上。 |
| `totalCount` | integer | 检索范围内的条目总数，取整数。 |
| `totalLabel` | string | 计算所得总量的标签。 |
| `touchpoints` | array | 用户在旅程某一阶段与产品接触的各个触点。 |
| `tracks` | array | 并行推进的各条步骤轨道。 |
| `trackedCount` | integer | 某一层级中所跟踪群体的人数，取整数。 |
| `trackedLabel` | string | 要在各个层级跟踪其占比的群体的名称。 |
| `traits` | array | 为对比中的一方列出的各项特征。 |
| `turn` | string | 给定的有限棋盘局面中，当前轮到走子的一方。 |
| `turnLabel` | string | 标明给定 `turn` 的标题，表示当前正在计时或轮到走子的一方，例如“对方走棋”。 |
| `transitions` | array | 各状态之间的转移，每次从一个确切的状态 ID 指向另一个状态 ID。对于已配对的同期群，还要给出各次转移的数量。 |
| `unalignedLabel` | string | 图例中对未对齐标记的说明，例如用请求所用的语言表示“未对齐”。 |
| `unavailable` | integer | 某成员的 `capacity` 中，本期无法使用的整单位数，例如休假天数。 |
| `unavailableLabel` | string | 说明哪些可用单位因故无法使用的标题，例如“休假”。 |
| `uncapturedLabel` | string | 低于所给最低价格或阈值、未落入任何档位的观测数的说明，例如“因价格过高而被排除”。 |
| `unknownLabel` | string | 表示观测值无法取得或未指定的显示标签，须与已知数值为零的情况区分。 |
| `unions` | array | 父母的配对关系，以及每对父母所对应的确切子女名单。 |
| `unit` | string | 各个数值所用的单位。 |
| `uniformLoad` | number | 均匀作用于模型中某一跨度上的载荷大小，必须为正数。 |
| `unitDuration` | integer or number | 指定作业模型中处理一个完整单位所需的时长。 |
| `unitValue` | number | 每个用于计数的单位标记（筹码、代币或方块）所代表的量。该量须能整除各个数值，并采用与这些数值相同的前缀和数量级。 |
| `utilizationLabel` | string | 表示使用中或在线部分占给定总容量的比例的标题。该比例由系统计算并四舍五入，例如“运行中（已四舍五入）”。 |
| `unitPrice` | integer or number | 在某一用量区间或线性成本模型中，每个单位的收费金额，必须非负。 |
| `variableCost` | integer | 指定成本模型中每个单位的非负变动成本，以整数个货币辅币单位计。 |
| `value` | integer or number or string | 所表示的量。按比例绘制时使用数值或整单位计数，按原文显示时使用文本。 |
| `viewportHeight` | integer | 页面首屏可见区域的初始高度，单位为像素。 |
| `valueLabel` | string | 各数值上方的标题，例如说明气泡大小表示什么，或标明预测图中实际数据覆盖的时段。 |
| `values` | array | 每列、每个选项、每个类别或每个带索引的样本各对应一个值。 |
| `variables` | array | 按给定顺序排列的布尔输入定义。 |
| `verdict` | string | 判断得出的结论。 |
| `vertices` | array | 按顺序给出的平面多边形顶点，使用指定的坐标系。 |
| `via` | string | 请求从上一站到达当前站所用的协议或时间，显示在相应连线上。 |
| `vitalStatus` | string | 明确给出的某人健在或已故的状态，与相关日期是否已知无关。 |
| `wait` | integer or number | 从上一项活动结束到本项活动开始之间的等待时间，单位与各项活动的持续时间相同。 |
| `wholeLabel` | string | 表示用于和较小数量对照的给定总量的标题，例如“全部数据源”。 |
| `weakPeriod` | string | 在累积图中标出的某一时期的确切名称，该期新增的那一层较为脆弱。 |
| `weaknesses` | object | 劣势象限。 |
| `weight` | integer | 某项标准在加权总分中所占的权重，以整数百分比表示。 |
| `weights` | array | 放置在二维平面上指定位置的各个具名权重。每项对计算所得加权中心的牵引作用与其数值成正比。 |
| `weekdays` | array | 按星期一到星期日的顺序给出的七个星期名称，用于显示。 |
| `weekdayIndex` | integer | 按星期一到星期日的指定顺序排列的索引，取值为 0 至 6。 |
| `words` | array | 按原文顺序给出的每一次词语出现记录，保留原词。只有模型使用语法角色和依附关系引用时，才提供相应信息。 |
| `winner` | string | 给定比赛结果中对获胜选手的精确引用。 |
| `winnerScore` | string | 一场比赛中获胜方的成绩，按原文显示。 |
| `workingDaysDue` | integer | 收件后需要累计的符合条件的天数。 |
| `workingWeekdays` | array | 日历通常计为工作日的各个星期序号。 |
| `workstreamId` | string | 对给定工作流的精确引用。 |
| `x` | integer or number or string | 水平轴上的位置或位移分量，可以是具名等级，按比例绘制时使用数值。 |
| `voltage` | integer or number | 电势差，按指定单位伏特（V）计。 |
| `width` | integer or number | 空间图形或渲染后的行框的水平跨度，以指定的坐标单位计。 |
| `workstreams` | array | 带标识的各项并行工作，以及在按顺序排列的各地点推进的给定日程。 |
| `xLower` | integer | 二维规则区域在水平方向上的下界。 |
| `xUpper` | integer | 二维规则区域在水平方向上的上界。 |
| `yearIndex` | integer | 从投资日起算的年份序号，从 1 开始。 |
| `yLower` | integer | 二维规则区域在竖直方向上的下界。 |
| `yUpper` | integer | 二维规则区域在竖直方向上的上界。 |
| `zIndex` | integer | 定位框在其父级层叠上下文中的 CSS 层叠级别，必须为整数，不能为 `auto`。 |
| `treadDepth` | integer or number | 指定梯段中每级踏步的水平进深。 |
| `top` | integer or number | 从原图上边界向内缩进的距离，以指定的坐标单位计。 |
| `waypoints` | array | 带标识的空间坐标，或按照指定路线约定，依次给出的对这些坐标的精确引用。 |
| `xAxis` | object | 水平坐标轴。 |
| `xReversed` | boolean | 水平轴的数值是否向左递增，如经典的增长率与市场份额矩阵。数据和含义保持不变。 |
| `xSplit` | number | 分界线与水平轴交点的位置，用该轴自身的数值表示。 |
| `y` | integer or number or string | 竖直轴上的位置或位移分量，可以是具名等级，按比例绘制时使用数值。 |
| `yAxis` | object | 竖直坐标轴。 |
| `zones` | array | 数值刻度上用底色标出的各个具名区间。 |
| `zone` | object | 数值刻度上唯一的适宜区间，既不偏低也不偏高。给出区间标签以及 `start` 和 `end` 两个边界。 |
| `ySplit` | number | 分界线与竖直轴交点的位置，用该轴自身的数值表示。 |
| `lowerQuartile` | number | 给定分布的第 25 百分位数。 |
| `median` | number | 给定分布的中位数。 |
| `upperQuartile` | number | 给定分布的第 75 百分位数。 |
| `upperMultiple` | number | 某个里程碑处估计区间的最高值，以最终值或参考值的倍数表示。 |
| `lowerMultiple` | number | 某个里程碑处估计区间的最低值，以最终值或参考值的倍数表示。 |
| `estimateMultiple` | number | 在某个里程碑处作出的估计，以最终值或参考值的倍数表示。 |
| `conditions` | array | 按顺序排列的各个布尔条件的名称。 |
| `rules` | array | 互不重叠的各个决策情形，每个情形给出判断条件和相应操作。 |
| `tests` | array | 为按顺序排列的每个布尔条件分别指定一项要求，即是、否或不限（`yes`、`no`、`any`）。 |
| `sources` | array | 按顺序排列的各个实测流量来源的名称。 |
| `destinations` | array | 按顺序排列的各个实测流量去向的名称。 |
| `year` | string | 条目对应的年份。 |
| `roles` | array | RACI 矩阵中各个具名的职责角色。 |
| `assignments` | array | 按指定角色顺序给出的职责字母，或为确切的输入比特组合分别指定的布尔输出。 |
| `operator` | string | 指定的一项运算，可以是布尔逻辑门，也可以是驱动因素树中某个节点组合下级因素的方式，即乘（`times`）、加（`plus`）、减（`minus`）或除（`divide`）。叶节点须填 `none`。 |
| `outputLabel` | string | 布尔逻辑门计算所得输出的名称。 |
| `axes` | array | 按顺序排列的各个数值维度及其给定的刻度范围。 |
| `driving` | array | 支持指定变更的各项推动力。 |
| `restraining` | array | 反对指定变更的各项阻力。 |
| `drivingLabel` | string | 支持指定变更的推动力一侧的标题。 |
| `restrainingLabel` | string | 反对指定变更的阻力一侧的标题。 |
| `strength` | integer | 某种力量或关系在指定有序量表上的强度，取整数。 |
| `strengthLevels` | array | 各个强度等级的名称，从最弱一级开始排列。 |
| `placed` | boolean | 整体中的某一部分是否已就位。未就位即表示缺失。 |
| `placedLabel` | string | 图例中表示各部分已就位的状态名称。 |
| `missingLabel` | string | 图例中表示各部分缺失的状态名称。 |
| `placedCount` | integer | 某组内已就位的条目数，取整数。 |
| `missingCount` | integer | 某组内仍然缺失的条目数，取整数。 |
| `missed` | integer | 截止时某组内仍未纳入的条目数，取整数。 |
| `missedLabel` | string | 截止时仍未纳入的条目所处状态的名称，例如“没赶上这班船”。 |
| `shipped` | integer | 某组内按时纳入的条目数，取整数。 |
| `shippedLabel` | string | 按时纳入的条目所处状态的名称，例如“已纳入本次发布”。 |
| `doneLabel` | string | 图例中表示步骤已完成的状态名称。 |
| `pendingLabel` | string | 图例中表示步骤尚未完成的状态名称。 |
| `currentMember` | string | 给定轮换顺序中当前轮到的成员的确切姓名。 |
| `availableLabel` | string | 图例中表示成员可以参加轮值的状态名称。 |
| `awayLabel` | string | 图例中表示成员因缺席无法轮值的状态名称。 |
| `threat` | string | 将依次面对多道防线的给定危险因素。 |
| `loss` | string | 危险因素突破全部防线后造成的给定损害。 |
| `lostLabel` | string | 将漏斗各阶段之间流失的对象集中展示时所用的标题，例如“已筛除”或“未录用”。 |
| `lossAmount` | number | 与单次事件有关的货币损失或按可比口径计量的损失。 |
| `hazard` | object | 蝴蝶结分析中可能造成损害的给定危险源。 |
| `topEvent` | object | 对危险源失去控制的事件，须与该事件最终造成的后果区分。 |
| `consequences` | array | 失控事件可能引起的各项后果。 |
| `barriers` | array | 分配到明确指定的原因路径或后果路径上的预防措施或恢复措施。 |
| `path` | string | 某道屏障所属原因路径或后果路径的确切标识。 |
| `times` | array | 严格递增的一组时间边界，每两个相邻边界界定一个信号观测区间。 |
| `trajectories` | array | 同期群经过各个具名阶段的完整路径，准确保留整条路径所经过的节点和对应数量。 |
| `vectors` | array | 表示同一个量的各个具名向量，给出带正负号的笛卡尔坐标分量，按统一的欧氏尺度绘制。 |
| `flows` | array | 累积存量与明确指定的模型边界之间的物质转移，每股流都由其流量调节阀标识。 |
| `polarity` | string | 给定的正向（`positive`）或负向（`negative`）因果影响。在其他影响因素保持不变时，来源发生变化，目标随之同向或反向变化。 |
| `windowSize` | integer | 以当前观测值为终点向前回溯计算时，纳入的连续观测值个数。 |
| `window` | string | 对同级对象之间的交换量进行测量时，共用的观测范围或时间窗。 |
| `windowDays` | integer | 目标或额度所适用的时间窗的长度，按整天计。 |
| `terminals` | array | 电阻网络中给定的各个具名电气端点。 |
| `triangles` | array | 三角形网格中各个三角形的节点组成，每项包含三个精确的节点引用。 |
| `resistors` | array | 各个带标识且阻值为正的电阻元件，以及为其指定的、网络所支持的角色。 |
| `focalLength` | integer or number | 指定理想光学模型中的焦距或投影平面距离，以统一空间单位计。 |
| `objectDistance` | number | 从理想薄透镜的光学平面量起的物距。 |
| `objectHeight` | number | 物体在光轴上方的高度，使用透镜模型中统一的空间单位。 |
| `exons` | array | 给定的基因组外显子区间，或某一转录本按确切顺序对这些区间的引用。 |
| `transcripts` | array | 给定的全部转录本异构体，准确列出各自包含的外显子及其顺序。 |
| `strand` | string | 在明确指定的坐标约定下给出的基因组转录方向，即正向（`plus`）或负向（`minus`）。 |
| `pressure` | integer or number | 给定热力学状态下的压强。 |
| `pressureUnit` | string | 明确指定的状态压强单位。 |
| `volume` | integer or number | 给定的实际体积。 |
| `volumeUnit` | string | 明确指定的实际体积单位。 |
| `compressionRatio` | integer or number | 压缩过程中气体初始体积与最终体积之比。 |
| `heatPressureRatio` | integer or number | 指定定容加热过程中加热后的压强与加热前的压强之比。 |
| `policies` | array | 给定的各个备选流程策略片段。 |
| `activity` | object | 给定的单个进行中的任务。 |
| `completion` | object | 正常完成后接续执行的给定任务。 |
| `handler` | object | 满足指定条件时执行的事件处理任务。 |
| `cancelActivity` | boolean | 指定的附加事件是否会终止其所附着的活动。 |
| `pallet` | object | 给定的矩形可用支承区域。 |
| `cartons` | array | 在同一层内摆放的各个矩形包装件，每件给出标识、原始尺寸、平面位置和朝向。 |
| `parameter` | number | 指定曲线构造中给出的无量纲参数。 |
| `samplingRate` | integer or number | 均匀采样时每单位时间内的采样次数。 |
| `frequency` | integer or number | 每单位时间内的周期数。 |
| `signals` | array | 带标识的各个解析信号模型。 |
| `density` | integer or number | 指定均质材料单位体积内的质量。 |
| `densityUnit` | string | 明确指定的密度单位，以质量单位除以体积单位表示。 |
| `baseline` | integer or number | 指定双目立体模型中两个相机光心之间的距离。 |
| `backlog` | object | 瓶颈前的等候阶段。给出该阶段的标签和等候中的事项数，数量取整数。 |
| `constraint` | object | 队列需要通过的瓶颈，包括其标签以及每个指定时间单位内可处理的数量。 |
| `passed` | object | 通过瓶颈后到达的阶段。给出该阶段的标签和已经通过的事项数，数量取整数。 |
| `closed` | boolean | 指定通道当前是否已关闭，因而没有任何对象通过，也没有流率。 |
| `tubes` | array | 同一架子上的各个容器，每个按给定数值填充，并与各自的目标值对照。 |
| `concluded` | boolean | 给定试验或项目是否已经结束，还是仍在进行。 |
| `concludedLabel` | string | 采用请求中用语表示的已结束状态的名称。只要有任一项已经结束，就要提供该名称。 |
| `controls` | array | 共同支撑一个主体的各项具名防护措施，每项注明是否仍然完好或已被切断。 |

## 选项

| 名称 | 类型 | 含义 |
| --- | --- | --- |
| `accent` | color | 单一强调色，由主题填入。 |
| `accents` | colors | 每一侧或每个序列各用一种强调色，由主题填入。 |
| `alignment` | choice | 共享选项，控制文字对齐方式。 |
| `avatarShape` | choice | 共享选项，控制头像形状。 |
| `borderWeight` | choice | 共享选项，控制卡片边框的粗细。 |
| `cardFill` | choice | 共享选项，控制卡片的填充方式。 |
| `cardShape` | choice | 共享选项，控制卡片的圆角半径。 |
| `colors` | choice | 共享选项，控制所有条目共用一种强调色，还是每项各用一种颜色。 |
| `columns` | number | 共享选项，控制网格列数。 |
| `finish` | choice | 共享选项，控制材质。 |
| `iconPaint` | choice | 共享选项，控制图标的填充方式。 |
| `iconShape` | choice | 共享选项，控制图标徽章的形状。 |
| `iconShell` | boolean | 共享选项，控制图标徽章外围是否显示白色衬底。 |
| `iconSize` | choice | 共享选项，控制图标徽章的大小。 |
| `lineStyle` | choice | 共享选项，控制连接线的虚实样式。 |
| `lineWeight` | choice | 共享选项，控制线条粗细。 |
| `markerKind` | choice | 共享选项，控制里程碑标记的样式。 |
| `markerSize` | choice | 共享选项，控制里程碑标记的大小。 |
| `palette` | colors | 共享选项，控制样式所用的调色板。 |
| `shadow` | choice | 共享选项，控制卡片阴影。 |
| `spacing` | choice | 共享选项，控制间距。 |
| `totals` | boolean | 是否显示计算所得的合计值。 |
| `typography` | choice | 共享选项，控制各级字号的比例。 |
