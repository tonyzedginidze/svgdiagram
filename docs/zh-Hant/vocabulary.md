# 欄位與選項名稱

[主要指南](../zh-Hant.md) · [貢獻指南](./contributing.md) · [英文參考文件](../vocabulary.md)

本頁列出穩定版圖表範本的內容欄位與選項名稱。模型會在每個回應結構描述中讀取這些名稱。開發人員和程式碼審查人員也會在數百個範本中遇到相同的名稱。同一個概念請一律使用相同的名稱。

下表譯自 `designVocabularyIssues` 使用的[英文參考文件](../vocabulary.md)。執行 `npm run check -- <id>` 即可呼叫 `node bin/svgdiagram.js check`。若範本使用未列出的名稱、為既有名稱指定不支援的型別，或修改了共用選項的標籤和預設值以外的設定，檢查就會失敗。建立範本的方式請參閱[貢獻指南](./contributing.md)。

## 命名規則

- 每個名稱只能有一種含義。只有在同一個概念可用不同形式表達時，才可列出多種型別。例如，按比例繪製時，`value` 是數字。照原樣顯示時則是文字。
- 新增名稱前，請先確認是否已有名稱能表達這個概念。若需要新名稱，請在新增範本的同一次變更中，加入名稱、型別和含義。
- 請依標題或標籤的用途選擇欄位。
  - `title` 是卡片、區塊或整張圖表的標題。
  - `name` 是獨立實體的名稱，例如人名、方案名稱、選項名稱、集合名稱、泳道名稱或群組名稱。
  - `label` 是卡片以外的圖形元素上的簡短標籤，例如節點、邊、長條、扇形、事件、統計值或座標軸上的文字。
- 上述欄位下方的補充說明，無論長短都使用 `description`。文字長度由欄位限制和撰寫指引決定。若在項目下方以清單列出簡短的補充說明，請使用 `points`。
- 請依欄位在結構中的作用命名。例如，分支可以代表不同的受眾，標籤可以代表管道。這時請使用 `branches` 和 `tag`，避免使用 `audiences` 和 `channel`。只有主題固定的範本才適合使用特定主題的名稱，例如某個架構的組成區塊，或建議使用及應避免的措辭。
- 集合名稱使用所含元素的複數形式（`steps`、`nodes`、`stages`）。成對的角色各有自己的名稱（`pros` 和 `cons`、`dos` 和 `donts`）。角色或欄的標題使用 `<role>Label`，例如 `prosLabel` 或 `statusLabel`。
- 範圍的起點和終點使用 `start` 和 `end`。邊的兩端使用 `from` 和 `to`，分別指向對應節點的 `id`。
- 從固定選項中選擇的變體使用 `kind`。具有特定含義的顏色使用 `tone`。狀態文字使用 `status`，其顏色使用 `tone`。
- 請使用展開運算子，原樣展開 `DESIGN_STYLE_OPTIONS`、`LINE_STYLE_OPTIONS`、`TIMELINE_STYLE_OPTIONS`、`GRID_STYLE_OPTIONS` 和 `PERSON_STYLE_OPTIONS` 中的共用樣式選項。範本可修改標籤來說明選項控制的內容，例如 `Sub-item markers`。也可依版面需求調整預設值，例如在蜿蜒的路線圖中使用虛線。選項表也列出這些共用群組以外的選項。

## 內容欄位

| 名稱 | 型別 | 含義 |
| --- | --- | --- |
| `ab` | string | 第一個與第二個集合交集的標籤。 |
| `aboveLabel` | string | 圖例中用來說明高於所提供參考線的標記所代表的意義，例如「虧損」。 |
| `absoluteColumn` | boolean | 複製公式時保留所提供的欄座標。 |
| `absoluteRow` | boolean | 複製公式時保留所提供的列座標。 |
| `acceptanceNumber` | integer | 所提供的驗收抽樣規則允許的最大觀測缺陷數。 |
| `ac` | string | 第一個與第三個集合交集的標籤。 |
| `accessSide` | string | 所提供的占地範圍側面，以牆面為方位基準，服務區從此側面向外延伸。 |
| `accurateWithin` | number | 所提供的群組平均偏差距中心仍可視為準確的最大距離，以共用單位表示。 |
| `acquisitionCost` | number | 取得某一群體所需的支出，計算基準與後續貢獻相同。 |
| `active` | array | 所提供的群組內目前進行中各項目的規模，依開始順序排列，每個項目以一個標記表示。 |
| `activeCount` | integer | 所提供的群組內使用中單位數，須為整數且不得超過該群組的 `capacity`。 |
| `actualCost` | number | 截至報告日已發生的累計支出。 |
| `actualCount` | integer | 與計畫採用相同衡量基準的實際達成數量，須為整數。 |
| `added` | integer | 所提供的單一期間內工作範圍新增的工作量，須為整數，並與同期完成的工作量對照。 |
| `adoptionPercent` | number | 所提供的目標使用者或帳戶中使用某項功能的百分比，1 代表 1%，未提供表示尚無此資料。 |
| `actualMass` | number | 所提供的包裹或包裝件實測質量。 |
| `ad` | string | 第一個與第四個集合交集的標籤。 |
| `accounts` | array | 所提供的具識別碼總帳科目，供一組完整且有限的過帳分錄使用。 |
| `accountId` | string | 精確參照接受該筆過帳的所提供總帳科目。 |
| `action` | string | 當事人在旅程某一階段採取的行動。 |
| `actors` | array | 系統環境圖中使用系統的人員或用戶端。 |
| `adapterVersion` | string | 在同時相容的版本組合中，精確參照所提供的配接器版本。 |
| `adapterVersions` | array | 所提供的配接器版本軸完整標籤。 |
| `addressableCount` | integer | 所提供的記錄中，依指定分類列為可觸及的記錄筆數。 |
| `ageIndex` | integer | 起始群體內從 1 起算的發展期齡。 |
| `ageMonths` | integer | 所提供的項目已存在或尚未結清的完整月數。 |
| `ages` | array | 所提供的各個進行中項目已進行的完整天數，依請求中的順序排列，每個項目以一個標記表示。 |
| `agents` | array | 所提供的具識別碼參與方，各自都有已宣告的資源偏好模型。 |
| `ageRange` | object | 所提供的確切年齡區間，選自已宣告的共用年齡軸。 |
| `after` | object or string or number | 比較中的變更後一側，或某一列的變更後數值，按比例繪製時須為數字。 |
| `afterLabel` | string | 前後比較圖中變更後一側的名稱，顯示於圖例中。 |
| `aisle` | integer | 從 1 起編號的倉儲走道。 |
| `aisleClearance` | integer | 所提供的抽屜關閉時，從抽屜前板沿移動方向至淨空平面的距離。 |
| `aisles` | integer | 平行倉儲走道的數量。 |
| `aisleSpacing` | number | 相鄰走道中心線之間的距離，以公尺為單位。 |
| `alignedLabel` | string | 圖例中用來說明對齊標記所代表的意義，例如以請求所用語言表示的「已對齊」。 |
| `aliveThrough` | integer | 未提供死亡年份時，所提供的最後已知在世年份。 |
| `allocations` | array | 所提供的完整資源組合中具識別碼的各份額，分配給參與方或已分組的計畫。 |
| `alternatePath` | array | 替代路線上位於共用起點與終點之間、依序排列的確切途經點。 |
| `alternatives` | array | 所提供的文法子句中互斥的有序序列，各序列由精確的符號參照組成。 |
| `angleUnit` | string | 所提供的角度量單位。 |
| `annualDemand` | number | 預計一年內消耗的庫存單位數。 |
| `answer` | string | 決策樹中指向某節點的邊上所標示的答案。 |
| `answerSeconds` | number | 聯絡請求獲得接聽前的最長目標等候時間，以秒為單位。 |
| `appliedLoads` | array | 所提供的載重，在已宣告的靜力模型中具有確切的作用位置或作用範圍。 |
| `area` | number | 所提供的樓層或套間面積，以共用空間單位表示。 |
| `arrival` | integer or number | 所提供的記錄到達時刻，以共用時間座標表示。 |
| `arrivalRate` | integer or number | 所提供的佇列模型中，每個已宣告時間單位內的工作到達率。 |
| `arrivals` | array | 所提供的單一通道內各筆記錄的到達時間，均採用同一天的共用時鐘。 |
| `aspect` | string | 前後比較圖中某一列所比較的面向。 |
| `artboard` | object | 所提供的已宣告平面圖稿區域邊界。 |
| `assemblies` | array | 所提供的單一成品組件所需的具識別碼子組件及其各自所需的份數。 |
| `assemblyId` | string | 精確參照所提供的組件或子組件。 |
| `assessments` | array | 各角色與候選人組合的資格或就緒程度評估，每個組合僅有一筆。 |
| `asset` | object | 所提供的具識別碼來源圖形及其幾何尺寸。 |
| `assets` | array | 投資組合在同一投資期間內可選用的金融資產。 |
| `assignedSeats` | integer | 同一組辦公桌中分配給某團隊的工作座位數。 |
| `asOf` | string | 所提供的狀態快照擷取時間，採用 24 小時制，格式為 HH:MM。 |
| `attributes` | array | 用於比較各選項的屬性。 |
| `atoms` | array | 所提供的已宣告有限路易斯模型中具識別碼的原子。 |
| `atRiskLabel` | string | 圖例中用來標示因由脆弱零件支撐而判定有風險的零件的說明文字，例如「隨之掉落」。 |
| `atRiskTimes` | array | 所提供的時間點，從 0 開始嚴格遞增，存活圖會在這些時間點標示時間軸刻度，並以表格列出推算的風險集人數。 |
| `audience` | string | 計畫或圖中所呈現服務的服務對象。 |
| `averageAssets` | number | 報告期間的平均資產總額。 |
| `averageEquity` | number | 報告期間的平均權益，採用與淨利相同的權益歸屬基準。 |
| `axis` | object | 光譜中唯一具名的軸，包含軸標籤及低端與高端。 |
| `averageLabel` | string | 計算所得平均值所在列或標記的標題。 |
| `backLabel` | string | 雙列版面中後列的名稱，該列放置刻意延後處理的項目，例如「暫緩處理」。 |
| `backstage` | string | 旅程某一階段中顧客看不到的服務活動。 |
| `ballots` | array | 互不重複的排序選票記錄及所提供的各自票數。 |
| `bands` | array | 按用量計價的數量區間。 |
| `bandwidth` | number or integer | 所提供的已宣告密度模型中平滑支撐區間的半寬，以觀測軸的單位表示。 |
| `bankTransactions` | array | 所提供的銀行對帳單明細，如有明確已知的對帳群組，則一併列出。 |
| `bars` | array | 橫條圖或直條圖中的長條。 |
| `base` | number | 所提供的基準情境結果，用作衡量敏感度變動幅度的基準。 |
| `baseCharge` | integer | 套用任何累進用量級距前應付的固定金額。 |
| `baseLabel` | string | 敏感度分析中用來標明基準情境的標題，例如「基準情境」。 |
| `baselineCount` | integer | 用於估計製程參考界限的初始量測次數。 |
| `basket` | string | 某筆購買記錄所屬購物籃的確切識別碼。 |
| `baskets` | array | 記載一併購買商品的具名購物籃或收據。 |
| `bay` | integer | 從前方橫向走道起算、自 1 開始編號的揀貨位置。 |
| `bays` | integer | 沿著一排設施或一條走道重複配置的工作或儲位數量。 |
| `baySpacing` | number | 相鄰揀貨位置之間的距離，以公尺為單位。 |
| `benefit` | integer | 可歸因於所選專案且可加總的效益，以整數單位表示。 |
| `benefitUnit` | string | 可加總的專案效益所採用的共用單位。 |
| `better` | string | 所提供的指標有利方向，即越高越好或越低越好。 |
| `ball` | object | 所提供的朝向球門的球體位置參照，位於已宣告的球場位置快照中。 |
| `basis` | string | 圖表數值是表示數量，還是占同一整體的百分比。 |
| `bearing` | integer | 所提供的風向來向角，在已宣告的北向與東向平面上沿順時針方向量測，以度為單位，無風時須明確提供 null。 |
| `bids` | array | 分配委託簿中具識別碼且載明價格與數量的委託單。 |
| `billedQuantity` | integer | 所提供的已配對發票明細中計費的整數單位數。 |
| `billedUnitPrice` | number | 所提供的已配對發票明細中每單位收取的價格。 |
| `bleed` | number | 所提供的圖稿在最終裁切線外各側的延伸量。 |
| `bonds` | array | 所提供的已宣告有限模型中，連接指定原子且具識別碼的化學鍵。 |
| `boats` | array | 以繫泊船隻呈現的項目，船隻漂浮在所提供的基準水位上，各自依所提供的數值與該水位對照。 |
| `both` | integer | 雙集合快照中恰好同時屬於兩個已宣告集合的人數。 |
| `backgroundTint` | integer or number | 所提供的某一已宣告印刷色料的背景色調值。 |
| `bc` | string | 第二個與第三個集合交集的標籤。 |
| `before` | object or string or number | 比較中的變更前一側，或某一列的變更前數值，按比例繪製時須為數字。 |
| `beforeLabel` | string | 前後比較圖中變更前一側的名稱，顯示於圖例中。 |
| `belowLabel` | string | 圖例中用來說明位於所提供參考線上或下方的標記所代表的意義，例如「以此價格可獲利」。 |
| `bestFor` | string | 適合選用此選項的情況。 |
| `billingMode` | string | 各用量級距的計費方式。 |
| `birthAssignment` | string | 所提供的出生時性別指定資訊，須明確載明指定的性別或未指定性別。 |
| `birthYear` | integer | 所提供的個人出生西元年份。 |
| `bins` | array | 所提供的數值區間及各區間的觀測次數。 |
| `binWidth` | integer | 等寬分組分布中每個區間的寬度。 |
| `booked` | number | 依報告所用幣別與期間計算的已成交訂單金額。 |
| `bottomHeight` | integer | 所提供的垂直展示裝置底部高度。 |
| `breakdown` | array | 所提供的整體中某一部分拆分出的各子部分，其總和須恰好等於該部分。 |
| `breakdownOf` | string | 整體中被拆分為各子部分的那一部分的確切標籤。 |
| `breakers` | array | 斷路器配電盤中依編號順序排列的電路，各電路均列出所提供的負載與自身容量的對照，以及是否跳脫。 |
| `bits` | string | 依已宣告的布林變數順序排列的確切輸入位元組合。 |
| `block` | string | 項目所填入的畫布固定區塊。 |
| `blockers` | array | 共同構成一道屏障的各項阻礙，由牆基向上依序繪製，每項阻礙各占一層磚。 |
| `blockersLabel` | string | 各項阻礙共同構成的屏障名稱，顯示為這些阻礙上方的標題。 |
| `blocks` | array | 畫布上各自包含要點的具標籤區塊，或具名架構的固定元素。 |
| `boardSize` | integer | 所提供的完整有限棋盤上每個軸向的交叉點數量。 |
| `borderWidth` | integer or number | 所提供的來源圖形邊框厚度，以該圖形已宣告的座標單位表示。 |
| `bottomLeft` | string | 左下象限的標籤。 |
| `bottomRight` | string | 右下象限的標籤。 |
| `bottom` | integer or number | 所提供的來源下邊界向內縮排的距離，以已宣告的座標單位表示。 |
| `boundary` | object | 包含所有其他群組的最外層群組。 |
| `boxes` | array | 所提供的已定位不透明方框占用範圍，包含確切的上下文祖先層級關係與來源堆疊層級。 |
| `branches` | array | 從中心主題延伸出的分支。 |
| `branchLabel` | string | 分支名稱上方的標題。 |
| `budget` | integer or number | 所提供的組合、符合資格的優惠方案或承諾支出分類帳的支出上限，以已宣告的金額單位表示。 |
| `buffers` | array | 提供的安全緩衝項目，每項均以同一單位表示可用餘裕及對其造成壓力的曝險量。 |
| `buffer` | integer | 為計畫或分階段推行作業指定的應變準備金總額，以整數表示。 |
| `bufferUsed` | integer | 截至檢查點已動用的應變準備量，以整數單位表示。 |
| `buckets` | array | 有容量上限的各層級，嚴格依優先順序分配同一筆提供的數量，各層級最多分配至其容量上限，超出部分再轉入下一層級。 |
| `cabinetDepth` | integer | 提供的櫃體長度，沿抽屜移動軸線從櫃體背面量至抽屜關閉時的正面。 |
| `calendars` | array | 具有識別碼的行事曆，明確列出每週通常計入的日子。 |
| `callouts` | array | 指向主體各部位的標籤。 |
| `candidateLabel` | string | 候選項目欄上方的標題。 |
| `candidates` | array | 採用評分或排名方式進行決策時的選項。 |
| `candidateStarts` | array | 比較時為可移動工作提供的兩個起始位置，各附有標籤。 |
| `capitalCall` | number | 投資人在指定期間內實際繳入基金的資本額。 |
| `cards` | array | 卡片版面配置中的各張卡片。 |
| `capacity` | integer or number | 明確提供的資源可用量，與各項資源承諾採用相同的計量基準。 |
| `capacityLabel` | string | 說明明確指定的資源可用量的標題。 |
| `cars` | array | 提供的具名電梯車廂或電梯群組，以及各自確切停靠的樓層。 |
| `cartonLength` | number | 提供的紙箱底面長度，沿棧板長度方向量測。 |
| `cartonWidth` | number | 提供的紙箱底面寬度，沿棧板寬度方向量測。 |
| `cashFlows` | array | 歸屬於資本投資專案且註明日期的收付款項。 |
| `cashReceived` | number | 指定合約或完整結算明細帳在該期間內實際收到的現金。 |
| `caught` | integer | 提供的安全網、管控措施或政策成功攔截的單位數，以整數表示，與從缺口漏過的單位數並列。 |
| `ceiling` | number | 通路達飽和時，模型所估計的反應極限值。 |
| `censored` | integer | 在指定年齡結束觀察時仍未觀察到事件發生的受試者人數。 |
| `centerSeats` | integer | 一排座位中間區塊的座位數。 |
| `challenges` | array | 提供的反對意見，各自對應至確切的支持理由，並附有回應。 |
| `changeLabel` | string | 相較於前一期所算出的變化量上方的標題，例如「與七月相比」。 |
| `channels` | array | 具名的媒體通路，以及各通路的支出與反應模型參數。 |
| `cheap` | number | 認為指定價格便宜的受訪者比例，包含認為價格過低者。 |
| `checkpoints` | array | 已記錄的檢查點，例如復原用副本、註明日期的狀態觀察紀錄或註明日期的預測區間。 |
| `choice` | string | 某項結果所屬的決策方案。 |
| `choices` | array | 提供的類別選項，各自歸屬於確切指定的具名維度。 |
| `claim` | string | 提供給論證圖檢視的核心命題。 |
| `claims` | array | 提供的獨立損失案件，均依相同的單次事件規則評估。 |
| `classes` | array | 具名的票種及其票面金額。 |
| `clientVersion` | string | 在須同時相容的版本組合中，對所提供用戶端版本的確切參照。 |
| `clientVersions` | array | 提供的用戶端版本軸完整標籤。 |
| `cliffMonths` | integer | 首次取得既得權益前所需的服務月數。 |
| `closePrice` | number | 提供的單一觀察交易時段收盤價。 |
| `closures` | array | 提供的例外日期，這些日期暫停原定工作。 |
| `cohort` | string | 某筆觀察資料所屬的確切同期群組。 |
| `color` | string | 剖視圖中呈現的實體材料或成分顏色，以六位數的十六進位常值表示。 |
| `combinations` | array | 具名的選項組合，每個類別維度恰好選取一個提供的選項。 |
| `completed` | integer | 提供的單一期間內已完成工作量，以整數表示，並從未完成工作量中扣除。 |
| `commissionPercent` | number | 邊際銷售佣金，以該級距內計入業績的訂單金額百分比表示。 |
| `commitments` | array | 提供的預計資源需求，可能使部分容量閒置，也可能超出容量。 |
| `compartments` | array | 同一容器內大小相等且固定的各隔間，依提供的順序排列，每個隔間均以可逐一計數的單位繪出所提供的存放量。 |
| `capInsets` | object | 提供的來源座標內縮量，用於界定固定的角落區域及各軸上的單一中央伸縮帶。 |
| `categories` | array | 依序排列的圖表類別軸標籤或分組原因分支標籤。 |
| `category` | string | 卡片上方的類別眉題，或已計數原因所屬類別的確切參照。 |
| `cells` | array | 格線中的各儲存格，分別以 `row` 和 `column` 定位。 |
| `children` | array | 提供的子項目隸屬關係，保留原始順序。 |
| `chromosomes` | array | 提供的完整示意染色體組中，各條具有著絲點的同源染色體紀錄，每筆均附有識別碼。 |
| `clauses` | array | 依序提供的詞元文法子句，每個子句均保留其可選序列及出現次數上下限。 |
| `classLabels` | object | 分類圖表中所有固定類別的完整譯文，可省略。 |
| `cliffLabel` | string | 標示有序狀態可能突然崩解為無序狀態之臨界點的標題，例如「自滿懸崖」。 |
| `causes` | array | 因果分析中的各項原因，依類別分組，或明確指出導致失控事件的確切路徑。 |
| `center` | string | 繪製在圓環、重疊區域或變更提案面板中央的標籤。 |
| `cd` | string | 第三個與第四個集合重疊區域的標籤。 |
| `centerLabel` | string | 說明 `center` 代表什麼的標題，例如「共同目標」。 |
| `championLabel` | string | 標示淘汰賽對戰表中最終勝者頭銜的標題，例如「冠軍」。 |
| `change` | string | 提供的指標變化，按原文顯示。 |
| `changeovers` | array | 提供的特定運作狀態之間依切換方向區分的整備時間。 |
| `changes` | array | 變更前後的對照列。 |
| `attacks` | array | 依序提供的音樂起音事件，各附有以指定拍節單位表示的持續時間。 |
| `barres` | array | 提供的單指橫按範圍，指出在同一琴格上橫跨的確切琴弦。 |
| `baseId` | string | 作為指定多面體摺疊方向基準的確切來源面。 |
| `characteristics` | array | 提供的技術特性，圖中顯示其關係及兩兩之間的相關性。 |
| `characteristicId` | string | 對所提供技術特性的確切參照。 |
| `characteristicIds` | array | 對無序相關配對中兩項所提供技術特性的確切參照。 |
| `check` | object | 重試流程反覆執行的判斷。 |
| `checked` | boolean | 工作是否已完成。 |
| `chasm` | string | 說明採用曲線上早期採用者與早期大眾之間落差的註記。 |
| `chip` | string | 步驟上標籤元件的簡短文字。 |
| `chipKind` | string | 步驟上的標籤元件所含的內容類型。 |
| `code` | string | 標記的簡碼，由一個字母或數字組成，用於指明 `codes` 中的一個項目。 |
| `codes` | array | 代碼格線的圖例，列出各代碼及其含義。 |
| `cohorts` | array | 同一時間開始的各群組，分別列出初始人數及後續各期留存的成員。 |
| `colorants` | array | 依指定分色模型提供的全套印刷油墨成分，各附有識別碼。 |
| `column` | integer or string | 儲存格所在的欄，依契約規定使用從零起算的索引或所提供的確切欄識別碼。 |
| `committed` | number | 已承諾的新增潛在交易金額，不含已入帳的訂單金額。 |
| `comparisonLabel` | string | 所提供比較群組或資料數列的確切顯示名稱。 |
| `comparisonValue` | number | 提供的比較對象同期數值，採用相同的觀察基準。 |
| `componentUses` | array | 提供的各個具識別碼的子組件每件所需的零件數量。 |
| `containers` | array | 具有識別碼的貨櫃，附有層位、堆位及卸貨目的地。 |
| `contracts` | array | 具名的商業協議，附有通知日期及續約日期。 |
| `contribution` | number | 提供的產品邊際貢獻，已扣除變動成本，與營收使用相同的貨幣單位。 |
| `controlCount` | integer | 實驗中觀察到的對照組受試者總人數。 |
| `controlSuccesses` | integer | 對照組中觀察到的轉換次數。 |
| `coreRadius` | number | 提供的捲芯外表面半徑，量至所有捲繞材料下方的捲芯表面。 |
| `correlation` | number | 指定兩項資產的報酬率相關係數。 |
| `cost` | integer or number | 不可分割專案所需的投資額，或所提供報價中可供比較的總金額。 |
| `costCells` | array | 提供的完整成本觀察資料，涵蓋所有明確識別的情境與選項配對。 |
| `courses` | array | 提供的裁切範圍內各次出現的紗線橫列，均附有識別碼，並依指定順序排列。 |
| `columnAxis` | string | 欄軸的標籤。 |
| `columns` | array | 表格或格線中的各欄。 |
| `components` | array | 同一組裝件的各個零件，或某一層內列出的各個部分。 |
| `coefficients` | array | 依序提供的線性係數，與具名的 X 和 Y 變數一一對應。 |
| `conclusion` | object | 從所提供的部分節點推導出的結論，包含結論標籤及依迴圈順序排列的成員節點。 |
| `constraints` | array | 提供的具名線性不等式，用於界定連續可行域。 |
| `contours` | array | 依明確指定的空間模型提供的封閉目標邊界，各附有識別碼。 |
| `cons` | array | 反對理由。 |
| `consLabel` | string | 反對理由上方的標題。 |
| `consumers` | array | 從中樞讀取資料的節點。 |
| `contenderLabel` | string | 標示哪些對象競爭固定名額的標題，例如「候選人」或「庫存單位（SKU）」。 |
| `contenders` | array | 競爭 `capacity` 個固定名額的對象所使用的確切名稱，依提供的名稱列出，請求中已分配名額的對象排在最前面。 |
| `continuation` | array | 通過重試檢查後的步驟。 |
| `condition` | string | 提供的表現型，按個人識別碼記錄各人的觀察狀態。 |
| `consultandId` | string | 對所提供諮詢求助者的確切參照。 |
| `count` | integer | 區間、同期群組、類別組合或完整軌跡中所提供的觀察值或成員數量、總計一百個單位的完整組成中的單位數、明確提供的 Petri 網位置中的權杖數、指定 Lewis 鍵中的共用電子對數，或指定操作所消耗或輸出的連續符號數。 |
| `countLabel` | string | 所提供計數值上方的標題，例如同期群組各列旁的「初始成員數」。 |
| `counts` | array | 提供的連續等寬分布區間內各自的觀察值個數。 |
| `cutoff` | integer | 指定發運班次所納入的最晚經過時間，含該時間點。 |
| `days` | number | 處於目前狀態已經過的天數。 |
| `deadline` | integer | 提供的指定模型下完成所有必要工作所允許的最長經過時間。 |
| `deals` | array | 計入同一佣金計算期間的已成交銷售案件，依時間先後排列。 |
| `defectPercentages` | array | 針對固定抽樣規則提供的母體不良率，以 0–100 的百分比刻度表示。 |
| `deliverySite` | object | 提供的最終送貨目的地座標及標籤。 |
| `demand` | integer | 一個容量規劃期間內預測的臨時需求單位數。 |
| `peakDemand` | number | 提供的資源須承受的預測尖峰需求量，與其 `capacity` 使用相同單位。 |
| `demandLabel` | string | 說明所提供尖峰需求量衡量何種項目的標題，例如「預測尖峰需求量」。 |
| `devices` | array | 已安裝的設備，附有機架位置及用電負載。 |
| `dimensionUnit` | string | 提供的包裹外部尺寸通用長度單位。 |
| `directDistance` | number | 提供的單一起點沿直達路線至收貨地點的距離。 |
| `dispatches` | array | 提供的具名發運班次，各班次的截止時間均採用相同的計時基準。 |
| `displayDistance` | integer | 提供的顯示器在共用剖面座標軸上的水平位置。 |
| `displayPlane` | object | 提供的顯示器在視線剖面中的位置及垂直上下限。 |
| `distance` | integer | 在宣告的常值／複製解碼模型中，提供的相對於目前輸出位置向後推算的位元組偏移量。 |
| `densityModel` | string | 明確提供的數學平滑模型，有別於觀測值及推論出的母體分布。 |
| `correlations` | array | 提供的各組指定技術特性配對之間的定性相關性。 |
| `coverage` | string | 明確說明所提供觀測資料的完整性，並在適用時說明初始條件。 |
| `crossings` | array | 依來源順序提供的線股局部交叉操作，指定哪一股在上方、哪一股在下方。 |
| `crossoverLabel` | string | 推算出的增值額首次達到累計存入金額的期別說明文字，例如「增值額超越投入本金」。 |
| `criteria` | array | 評定候選對象或選項所依據的準則。 |
| `critical` | number | 提供的累積儲量達到不穩定狀態時的臨界值，與儲存量採用相同的量尺。 |
| `currentLabel` | string | 所提供目前值或評估值的名稱，例如成熟度圖例中的目前等級標記名稱。 |
| `currentLevel` | string | 提供的項目目前獲評等級的確切名稱。 |
| `currentStage` | string | 提供的歷程目前所達階段的確切標題。 |
| `currentMarker` | object | 目前的確切等級及其標示文字。 |
| `cta` | string | 定價方案中的行動呼籲文字。 |
| `cycles` | array | 依時間順序排列的連續改善週期，每個週期均包含期間、達成的水準及維持該水準的標準。 |
| `customerNeeds` | array | 提供的客戶需求及其明確指定的相對重要性權重。 |
| `cut` | object | 提供的切穿所有紙層的多邊形，以紙張最終摺疊狀態的座標系表示。 |
| `dataType` | string | 資料欄位的類型，保留原寫法（uuid、text、timestamp）。 |
| `date` | string | 事件發生的時間，保留原寫法。 |
| `dateLabel` | string | 日期欄上方的標題。 |
| `delta` | number | 統計值的變動量。 |
| `deltaUnit` | string | 統計值變動量的單位。 |
| `department` | string | 成員所屬的部門。 |
| `deathYear` | integer | 提供的人物逝世西元年份。 |
| `delay` | string | 提供的項目延誤時間，保留原寫法，例如 2 週。 |
| `deceased` | boolean | 明確提供的是否已故狀態。 |
| `departure` | number | 提供的配對紀錄在共用時間座標上的離開時刻。 |
| `departments` | array | 主管所轄的部門。 |
| `denominators` | array | 提供的總數，與依索引排列的分子或類別一一對應。 |
| `denominator` | integer | 提供的單位總數，用於計算精確占比。明確指定 null 表示總數未知。 |
| `description` | string | 標題、名稱或標籤下方的輔助文字。 |
| `depth` | integer or number | 提供的房間或家具占地範圍沿第二座標軸的水平長度。 |
| `destination` | object | 提供的項目移動後的位置，以與目前位置相同座標軸上的 `x` 和 `y` 表示。 |
| `detailLabel` | string | 各分支針對共用主題調整的內容上方的標題。 |
| `detractorsLabel` | string | 淨推薦分數中貶損者的譯名，這類受訪者的評分為 0 至 6 分，含兩端。 |
| `dimensions` | array | 具名的類別因子及各因子所提供的備選項目。 |
| `direction` | string | 變動或流動方向，表示統計值上升、下降或持平，或支流從主流向上方或下方分出。 |
| `downLabel` | string | 提供的向下分出主流的支流類別名稱。 |
| `distanceFromStart` | number | 提供的沿路線從首站到該站的距離，以 `distanceUnit` 為單位。首站為 0。 |
| `distanceUnit` | string | 提供的各路線距離共用單位。 |
| `distribution` | number | 該期間以現金返還給基金投資人的金額。 |
| `doLabel` | string | 建議事項上方的標題。 |
| `dontLabel` | string | 應避免事項上方的標題。 |
| `dropLabel` | string | 標示各階段相較於前一階段流失比例的標題，該比例經推算並四捨五入，例如「相較於前一階段的流失比例（四捨五入）」。 |
| `donts` | array | 應避免的事項。 |
| `dos` | array | 應執行的事項。 |
| `doors` | array | 依序排列的倒數計時編號格，每格在對應工作完成後開啟。 |
| `dropped` | array | 提供的群組中各個遭捨棄或遺漏項目的大小，每個項目以一個標記表示。 |
| `drawerDepth` | integer | 提供的抽屜沿平移軸的長度。 |
| `drawerHeight` | integer | 提供的抽屜垂直高度。 |
| `drawers` | array | 由上而下排列的櫃子抽屜，每個類別對應一個抽屜，並為每個抽屜提供整數計數值。 |
| `drawerTravel` | integer | 要求的抽屜平移距離，從完全收回的位置起算。 |
| `drawerWidth` | integer | 提供的抽屜寬度，量測方向垂直於移動軸。 |
| `drivingForces` | array | 明確提供的支持擬議變革的定性因素。 |
| `drivers` | array | 帶動飛輪旋轉的力。 |
| `driverId` | string | 提供的已宣告機械傳動系統中主動元件的確切識別碼。 |
| `driverLength` | integer | 提供的上方驅動銷長度，以宣告的空間單位表示。 |
| `duration` | integer or number | 提供的活動經過時間，以共用單位表示。 |
| `durations` | array | 提供的各項活動經過時間，順序與對應的活動相同。 |
| `demandRate` | integer or number | 提供的模型中存量每一指定時間單位的消耗率。 |
| `deposit` | number | 提供的複利計息餘額每期期初存入的固定金額。 |
| `depositLabel` | string | 標示存入複利計息帳戶款項的標題，例如「您的投入本金」。 |
| `depletionLabel` | string | 標示按目前各項消耗速率推算的可用容量耗盡時刻的標題，例如「可用時數耗盡」。 |
| `durationLabel` | string | 標示圖中各段持續時間所代表內容的標題，例如「各階段平均停留天數」。 |
| `durationUnit` | string | 提供各段經過時間時採用的確切共用單位。 |
| `earliest` | integer | 提供的三點估計中從開始到最早完成所需的時間。 |
| `earliestDate` | string | 提供的明確記錄之預測期間內最早的交付日期。 |
| `elapsed` | integer | 提供的自連續各時段開始以來已經過的時間，以各時段的共用單位表示。 |
| `earnedValue` | number | 截至報告日已完成工作的累計預算價值。 |
| `edgeLabel` | string | 節點間連線所代表的意義，顯示於圖例中，例如「已整合」或「共用帳戶」。 |
| `edges` | array | 節點之間的連結。 |
| `effect` | object | 因果分析所要解釋的問題或結果。 |
| `effectiveDate` | string | 提供的已記錄事件或變更的生效日期。 |
| `effectLabel` | string | 標示次數的因果圖中，觀測結果的簡稱。 |
| `elements` | array | 集合或交集中的元素。 |
| `end` | integer or number or string | 範圍的終點，可為保留原寫法的日期、數值界限或整數格位索引。 |
| `exposure` | number | 提供的安全緩衝餘裕或風險限額所承受的壓力或需求量，與該餘裕或限額採用相同單位。 |
| `exposureLabel` | string | 標示曝險值衡量內容的標題，例如「下行情境下 EBITDA 的減少額」。 |
| `risks` | array | 提供的各項風險，每項均包含以同一衡量標準表示的風險胃納、容忍度及承受能力限額，以及目前曝險值。 |
| `appetite` | number | 提供的組織主動接受的風險上限，與曝險值採用相同的衡量標準。 |
| `tolerance` | number | 提供的超出風險胃納後仍可接受的變動上限，與曝險值採用相同的衡量標準。 |
| `endLabel` | string | 路線終點的名稱，與 `startLabel` 相對應。 |
| `endMinute` | integer | 週期性工作時段結束時，從當地午夜起算的分鐘數。 |
| `endPercent` | number | 所提供界線的終值，以百分點表示，1 代表 1%。 |
| `energyReference` | string | 提供的能量座標共用基準。 |
| `entries` | array | 清單、時間軸、排名或具名順序量尺中的紀錄。 |
| `entrances` | array | 提供的並列人員通行閘口，每個閘口均包含目前排隊等候的人數、計數時段內放行的人數，以及是否關閉。 |
| `entities` | array | 資料模型中的實體，每個實體以列出其欄位的方框表示。 |
| `endpoints` | array | 提供的連線或路線在空間中的起點與終點。 |
| `entity` | string | 欄位所屬實體的 `id`。 |
| `equipment` | array | 提供的指定樓層內各具識別碼設備的占地範圍及所需維修區域。 |
| `eventCount` | integer | 在指定追蹤年齡時，仍有事件發生風險的受試者中觀測到的事件數。 |
| `eventDate` | string | 提供的指定變更生效的確切日曆日期。 |
| `eventLabel` | string | 標示於所提供事件或變更邊界上的簡短標籤。 |
| `events` | array | 時間軸上的時間點或明確指定起訖界限的時段。 |
| `evidence` | string | 提供的支持論證的觀測結果或來源命題，包括以模型描述其條件概似比的觀測命題。 |
| `evidenceRecords` | array | 提供的紀錄，每筆紀錄均明確指出其唯一的上層證據來源。 |
| `excessLabel` | string | 標示推算出的計畫承諾量超出可用容量之數額的標題。 |
| `expectedReturn` | number | 資產在宣告期間內的預期報酬率，以百分比表示。 |
| `expensive` | number | 認為指定價格昂貴的受訪者占比，包括認為價格過高者。 |
| `experiments` | array | 提供的擬議測試，每項均對應至確切的擬議解決方案。 |
| `expiryYear` | integer | 租約到期的日曆年份。 |
| `externals` | array | 範圍內的系統所使用或呼叫該系統的外部系統。 |
| `entrants` | array | 提供的參賽者，各有識別碼，列於宣告為完整的錦標賽對戰表中。 |
| `electronPairs` | array | 提供的各對非鍵結電子，每對均有識別碼，並對應至確切的原子。 |
| `exclusion` | object | 提供的保留區域，在宣告的文字排版模型中不可放置行內文字。 |
| `eyeDistance` | integer | 提供的眼睛在共用剖面座標軸上的水平位置。 |
| `eyeHeight` | integer | 提供的視線剖面中的眼睛高度。 |
| `facings` | integer | 同一商品連續陳列時，並排可見的包裝數量。 |
| `factor` | number | 提供的量測值每經過一個完整區間的變化倍數。 |
| `factors` | array | 擬議策略所參照的內部與外部因素，各有識別碼。 |
| `faces` | array | 提供的多面體各面板，每片均有識別碼，並位於平面網格中的確切格位。 |
| `failedSupplierId` | string | 指向已從指派模型中移除之供應商的確切參照。 |
| `failure` | string | 流程中唯一標示為故障的階段所發生的問題。 |
| `firstAcceptedCount` | integer | 原始群組中首次審查即通過的成員人數。 |
| `firstCompletion` | integer | 提供的週期性動作首次完成時已經過的時間。 |
| `firstDue` | integer | 提供的首次到期時間，從週期性工作時段開始時起算。 |
| `firstOnly` | integer | 涵蓋範圍快照中僅屬於第一個集合的群體人數。 |
| `floats` | array | 提供的支撐主體履行其 `commitments` 的各筆金額，均採用相同的計算基準。 |
| `floor` | string | 宣告的租約所涵蓋的確切樓層。 |
| `floors` | array | 物業中由下而上排列的樓層及各樓層的可出租面積。 |
| `focusLabel` | string | 用來識別所提供觀測資料中唯一要強調之觀測值的確切標籤。 |
| `foreignAmount` | integer | 提供的在宣告的比較情境下須交割的外幣名目金額。 |
| `foreignUnit` | string | 指定交割模型中一個外幣單位的確切名稱。 |
| `forwardRate` | number | 提供的固定匯率結算匯率，以每單位外幣可兌換的本幣金額表示，適用於指定的結算。 |
| `fragments` | array | 提供的子股區間，各有識別碼，位置以指定的複製叉示意圖標示點為準。 |
| `fragile` | string | 所提供的唯一零件的確切名稱，圖表會追蹤該零件的故障情形。 |
| `fragileLabel` | string | 所提供的易失效零件的圖例說明，例如「單點故障」。 |
| `formalCharge` | integer | 提供的原子電荷，依指定的路易斯電子分配慣例計算。 |
| `frame` | string | 提供的觀測參考系慣例，用以指明在哪個事件發生時觀測位置。 |
| `frames` | array | 依請求中的順序從蜂箱提起的巢框，每個團隊或資源各有一框，並提供其負載占自身容量的百分比。 |
| `frictions` | array | 提供的旅程阻礙點，依旅程階段順序排列，每個階段最多一個，各自列出所屬階段、成因及抵達該階段後流失的比例，以百分比表示。 |
| `finger` | integer | 提供的演奏手指編號，對應樂器上的一個接觸點。 |
| `folds` | array | 提供的紙張摺疊步驟，依指定的摺疊慣例循序排列。 |
| `forecastDates` | array | 記錄的里程碑預期達成日期，順序與報告日期完全一一對應。 |
| `gates` | array | 相鄰階段之間的決策點，各自列出決策名稱及通過標準。 |
| `gears` | array | 提供的齒輪，各有識別碼及實際齒數。 |
| `grade` | string | 在職人員薪酬觀測值所屬的確切薪等。 |
| `grades` | array | 依序排列的薪等及其薪資範圍。 |
| `grants` | array | 股權獎酬，各有個別的股數及歸屬時程。 |
| `groupRate` | number | 分配給擬接待團體的每間客房所帶來的淨貢獻。 |
| `handleSeconds` | number | 每筆轉入的聯絡平均占用一名客服人員的時間，以秒為單位。 |
| `hedgedAmount` | integer | 提供的外幣名目本金中，由固定匯率合約避險的整數單位數。 |
| `highPrice` | number | 提供的交易時段最高價，以共用價格單位表示。 |
| `holders` | array | 提供的現有持有人，均持有同一權益類別的整數單位。 |
| `holdingPercent` | number | 年度持有成本，以占單位價值的百分比表示。 |
| `holes` | array | 提供的項目，每項繪製為一個高爾夫球洞，以標準桿數表示預計次數，實際桿數表示實際次數。 |
| `holeRadius` | number | 提供的安裝孔配置中各圓孔的半徑。 |
| `horizonLength` | integer | 提供的模型時間窗持續時間，從時間零點起算。 |
| `horizontalRun` | integer | 提供的單段坡道水平距離。 |
| `hubDistance` | number | 提供的貨物起運地至轉運中心的距離。 |
| `hypothesis` | string | 提供的命題，在二元機率模型中與其確切的互補命題對照。 |
| `hypotheses` | array | 提供的同層級待查證命題，並未斷定這些命題為已確認的原因。 |
| `fail` | string | 檢查未通過時所走路徑的標籤。 |
| `feature` | string | 表格中某一列所描述的功能。 |
| `features` | array | 產品、方案或卡片版面的特色。 |
| `feeling` | string | 當事人在旅程某一階段的感受。 |
| `feelingLabel` | string | 描述該感受的文字。 |
| `fields` | array | 資料模型中標明所屬實體的欄位，或依序排列且已提供長度的通訊協定訊框欄位。 |
| `flagged` | boolean | 項目是否帶有此設計所提供的旗標記號，其意義由 `flagLabel` 說明。 |
| `flagLabel` | string | 帶有旗標的項目上，旗標記號所代表的意義，顯示於圖例中。 |
| `footer` | array | 表格的最後一列，每欄提供一個值，例如合計值。 |
| `fixedCost` | integer | 為指定成本模型提供的非負固定成本，以貨幣次級單位的整數倍表示。 |
| `focus` | string | 圖表特別標示的唯一部分的確切標籤，例如各環圈圖中央顯示的占比，或關係矩陣中整列醒目顯示的項目。 |
| `footnote` | string | 項目下方的來源或備註。 |
| `foundCount` | integer | 提供的整數，表示搜尋範圍內找到的相關項目數量。 |
| `foundLabel` | string | 說明搜尋範圍內找到的相關項目為何，例如「由規則標記」。 |
| `foundation` | object | 支柱下方的基座。 |
| `from` | string | 關聯或指定操作所用來源記錄的確切識別碼。 |
| `fullSupportEnd` | string | 完整支援的結束日期，不含當日，自該日起進入維護支援期。 |
| `extendedSupportEnd` | string | 選購付費延長支援的結束日期，不含當日。延長支援接續在該版本的 `supportEnd` 之後。 |
| `fromCardinality` | string | 參與關係的 `from` 實體數量。 |
| `frontLabel` | string | 雙列版面中前排的名稱，該排放置目前正積極推動的項目，例如「優先處理」。 |
| `frontstage` | string | 旅程某一階段中顧客可見的服務活動。 |
| `growthLabel` | string | 說明餘額中除存入款項外，由複利累積所增加金額的標題，例如「投資增值」。 |
| `group` | string | 項目所屬的群組。 |
| `goods` | array | 提供的資源，各有識別碼、全部可用數量及單位。 |
| `goal` | string | 一組具體目標共同服務的總體目標。 |
| `goals` | array | 提供的預留款項用途目標，每個目標均以同一單位列出已累積金額及目標金額。 |
| `gender` | string | 明確提供的性別類別。 |
| `gapLabel` | string | 現況與目標狀態之間差距的名稱，顯示在橫跨該差距的括號旁。 |
| `gaps` | array | 提供的安全網涵蓋缺口，各自列出未能防範的風險及穿過該缺口的單位數。 |
| `groups` | array | 包含項目的群組。 |
| `handoffs` | array | 相鄰階段間依序排列的交接，交接次數比階段數少一次，每次均列出交接名稱及提供的流失數量。 |
| `headline` | object | 首要統計數據。 |
| `hardLabel` | string | 將要素分為硬性與軟性兩組的架構中，用來標示硬性要素的標題。 |
| `heat` | string | 網格中單一儲存格的強度。 |
| `height` | integer or number | 提供的空間形體垂直尺寸，以指定的座標單位表示。 |
| `heightLabel` | string | 標示各部分除 `value` 外，以立體高度呈現的第二個數量的標題，例如「成長幅度」或「風險分數」。 |
| `heightUnit` | string | 各 `heightValue` 的共用單位。 |
| `heightValue` | number | 某一部分的第二個數量，從零起按比例繪製為該立體的高度，與其角度或面積所表示的 `value` 並列呈現。 |
| `hydrogens` | integer | 明確指定的鍵結氫原子數，依指定的化學簡寫方式顯示。 |
| `forecastLabel` | string | 圖表中接續歷史實際資料的預測區段上方的標題。 |
| `forecast` | object | 成對指定的預測資訊，以 `start` 指定確切的第一個預測期間，並以 `label` 指定其顯示標籤。 |
| `foreground` | object | 提供的最上層圖稿覆蓋範圍，附有識別碼，依指定的繪製慣例界定。 |
| `foregroundTint` | integer or number | 提供的前景色分量，對應一種指定的印刷色料。 |
| `hero` | object | 特別強調的主卡片。 |
| `high` | string | 座標軸高值端的標籤。 |
| `highInput` | string | 提供的敏感度分析受測輸入高值設定，例如 +10%。 |
| `highValue` | number | 提供的輸入設為高值時的結果。 |
| `highlight` | object | 要特別強調的項目及其徽章。 |
| `hops` | array | 請求依序經過的節點。 |
| `horizon` | string | 項目所屬的路線圖時程區段。 |
| `horizons` | array | 成長時程模型中依序排列的固定時程區段。 |
| `hourglasses` | array | 並排繪製為沙漏的有限額度，各自列出總額及已用額度。 |
| `hub` | object | 其餘所有元素都連接到的中心。 |
| `hurdles` | array | 邁向目標途中依序遇到的障礙，每個障礙均繪製為一道跨欄，欄高等於其分數。 |
| `housings` | array | 追蹤中的項目，每項繪製為一個號誌燈箱，從底部向上亮燈至其分數所對應的位置。 |
| `icon` | string | 圖示識別碼。 |
| `id` | string | 連接邊及父節點所參照的識別碼。 |
| `importance` | integer | 提供的顧客需求相對重要性權重，無量綱。 |
| `inset` | number | 提供的統一內縮距離，從裁切邊界向內量至安全區域。 |
| `instrument` | string | 提供的具名無固定音高樂器。 |
| `inbound` | boolean | 情境節點的連結是否指向系統。 |
| `hiddenLabel` | string | 說明搜尋範圍內未找到的相關項目為何，例如「仍未偵測到」。 |
| `inCount` | integer | 提供的整數，表示單一期間內新加入某群體的數量，例如新進員工數或新取得的客戶數。 |
| `inLabel` | string | 每期新加入群體的對象名稱，例如「新進員工」，與 `outLabel` 相對應。 |
| `inService` | string | 提供的項目中，目前正由受限資源服務的項目標籤，不含排隊等候該資源的項目。 |
| `initiatives` | array | 放置在路線圖上的工作項目。 |
| `input` | object | 提供作為離散轉換來源的具名取樣序列。 |
| `inputs` | array | 轉換所耗用的資源、資料或請求，或邏輯閘依序排列的具名布林輸入。 |
| `intensity` | integer or number | 提供的入射物理強度，採用指定的單位及傳播模型。 |
| `intervalDays` | integer | 提供的整數天數，表示某保留層級所保留的相鄰兩份複本之間的間隔。 |
| `intervalLength` | integer | 各觀測運作區間共用的持續時間。 |
| `introduced` | array | 提供的工作項目，於修訂計畫或範圍時新增。 |
| `introducedLabel` | string | 標示修訂後的計畫或範圍中新增工作的標題。 |
| `inputsLabel` | string | 轉換輸入項目上方的標題。 |
| `inflows` | array | 提供的迴圈外部流入各狀態的數量，每筆均列出流入的狀態、來源及數量。 |
| `inflow` | number | 提供的單一期間流入量，與該期的 `capacity` 對照。 |
| `inflowLabel` | string | 標示每期流入並與容量對照之項目的標題。 |
| `inlet` | object | 提供的線性流程流入量及其標籤與說明，流入量以任何迴圈將其中一部分送回之前為準。 |
| `issuedCount` | integer | 依指定出庫順序從可用入庫批次中提取的單位總數。 |
| `issuedShares` | integer | 提供的整數權益單位數，表示指定發行作業新增的單位數。 |
| `issues` | array | 提供的隱藏問題，各自列出以同一單位表示的規模，以及問題已隱藏的完整月數。 |
| `jobs` | array | 依抵達順序排列、由單一處理器處理的作業及其服務時間。 |
| `inviteCount` | integer | 提供的整數，表示邀請或推薦迴圈中向某一代發出的邀請總數，其中有 `value` 筆獲接受。 |
| `inventoryDays` | number | 存貨平均在庫天數。 |
| `investment` | number | 正值的初始資本支出，於專案開始時扣除。 |
| `itemLabel` | string | 項目欄上方的標題。 |
| `items` | array | 放入路線圖各時程區段的記錄。 |
| `journalEntries` | array | 提供的日記帳分錄，各有識別碼，且在指定模型中，每筆分錄的全部借方與貸方過帳金額合計相等。 |
| `entryId` | string | 對所提供且包含該筆過帳記錄的日記帳分錄的確切參照。 |
| `itinerary` | array | 提供的行程路段，依序沿著名稱完全相符的路線往返於所參照的車站之間。 |
| `kernel` | object | 與提供的輸入序列進行摺積運算的具名取樣響應序列。 |
| `kerf` | number | 提供的材料移除總寬度，以切割路徑為中心，採用指定的空間單位。 |
| `kind` | string | 固定集合中的一種變體。 |
| `kindCounts` | array | 提供的各類別問卷回答數，均為整數，表示將同一項目歸入架構中各固定類別的回答數量，依類別順序排列。 |
| `kinks` | array | 提供的單一流路上的阻礙點，依流量遇到各點的順序排列，每個阻礙點都會攔截到達該點的流量中的一定百分比。 |
| `kinds` | array | 提供的架構固定類別名稱與說明譯文，依類別順序排列。 |
| `keys` | array | 提供的完整鑰匙支撐高度輪廓，依原始彈子室順序排列。 |
| `keyLifts` | array | 提供的各彈子室鑰匙支撐高度，依彈子室原始順序排列。 |
| `keyResults` | array | OKR 各目標的實測關鍵成果，每項均在 `group` 中指明所屬目標，並列出起始值、目前值與目標值。 |
| `label` | string | 非卡片標記上的簡短文字。 |
| `latestDate` | string | 提供的最晚交付日期，位於明確記錄的預測期間內。 |
| `ledgerEntries` | array | 提供的分類帳收款分錄，如有明確已知的對帳群組，則一併列出。 |
| `leftLabel` | string | 成對比較中第一方或左側的名稱。 |
| `leftSampleCount` | integer | 單一成對區段左側的實測樣本數。 |
| `leftSuccessCount` | integer | 單一成對區段左側的實測成功次數。 |
| `limit` | number | 提供的每一事故扣除自留額後的最高承保金額。 |
| `latest` | integer | 提供的三點估計中最晚完成時的累計耗時。 |
| `layout` | string | 擺放位置所屬的家具或庫存配置，須與提供的配置完全一致。 |
| `lane` | string | 項目所在的泳道。 |
| `laneLabel` | string | 泳道欄上方的標題。 |
| `lanes` | array | 泳道版面的各列。 |
| `landingDepth` | integer or number | 提供的樓梯上端平台沿梯段水平方向的深度。 |
| `later` | string | 較後期時程下方的附註。 |
| `layer` | string | 項目所在的層級。 |
| `layers` | array | 系統中逐層堆疊的層級。 |
| `leader` | object | 組織最高層的負責人。 |
| `leadTime` | integer or number | 提供的指定庫存模型中，從下單到收貨所經過的時間。 |
| `leanPercentage` | number | 提供的堆疊項目中心相對於下方項目中心的帶正負號水平偏移量，以占下方項目半寬的百分比表示，負值表示向左偏移。 |
| `leases` | array | 房地產租金明細表中所有已出租的單位。 |
| `left` | object or integer or number | 左側，或提供的左邊界內縮量，採用指定的座標單位。 |
| `leftSupport` | integer | 左支點相對於平台原點的水平位置。 |
| `legs` | array | 相鄰交接點之間連續銜接的運輸行程。 |
| `length` | integer or number | 提供的模擬跨段實際長度。 |
| `lift` | integer | 提供的模擬負載向上位移量，採用指定的長度單位。 |
| `level` | string | 網格儲存格所標示的序位評等名稱，須與提供的名稱完全一致。 |
| `levelLabel` | string | 顯示在圖例上方的標題，說明序位量尺各等級所評量的項目，例如成熟度。 |
| `levelNames` | array | 序位量尺各等級的名稱。 |
| `letters` | array | 組成首字母縮寫的各個詞，依縮寫的拼寫順序排列，每個詞均以首字母呈現。 |
| `levels` | array | 金字塔或成熟度量尺中依序排列的層級，或明確提供的純量等值線門檻值。 |
| `likelihoodRatio` | number | 提供的證據在某命題成立與其補命題成立兩種條件下的發生機率之比。 |
| `ligands` | array | 提供的單一指定四面體立體生成中心上彼此相異的取代基。 |
| `latitude` | number or integer | 提供的地理緯度，採用指定的角度單位與投影模型。 |
| `lineItems` | array | 各指定發票明細項目中，已配對的報價數量與單價及請款數量與單價。 |
| `loadAmount` | number | 提供的力或重量的大小，採用指定的負載單位。 |
| `loadPercent` | number | 提供的負載占項目本身容量的百分比，100 表示恰好滿載，超過 100 表示超載。 |
| `loadLabel` | string | 顯示在座標軸上的標題，說明提供的 `loadPercent` 值所衡量的項目，例如團隊使用率。 |
| `losses` | array | 提供的各筆具名損失量，每筆均會降低其指定階段的數值，依提供的順序繪製。 |
| `lossPercent` | integer | 提供的阻礙點攔截量占到達該點流量的整數百分比，20 表示 20%。 |
| `loadIntervals` | array | 提供的用電功率維持固定的各段時間，按排程的確切識別碼區分。 |
| `loadPosition` | integer | 施力點相對於平台原點的水平位置。 |
| `locations` | array | 服務據點及其座標與當地需求觀測值。 |
| `lots` | array | 可互換單位的各批入庫紀錄，均附日期與標籤，依可領用的順序排列。 |
| `longitude` | number or integer | 提供的地理經度，採用指定的角度單位與投影模型。 |
| `locations` | array | 連續且具名的工作地點，依其在指定推進路線上的位置排列。 |
| `loop` | string | 階段所屬的迴圈。 |
| `loopCount` | integer | 提供的路線重複走過同一路段的次數（重工回合數、重新提交次數、重複聯繫次數）。 |
| `loops` | array | 雙迴圈循環中的各個迴圈，包括帶正負號因果模型中構成封閉迴路的確切有向邊序列。 |
| `loadUnit` | string | 提供的實體載重單位，載重依指定方式分布或集中，單位有別於跨段的長度單位。 |
| `localTime` | integer | 提供的本地時鐘座標，用於比對指定的精確時間相位與偏移量，三者均採用同一時間單位。 |
| `load` | integer | 提供的指定起重模型中的阻力。 |
| `loads` | array | 提供的複數電氣負載，保留確切的電阻與電抗值。 |
| `low` | string | 座標軸低值端的標籤。 |
| `lowInput` | string | 提供的敏感度分析中受測輸入項目的低值設定，例如 -10%。 |
| `lowPrice` | number | 提供的單一交易時段最低價，採用共用的價格單位。 |
| `lowValue` | number | 提供的輸入項目設為低值時的結果。 |
| `machineSeconds` | number | 人工作業上料後，設備無人看管運轉的時間，以秒為單位。 |
| `manualSeconds` | number | 操作人員在工作站花費的時間，以秒為單位。 |
| `marks` | array | 網格中的編碼標記，每個標記均由 `row` 和 `column` 決定位置。 |
| `markValue` | integer | 提供的單位圖表中每個相同標記所代表的成員數，須為整數。 |
| `marginLabel` | string | 價值鏈中利潤的譯名，與其他群組的譯名一併提供。 |
| `marginPercent` | number | 提供的利潤占整體的百分比，與各活動占比採用相同的計算基準，1 代表 1%。 |
| `margin` | number | 提供的安全緩衝餘裕，與其風險暴露量採用相同單位。 |
| `massUnit` | string | 提供的實際重量、材積重量與計費重量共用的單位。 |
| `majorityLabel` | string | 推算所得人數的名稱，例如巴士因子。此人數為依持有占比由大到小累計時，合計占比超過整體一半所需的最少持有人數。 |
| `maturities` | array | 利率曲線上由短至長排列的各個期限，每項均含標籤，並以 `x` 表示以年為單位的期限。 |
| `maturity` | number | 固定債務組合中於提供的期間內到期的本金。 |
| `maximum` | integer or number | 提供的圖示數量上限。 |
| `maxLeadTime` | integer | 報價比較中可接受的最長前置時間，以整天為單位，包含上限值。 |
| `measureLabel` | string | 記錄的計數所代表之衡量項目的確切顯示名稱，須與提供的名稱完全一致。 |
| `members` | array | 部門人員、集合中成員的確切識別碼，或具名核准人及其投票權重。 |
| `merges` | array | 提供的階層式分群合併紀錄，依發生順序排列，每筆均指明合併的兩個成員及合併時的距離。 |
| `maxOccurs` | integer | 提供的文法子句允許出現的總次數上限，包含上限值。 |
| `midpoint` | number | 提供的薪資範圍內的政策基準值。 |
| `middleLabel` | string | 兩個加權端點之間刻意留白區域的說明文字，例如中間留空。 |
| `minimum` | integer or number | 提供的數量、分級定價批量或政策區間下限。 |
| `minimumLabel` | string | 以底線繪製的所提供最低值的名稱，例如契約規定最低值。 |
| `minimumReturn` | number | 提供的值得繼續投入的最低邊際報酬，以每增加一單位支出所獲得的同單位成果量表示（1 表示損益兩平）。 |
| `minute` | integer | 需求觀測紀錄中，自當地時間午夜起算的整分鐘數。 |
| `mostLikely` | integer | 提供的三點估計中最可能完成時的累計耗時（眾數）。 |
| `minOccurs` | integer | 提供的文法子句允許出現的總次數下限，包含下限值。 |
| `messageId` | string | 對所提供訊息的精確參照。 |
| `messages` | array | 參與者之間的訊息，依傳送順序排列。 |
| `measurement` | object | 定量數值序列的標籤及選填的共用單位。 |
| `metric` | string | 按用量計價的數量所衡量的項目。 |
| `metrics` | array | 統計資料版面中的各項統計數據，或基準測試中各列的實測資料。 |
| `metronomes` | array | 以金字塔形節拍器繪製的各個項目，共用同一節奏刻度，每項均含以相同單位提供的速率及選填的目標速率。 |
| `milestones` | array | 時間軸或路線圖上標有日期的時間點，或團隊軌道上依序排列的里程碑。 |
| `model` | string | 提供的計算所依據的數學或統計模型假設，由作者聲明，未經獨立驗證。 |
| `month` | integer | 從指定起點起算的每月觀測索引，表示已經過的月數。 |
| `months` | array | 提供的具名公曆月份，與顯示的日期範圍有重疊。 |
| `meter` | string | 指定的樂曲拍號。 |
| `module` | integer | 提供的齒輪模數，即節圓直徑除以齒數所得的值，採用指定的長度單位。 |
| `movableTask` | object | 在提供的各個候選排程中安排位置不同的單一工作。 |
| `movingPulleys` | integer | 提供的指定穿繩方式類別中，連接至負載的滑輪數量。 |
| `name` | string | 獨立存在的事物的專有名稱。 |
| `need` | string | 對價值鏈、關係矩陣或 Wardley 地圖中所提供的使用者或客戶需求的精確參照。 |
| `negativeCount` | integer | 單一提供的觀測值或分數所對應的已知負類結果數，須為整數。 |
| `negativeLabel` | string | 提供的二元分類中實際觀測到的負類名稱。 |
| `neither` | integer | 涵蓋情況快照中，不屬於任一指定集合的母體成員數。 |
| `netAssetValue` | number | 依投資人報告基準計算的基金期末剩餘價值。 |
| `netIncome` | number | 指定報導期間的淨利，與營收採用相同的會計基礎。 |
| `newest` | object | 納入計數的最新單一單位，與其他組成項目分開繪製，並計入其 `group` 指定的區段。 |
| `newHolder` | string | 在指定發行作業中取得所有新增單位的持有人名稱。 |
| `normalStressX` | number | 提供的垂直於 x 軸之面上的帶正負號正向應力，採用指定的張量慣例。 |
| `normalStressY` | number | 提供的垂直於 y 軸之面上的帶正負號正向應力，採用指定的張量慣例。 |
| `next` | string | 下一期時程下方的附註。 |
| `nodes` | array | 圖、樹狀結構或圖表中的節點。 |
| `nominal` | number | 提供的零件或實體槽位的標稱尺寸。 |
| `motif` | object | 提供的來源圖形幾何資料，其位置與涵蓋範圍依指定的變換方式調整。 |
| `matches` | array | 提供的完整比賽結果，採用指定的對戰表格式，依來源籤位順序排列。 |
| `matchScores` | object | 提供的單場比賽結果中雙方的得分。 |
| `loserScore` | string | 提供的單場比賽中落敗方的成績，依原文顯示。 |
| `moves` | array | 提供的指定有限棋盤移動模型中具有識別碼的候選目的地。 |
| `observations` | array | 提供的一系列測量值或計數，分別對應宣告的觀測座標、時刻或日期。 |
| `obstacleId` | string | 精確參照所提供平面圖中已放置的障礙物。 |
| `obstacles` | array | 提供的空間區域，各有識別碼，並遵循宣告的碰撞判定規則。 |
| `note` | object | 步驟旁的附註。 |
| `notes` | object | 依圖表區段或方向分組的說明文字。 |
| `now` | string | 「現在」時間範圍下方的附註。 |
| `observationTime` | number | 提供的時間點，用於顯示完整事件模型在該時刻的狀態。 |
| `observation` | string | 提供的觀察狀況或症狀，與針對該狀況或症狀提出的假設分開列示。 |
| `numerator` | integer | 提供的精確占比中所選取的單位數。明確指定為 null 表示所選數量未知。 |
| `objective` | object | 提供的具名線性量，求解目標為使其在連續可行域內達到最大值。 |
| `objectives` | array | OKR 樹狀圖中的目標，每個目標都有標題。 |
| `offers` | array | 針對相同範圍提供的可比較報價，各含價格與交貨前置時間。 |
| `offsetMinutes` | integer | 加至 UTC 的整數分鐘數，對應所提供地點的當地時差。 |
| `offset` | integer | 提供的當地時鐘相對於準確時間的帶正負號偏移量，適用於宣告的固定偏移階段。 |
| `onwardDistance` | number | 提供的共用路線距離，從轉運中心算至貨件目的地。 |
| `openPrice` | number | 提供的單一觀測交易時段開盤價。 |
| `operators` | array | 各項之間的運算子，數量比項數少一個，可為加、減、乘或除。 |
| `operations` | array | 依來源順序提供的符號運算，明確定義各運算如何取用來源內容或產生輸出。 |
| `opportunities` | object or array | 機會象限，或提供的各項改善指定成果的機會，每項都有識別碼。 |
| `opportunity` | string | 可改善某個旅程階段的因素。 |
| `optionName` | string | 精確參照所提供的其中一個決策選項。 |
| `options` | array | 要比較的選項。 |
| `orbitals` | array | 提供的軌域能階、軌域識別資訊及電子占據情形。 |
| `obstacle` | object | 提供的空間障礙物，路線不得進入其內部。 |
| `orderCost` | number | 每次下補貨訂單的固定成本。 |
| `orders` | array | 提供的具名訂單紀錄，各筆均以共同時間基準標明確切的備妥時間。 |
| `orientation` | string | 家具固定占地範圍在平面圖上的水平或垂直擺放方向。 |
| `origins` | array | 提供的出貨地點，各含貨件數及用於比較的距離。 |
| `outages` | array | 提供的各項已識別服務無法使用的起訖時間。 |
| `outcome` | object | 流程的終點。 |
| `outcomeLabel` | string | 提供的標籤，用於標示測量結果或已定義且納入計數的成功事件。 |
| `outcomes` | array | 宣告的各選項所有可能的隨機結果，以及各結果的機率與報酬。 |
| `outputs` | array | 轉換所產生的結果、產品或交付成果。 |
| `outflows` | array | 提供的各筆從迴圈內的狀態流向迴圈外的流出量，每筆均指明來源狀態、去向及數量。 |
| `outCount` | integer | 提供的單一期間內離開某群體的整數人數，例如離職人數或流失客戶數。 |
| `outLabel` | string | 每期離開群體者的名稱，例如「離職者」，與 `inLabel` 相對應。 |
| `outlet` | object | 提供的線性流程經過各迴圈後的流出量，以及其標籤與說明。 |
| `outputsLabel` | string | 轉換輸出項目上方的標題。 |
| `openingBacklog` | integer or number | 提供的排隊模型起始時等待服務的工作量。 |
| `openingLabel` | string | 顯示所提供首期開始前總數的欄位名稱，例如「計畫」或「起始」。 |
| `opening` | object | 提供的實體槽口尺寸上下限，用於線性間隙檢查。 |
| `openingStock` | integer or number | 提供的庫存數量，對應宣告的庫存週期起點。 |
| `otherCount` | integer | 提供的單一層級中追蹤群組以外的總人數，須為整數。 |
| `otherLabel` | string | 追蹤群組以外所有人的統稱，與 `trackedLabel` 相對應。 |
| `owners` | array | 依閱讀順序提供的人員或團隊，各有各自的待處理項目數。 |
| `outside` | boolean | 群組是否位於邊界外。 |
| `overhangDepth` | number | 提供的遮陽板突出牆面部分的水平投影長度。 |
| `overhangHeight` | number | 提供的遮陽板前緣相對於受遮陽開口底部的高度。 |
| `overlap` | object | 兩個集合的交集。 |
| `overlaps` | object | 兩兩重疊區域的標籤。 |
| `overlapLabel` | string | 標示由所提供區間或區域推算出的共同交集的標題。 |
| `overallLabel` | string | 標示階梯式流程最後一層保留的數量占起始總量之比例的標題，例如 OEE。該比例經計算後四捨五入。 |
| `overdueLabel` | string | 圖例說明文字，用於標示經計算已超過所在列目標時限的儲存格，例如「超過 SLA 時限」。 |
| `overrides` | array | 針對特定範圍明確定義的設定替代值，須精確套用。 |
| `owner` | string | 對某個項目負責的人員或團隊。 |
| `ownerLabel` | string | 負責人欄上方的標題。 |
| `ownershipPercent` | number | 按所有股權均已轉換的基準計算的持股百分比。 |
| `packColumns` | integer | 每箱購入商品中單位擺放位置的欄數。 |
| `packRows` | integer | 每箱購入商品中單位擺放位置的列數。 |
| `painPoint` | string | 某個旅程階段的痛點。 |
| `pages` | array | 依讀者閱讀順序提供的完整頁面內容，保留各頁不可變更的序號。 |
| `parcels` | array | 提供的具名運送包裹，各含外部尺寸與實際質量。 |
| `parent` | string | 節點或群組之父項的 `id`。 |
| `partialLabel` | string | 部分標記的含義，顯示於圖例中，可指功能表格中表示部分支援的儲存格，或部分對齊的元素。 |
| `parents` | array | 精確參照所提供的各子項所屬父項。 |
| `particles` | array | 依原始順序提供的外部粒子狀態。 |
| `pairs` | array | 配對的觀測資料，每對包含以相同基準取得的兩個測量值或兩個雙軸座標位置。 |
| `participants` | array | 循序圖中交換訊息的各方，每一方都有一條生命線。 |
| `partitionX` | number | 可拆式房間隔板相對於占地範圍原點的水平位置。 |
| `parts` | array | 組件的零件或測量整體的各部分，包含符合該從屬關係的欄位。 |
| `partId` | string | 精確參照所提供的庫存零件或組件中的零件。 |
| `partLabel` | string | 所提供的每個整體中特別標出的同一部分的名稱，例如某公司在各期市場中所占的份額。 |
| `pass` | string | 檢查通過時所走路徑的標籤。 |
| `passivesLabel` | string | 淨推薦分數中給予 7 分或 8 分的被動者類別譯名。 |
| `pattern` | string | 提供的布林涵項，依宣告的變數順序保留固定位元與不受限制的位置。 |
| `payableDays` | number | 從採購到付款給供應商的平均天數。 |
| `payer` | string | 所提供運送區段中負有運費支付義務的一方。 |
| `pieces` | array | 提供的西洋棋棋子，各有識別碼，共同構成有限棋盤上的完整局面。 |
| `pitchRadius` | number | 提供的安裝孔排列中心至各孔中心的距離。 |
| `placements` | array | 各原料排版或標稱配合配置中位置已精確指定的零件。 |
| `plannedCount` | integer | 依所提供計畫預期的數量，須為整數。 |
| `plannedLabel` | string | 所提供計畫數量或目前數量的名稱，顯示於其標記旁，例如「五月計畫」。 |
| `plannedValue` | number | 截至報告日按排程應完成工作的累計預算價值。 |
| `platformDepth` | integer | 提供的矩形平台沿第二軸的深度。 |
| `players` | array | 提供的參與者，各有識別碼，並列出宣告可擔任的位置參照。 |
| `people` | array | 提供給此設計描繪的人物。 |
| `period` | string | 價格的計費週期，或對已宣告觀測期間的精確參照。 |
| `periods` | array | 表示時間的各欄。 |
| `periodCount` | integer | 提供的等長期間數，指定推算出的序列持續多少期，須為整數。 |
| `periodLabel` | string | 標示依序排列的各期間所計數之項目的標題，例如「服務年數」。 |
| `phases` | array | 時間軸上的各個時段。 |
| `pillars` | array | 架構的各項支柱。 |
| `plan` | integer | 要醒目標示的方案。 |
| `plates` | array | 同時持續運作的各個項目，每項以旋轉中的盤子呈現，盤子的傾斜程度表示所提供的值。 |
| `platformLength` | integer | 平台從宣告的左側原點起算的絕對長度。 |
| `plans` | array | 定價方案。 |
| `plugged` | boolean | 所提供的損失是否已止住。若已止住，則以無流出的補片表示。 |
| `points` | array | 列在項目下方的簡短補充說明。 |
| `pointsLabel` | string | 各側所列 `points` 上方的標題，例如「待處理項目」。 |
| `ports` | array | 宣告的各卸貨目的地順序。 |
| `positiveCount` | integer | 所提供的單次觀測或單一分數下，已知為正類的結果數，須為整數。 |
| `positiveLabel` | string | 提供的二元分類中實際觀測到的正類名稱。 |
| `power` | number | 提供的負載時段內用電需求，單位為 kW。 |
| `powerBudget` | number | 可用的電力負載額度，單位為瓦特。 |
| `preference` | number | 依合約應在普通股分配前優先支付給特別股類別的清算金額。 |
| `preferred` | object | 從一系列替代方案中特別選出的唯一期望結果，包含標題與說明。 |
| `priceUnit` | string | 提供的價格與費用共用貨幣單位。 |
| `probabilities` | array | 提供的機率，順序與對應結果相同。模型假設另行宣告，未經獨立驗證。 |
| `probability` | number | 所述結果發生的機率，以百分比表示。 |
| `probe` | object | 提供的幾何涵蓋範圍探測位置，以宣告的空間座標系表示。 |
| `paths` | array | 提供的幾何路線，各有識別碼，並完整保留途經點的精確參照及其順序。 |
| `polarizers` | array | 依傳播順序提供的理想偏振片，各有識別碼，並宣告透射軸的旋轉角度。 |
| `postings` | array | 提供的完整借方或貸方分錄明細，各筆均精確參照日記簿分錄與分類帳科目。 |
| `pins` | array | 依序提供的模擬鎖芯內各組下銷與上銷配對。 |
| `priors` | array | 針對單一已宣告二元命題提供的先驗機率，各有識別碼。 |
| `principal` | number | 提供的借款金額，以宣告的貨幣單位表示，據以推算還款時程。 |
| `primer` | object | 提供的 RNA 子區間，位於子股上宣告的五撇端。 |
| `priority` | integer | 提供的配體優先順序，第一順位最高，第四順位最低。絕不從標籤文字推斷。 |
| `poles` | array | 三角形架構三個頂點上的三個同層級概念。 |
| `position` | string | 項目所在的位置。 |
| `positionUnit` | string | 所提供位置與距離共用的確切單位。 |
| `prefix` | string | 數字前的貨幣符號或標記。 |
| `preciseWithin` | number | 提供的一組觀測值相對於其平均值的最大容許離散程度，在此範圍內仍視為精密，以共用單位表示。 |
| `preferenceModel` | string | 明確提供的資源偏好規則，適用於宣告的每一方。 |
| `primaryLabel` | string | 價值鏈主要活動群組的譯名，與各區塊標題的譯文一併提供。 |
| `primaryActivities` | array | 依價值流動順序排列的價值鏈主要活動，每項均含標題與所提供的占比。 |
| `price` | number or string | 繪製成圖表時以數值表示的價格，按原文顯示時則為文字。 |
| `process` | object | 將輸入資源轉換為輸出成果的過程。 |
| `profiles` | array | 具名的空間配置方案，各有明確歸屬且依序排列的幾何區段。 |
| `progress` | number | 提供的檢查點完成百分比。 |
| `progressPercent` | number | 提供的檢查點確切完成度，以百分點表示，1 代表 1%。 |
| `processLabel` | string | 中央轉換過程上方的標題。 |
| `product` | string | 觀察到的購買行為所涉及的確切產品識別資訊。 |
| `products` | array | 納入商品組合或以整箱訂購的具名產品批次。 |
| `project` | string | 現金流所屬的確切專案。 |
| `projectionLabel` | string | 所要求的推估名稱，該推估將提供的平均進度延伸至後續期間。 |
| `producers` | array | 向樞紐傳送資料的節點。 |
| `projects` | array | 採用相同評價基準、彼此競爭的資本投資專案。 |
| `promotersLabel` | string | 淨推薦值中推薦者的譯名，推薦者的評分為 9 或 10。 |
| `pros` | array | 支持的論點。 |
| `prosLabel` | string | 支持論點上方的標題。 |
| `purchases` | array | 觀察到的已購產品與所屬購物籃的對應關係。 |
| `quadrant` | string | 項目所在的象限。 |
| `quadrants` | array or object | 矩陣的四個象限。 |
| `quantity` | integer | 提供的消耗或分配單位數，依宣告的計價模型或不可分割分配模型以整數表示。 |
| `question` | string | 檢查項目提出的問題。 |
| `queue` | integer | 提供的有序流程中某階段前等待處理的項目數，以整數表示。 |
| `quote` | string | 逐字引述的發言者原話。 |
| `quotedQuantity` | integer | 提供的報價單位數，對應至已配對的發票明細項目，以整數表示。 |
| `quotedUnitPrice` | number | 提供的每單位報價，對應至已配對的發票明細項目。 |
| `quotes` | array | 引文及各自的發言者。 |
| `rampWidth` | integer | 提供的斜坡各區段沿第二軸的共同寬度。 |
| `ramps` | array | 依序提供的流入或流出持續流動主流的量，各有標籤、數值及方向（流入或流出）。 |
| `racks` | array | 並排的設備機櫃，各有名稱、以機架單位表示的可用高度及電力預算。 |
| `rank` | integer | 排名中的名次。 |
| `ranking` | array | 依序提供的精確參照，表示一張選票的偏好順序。 |
| `rate` | string | 按原文顯示的漏斗各階段間轉換率。 |
| `ratePercent` | number | 提供的每個付款期利率，以百分點表示，1 代表 1%。 |
| `rateLabel` | string | 標示各階段相較於前一階段所保留比例的標題，該比例經計算並四捨五入，例如「前一階段的留存比例（四捨五入）」。 |
| `ratings` | array | 單一評估準則的各項評分。 |
| `reachRadius` | number | 提供的平面直線可達距離，從指定的設施定位點起算。 |
| `reasons` | array | 提供的各項論據，支持同一主張，並附有明確指認的佐證。 |
| `receivableDays` | number | 從銷售到收回客戶款項的平均天數。 |
| `receivedDate` | string | 提供的收件日曆日期，作為倒數計時的起點。 |
| `recordedDate` | string | 提供的事件或變更登錄於登記簿的日期。 |
| `relevantCount` | integer | 提供的搜尋範圍內相關項目總數，以整數表示。 |
| `recoveredCount` | integer | 退回重工後通過檢驗的成員數。 |
| `recovery` | array | 重試檢查失敗後的步驟。 |
| `records` | array | 依序提供且帶有識別資訊的資料紀錄，這些紀錄會經過確定性轉換。 |
| `recoveryPointTarget` | number | 中斷發生前可能遺失的資料所涵蓋時數的目標上限。 |
| `recoveryTimeTarget` | number | 恢復至宣告的服務水準所需時數的目標上限。 |
| `referencePath` | array | 共用起訖點之間，參考路線上依序排列的確切途經點。 |
| `regions` | array | 同一空間範圍內有明確邊界的具名區域，用於判定觀測結果的歸屬。 |
| `relation` | string | 節點與系統之間的連結所表達的內容。 |
| `relationKinds` | array | 宣告的項目間關係類型，各有標籤及選填的色調，供各條邊精確參照。 |
| `releaseDate` | string | 宣告版本開始獲得支援的首個日曆日。 |
| `remainingLabel` | string | 標示計算所得剩餘量的標題，例如未使用的容量或既定範圍內尚未完成的工作量。 |
| `sourceLabel` | string | 各支流分出前流入主流的整體名稱。 |
| `streams` | array | 依序提供的沿主流各處流出的量，各有標籤、數值及方向。 |
| `total` | integer or number | 提供的主流起始總量，繪製各部分時以此為基準。 |
| `towers` | array | 提供的各項工作量，以整數單位計數，每項繪製為一座塔，依實際數量相對於計畫數量的進度建至相應高度。 |
| `upCount` | integer | 提供的單一期間內從下一級直接升至本級的數量，以整數表示，例如晉升人數，與從外部進入的 `inCount` 相對應。 |
| `upLabel` | string | 提供的向上流出主流的支流類別名稱。 |
| `removed` | array | 提供的計畫或範圍修訂時排除的工作。 |
| `reachedLabel` | string | 圖例中用於標示串聯系統首次故障前依序到達且確認運作正常之部分的文字，例如「有回應」。 |
| `removedLabel` | string | 標示修訂後的計畫或範圍所排除工作的標題。 |
| `repeatEvery` | integer | 提供的週期性例行活動相鄰兩次到期時間之間的間隔，須為正值。 |
| `repeatLabel` | string | 提供的階段重複執行規則，例如重複頻率或達到何種條件才停止。 |
| `repeatStage` | string | 線性流程中唯一會在流程繼續前重複執行的階段之確切標題。 |
| `required` | integer | 提供的某期間所需人數，以整數表示，用於與該期間的實到人數 `count` 比較。 |
| `requirements` | array | 提供的就緒檢查項目，依確切的識別資訊對應至各階段及工作流。 |
| `response` | string | 提供的針對特定異議或質疑的答覆。 |
| `responseScale` | number | 指數反應曲線的支出尺度參數。 |
| `restrainingForces` | array | 明確提供的阻礙擬議變革的質性因素。 |
| `restsOn` | array | 提供的直接位於某部件下方並支撐該部件的各部件確切名稱。 |
| `responses` | array | 依分數順序提供的固定評分量表各分數的作答次數，以整數表示。 |
| `retained` | array | 提供的從先前計畫或範圍延續至修訂版本的工作。 |
| `retention` | number | 提供的每次事故適用單次事故保險保障前的自留額。 |
| `retentionTiers` | array | 依間隔由短至長排列的保留排程層級，各層級按固定天數間隔保留指定份數的副本，份數以整數表示。 |
| `retainedLabel` | string | 標示延續至修訂後計畫或範圍之工作的標題。 |
| `retryLabel` | string | 回返箭頭的標籤。 |
| `retryTo` | string | 重試時返回步驟的 `id`。 |
| `residual` | object | 提供的處置後項目預期所在的儲存格，以 `row` 和 `column` 指定。 |
| `resources` | array | 承載負荷的資源，各有提供的目前負荷及可承載容量。 |
| `result` | object | 等式各項運算所得的結果。 |
| `reactance` | number | 提供的電氣負載阻抗虛部，含正負號。 |
| `revisions` | array | 依時間由早至晚提供的同一目標歷次數值，各附日期及原因，最後一筆為目前值。 |
| `reference` | object | 提供的比較基準數列，重複繪製於每個受比較數列旁，例如整體平均值或計畫值。 |
| `referenceLine` | object | 提供的比較基準或臨界值，繪製為帶有標籤的線。分類圖表另提供圖例標籤，分別標示低於或等於該值及高於該值的標記。 |
| `rejectedCount` | integer | 在指定檢驗關卡從抵達批次中剔除的單位數。 |
| `receiptQuantity` | integer or number | 提供的庫存補貨收貨數量。 |
| `reorderPoint` | integer or number | 提供的庫存水準，依宣告的庫存模型，庫存降至或低於此水準時即下單補貨。 |
| `referenceResistance` | number | 提供的電氣參考電阻，為正實數，用於將負載阻抗正規化。 |
| `radius` | integer or number | 提供的圓形半徑，從宣告的圓心起算，以共用空間單位表示。 |
| `recipients` | array | 提供的各受分配者識別資訊及其在宣告分配規則下的相對權重。 |
| `relationships` | array | 提供的完整顧客需求與技術特性對應關係，各項關係的強度均已知。 |
| `resistance` | number | 提供的電氣負載阻抗實部。 |
| `resizedSize` | object | 提供的同一來源圖形在宣告的縮放模型下的目標尺寸。 |
| `returnedCount` | integer | 原始批次中送交一輪重工的成員數。 |
| `revenue` | number | 提供的已認列收入，依指定期間及幣別計算。 |
| `reviewDates` | array | 依時間先後排列的里程碑預測記錄日期。 |
| `reviewMonth` | integer | 檢討整體排程時已經過的月數。 |
| `right` | object or integer or number | 右側，或提供的右邊界內縮距離，以宣告的座標單位表示。 |
| `rightLabel` | string | 成對比較中第二側或右側的名稱。 |
| `rightSampleCount` | integer | 單一配對區段右側的實測樣本數。 |
| `rightSuccessCount` | integer | 單一配對區段右側的實測成功次數。 |
| `rightSupport` | integer | 右側支撐點相對於平台原點的水平位置。 |
| `riserCount` | integer | 提供的宣告等高直梯段中垂直上升的階數。 |
| `riserHeight` | integer or number | 提供的等高樓梯每階的垂直高度。 |
| `ring` | integer | 項目所在的環圈。 |
| `rings` | array | 環繞樞紐的環圈，或從原點或中心向外擴展的同心環帶。 |
| `riskHolder` | string | 在提供的運送過程中承擔貨物風險的一方。 |
| `role` | string | 宣告的人員、提供的外部狀態或論證組成部分在特定情境中的作用。 |
| `roomDepth` | integer | 提供的房間矩形平面圖深度，以宣告的長度單位表示。 |
| `roomWidth` | integer | 提供的房間矩形平面圖寬度，以宣告的長度單位表示。 |
| `rotation` | integer or number | 提供的旋轉角度，含正負號，依明確宣告的角度單位及方向慣例表示。 |
| `roof` | object | 支柱上方的頂部。 |
| `rootLabel` | string | 以地面線下方深度呈現的隱性投資指標名稱，例如「迄今投入的資本」。 |
| `rootValue` | number | 某階段的隱性投資，在可見的 `value` 旁按比例繪製為地面線下方的深度。 |
| `rounds` | array | 依序列出的各輪次，每輪均經過相同的重複階段。 |
| `roundLabels` | array | 淘汰賽對戰表從首輪至決賽的各輪標題，每輪一個。 |
| `routeId` | string | 對提供的具名連續路線的精確參照。 |
| `routes` | array | 提供的具名服務路線或實體路線，保留各區段的原有順序，或明確隸屬於特定可靠度階段的替代路線。 |
| `routines` | array | 具名的週期性活動，各附提供的首次到期時間及重複間隔。 |
| `row` | integer or string | 儲存格所在的列，依契約宣告採用從 0 起算的索引或提供的確切列識別資訊。 |
| `rotated` | boolean | 提供的旋轉四分之一圈的擺放方式，會對調矩形部件的兩個尺寸。 |
| `rowAxis` | string | 列軸的標籤。 |
| `rows` | array | 表格或格線中的各列。 |
| `ruleRegions` | array | 在兩個已宣告的數值軸上提供的矩形規則範圍，各自獨立評估。 |
| `runtimeVersion` | string | 可同時相容的版本組合中，所提供執行環境版本的精確參照。 |
| `runtimeVersions` | array | 所提供的執行環境版本軸完整標籤。 |
| `satellites` | array | 環繞中心的項目。 |
| `scale` | string | 圖表採用等級或分數評比。 |
| `scenarioName` | string | 所提供某一情境的精確參照。 |
| `scopeId` | string | 設定繼承樹中某一作用域的精確參照。 |
| `scoreMax` | integer or number | 可得的最高分數。 |
| `seats` | integer | 所提供配置中實際分配給某一桌的椅子數量。 |
| `secondOnly` | integer | 涵蓋範圍快照中僅屬於第二個集合的個體數。 |
| `selectedAdapter` | string | 跨執行環境比較的確切介面卡版本。 |
| `selectedClient` | string | 跨執行環境比較的確切用戶端版本。 |
| `selectedId` | string | 所提供記錄中，實測關係受到強調的那筆記錄的確切識別碼。 |
| `selectedLabel` | string | 所選記錄附帶的陳述上方的標題。 |
| `serviceDepth` | number | 所提供的作業區從占地範圍一側向外直線延伸的距離。 |
| `settingId` | string | 所提供某一設定的精確參照。 |
| `settings` | array | 具識別碼的各項設定及其在根作用域中所提供的預設值。 |
| `settlementUnit` | string | 用於比較結算成本的本國貨幣確切名稱。 |
| `sharePercent` | number | 所提供的某一部分占整體的百分比，其中 1 代表 1%。 |
| `shares` | integer | 所提供的具名持有人在其持股類別中持有的整數單位數。 |
| `sizeUnit` | string | 所提供的項目大小共用單位。 |
| `shelf` | string | 陳列一排同款商品的確切貨架標籤。 |
| `shelves` | array | 零售商品陳列圖中依序排列的貨架層。 |
| `sideSeats` | integer | 每排兩側座位區各自的座位數。 |
| `slabThickness` | integer | 所提供的剖面圖中所繪材料的垂直厚度。 |
| `slackLabel` | string | 表示平行工作流程在不影響完工時間的情況下可延遲多久的用語，例如寬裕時間或浮時。此時間由計算得出。 |
| `spend` | number | 按共用貨幣基準計算的支出金額。 |
| `spotRate` | number | 所提供的某一即期匯率情境中，每單位外幣對應的本幣金額。 |
| `stack` | integer | 配載艙位中從 1 起算的橫向堆疊位置。 |
| `stacks` | integer | 貨櫃艙位橫向可供堆疊的位置數。 |
| `stops` | array | 所提供旅遊行程中依序排列的停靠點。 |
| `strands` | array | 所提供的各條連續編織股線的相異識別資訊，按初始順序排列。 |
| `sheet` | object | 所提供的原始平面片材尺寸及確切的共用空間單位。 |
| `scores` | array | 候選者的各項分數。 |
| `scenarios` | array | 所提供的具名運作條件或替代預測數列，按宣告順序排列。 |
| `scope` | array | 所提供的燃升圖中各期末應達到的累計總量，可隨期別變動。 |
| `scopeLabel` | string | 標示燃升圖中已完成工作量所趨近之累計總量的標題。 |
| `samples` | array | 所提供的原始數值觀測資料，每筆均有識別碼及確切的所屬群組。 |
| `sampleSize` | integer | 依同一項驗收抽樣規則評估的獨立觀測值數量。 |
| `section` | string | 任務所屬的區段。 |
| `sections` | array | 文件或實體剖面中依序排列的區段，含各區段的用途、內容或實測幾何資料。 |
| `setupDuration` | integer or number | 所提供的已宣告重複作業模型中每次準備作業的持續時間。 |
| `segment` | integer | 具名模型中要醒目標示的固定區段。 |
| `segments` | array | 環圈圖的扇形區塊、輪狀示意圖的同層級扇區、可加總的貢獻量或成對數量與數值組合的區段，或採用曲線的固定族群區段。 |
| `selectedIndex` | integer | 所提供的離散輸出或涵蓋範圍樣本索引，其對應的計算過程會醒目顯示。 |
| `sensitivities` | array | 單因子敏感度分析中的不確定輸入值，含各項輸入測試時的低值與高值設定及對應結果。 |
| `series` | array | 圖表的具名數值序列，每個類別各有一個值。 |
| `sequences` | array | 所提供的完整符號序列，每個序列均有識別碼、已宣告的角色及來源偏移量。 |
| `sequence` | string | 所提供的某一已宣告序列的確切符號及其排列順序。 |
| `shearStress` | number | 所提供的帶正負號對稱剪應力分量，遵循已宣告的正交面慣例。 |
| `shearHeight` | integer | 所提供的鎖芯與外殼共用交界面相對於已宣告鑰匙支撐基準線的高度。 |
| `serviceId` | string | 所提供某一服務的精確參照。 |
| `services` | array | 以卡片呈現或在服務中斷泳道上標明的服務。 |
| `sessionCount` | integer | 實測從頁面頂端進入的工作階段總數，以整數表示。 |
| `sets` | array | 具名集合，以成員歸屬邊界或附有索引鍵的成員歸屬列呈現。 |
| `sides` | array | 比較的各方。 |
| `sites` | array | 所提供的各地點位置及屬性，例如實測量或確切的工作時段與 UTC 時差。 |
| `side` | string | 所提供的已宣告棋局中西洋棋棋子的所屬方，或項目在成對比較中的所屬方。 |
| `slopes` | array | 以同一山丘的各個坡面呈現的累積儲量，每個坡面各有一個每期增加量及其臨界深度。 |
| `slots` | array | 沿行事曆格線側邊由上而下排列的時段。 |
| `softLabel` | string | 將要素分為硬性與軟性兩組的架構中，標示軟性要素的標題。 |
| `solutions` | array | 所提供的建議解決方案，各自對應至確切的機會。 |
| `species` | string | 所提供且受支援的粒子種類。 |
| `span` | object | 所提供的有序期間子範圍，以其 `start` 和 `end` 的確切名稱表示。 |
| `standingPercent` | integer | 所提供的項目仍直立部分占完好狀態的整數百分比，其中 100 表示完好無損。 |
| `spins` | array | 所提供的軌域自旋占據情形，依慣例表示。 |
| `spools` | array | 以線軸呈現的各筆明細，含所提供的原始數量及剩餘數量。 |
| `standard` | string | 用於維持改善成效的標準、規則或實務做法名稱。 |
| `stage` | string | 項目所處的階段。 |
| `stages` | array | 流程、循環、漏斗或旅程的各個階段。 |
| `stageNames` | array | 所提供的架構固定階段標題譯文，按階段順序排列。 |
| `stations` | array | 所提供的交通示意圖具名站點，或按路線行經順序排列的確切站點參照。 |
| `stackLabel` | string | 以乾草堆呈現的待搜尋資料集所含的內容，例如已篩檢的刷卡交易。 |
| `stitchCount` | integer | 所提供的每一已宣告紗線橫列中經裁切的線圈位置數。 |
| `start` | integer or number or string | 範圍的起點，可為按原樣書寫的日期、數值界限或整數時段索引。 |
| `startCount` | integer | 封閉群組中抵達第一道檢驗關卡的原始單位數。 |
| `startLabel` | string | 路線起點的名稱，與路線所抵達的 `outcome` 相對應。 |
| `stateCode` | string | 已宣告地圖集中由兩個字母組成的確切州別索引鍵。 |
| `startMinute` | integer | 週期性工作時段開始時，從當地午夜起算的分鐘數。 |
| `startPercent` | number | 所提供邊界的起始值，以百分點表示，其中 1 代表 1%。 |
| `states` | array | 狀態機或成對分類群組中宣告的狀態。 |
| `stats` | array | 輔助統計資料。 |
| `status` | string | 狀態文字。 |
| `statusLabel` | string | 狀態欄上方的標題。 |
| `staves` | array | 以木桶側板呈現的評分因素，各板高度對應其分數，因此最短的側板決定木桶能容納的液面高度。 |
| `steps` | array | 流程的各個步驟。 |
| `systems` | array | 人員擁有存取權限的系統、資源或職責，含所提供的各項權限持有人數，以整數表示。 |
| `stones` | array | 所提供的黑棋或白棋棋子，各有識別碼，位於大小有限的完整棋盤上的確切交叉點。 |
| `strategies` | array | 建議採取的行動，含各行動所結合因素的精確參照。 |
| `safetyStock` | integer or number | 所提供的已宣告庫存模型中收貨時維持的備用數量。 |
| `strengths` | object | 優勢象限。 |
| `strings` | array | 依序排列的全套樂器琴弦，含所提供的各弦按弦、空弦或悶音狀態。 |
| `submittedCount` | integer | 進入所提供審查流程的原始群組規模。 |
| `sunElevation` | number | 所提供的太陽仰角，在垂直於牆面的平面上從地平線向上量測，以度為單位。 |
| `supplier` | string | 各支出類別共用的確切供應商識別資訊。 |
| `supplierId` | string | 原先獲指派某一任務的供應商精確參照。 |
| `suppliers` | array | 所提供的已宣告一對一涵蓋模型中具識別碼的供應商。 |
| `supportedCombinations` | array | 所提供的完整允許清單，列出可同時使用的確切版本組合。 |
| `swingLength` | integer | 所提供的鉸接面板在已宣告掃掠範圍內的徑向延伸距離。 |
| `tables` | array | 已宣告室內配置中位於確切座標的桌子，含各桌的占地範圍及椅子數量。 |
| `taktSeconds` | number | 每單位需求量可用的生產秒數。 |
| `targetDate` | string | 所提供的獨立里程碑目標日期。 |
| `tariffPeriods` | array | 同一日內時間軸上連續相接的時段，含所提供的各時段確切單價。 |
| `thickness` | number | 所提供的材料厚度或徑向構造深度，以已宣告的空間單位表示。 |
| `threshold` | integer | 所提供的數值門檻，用於界定分布或核准範圍。 |
| `timing` | object | 所有經過的時間長度及其共用單位。 |
| `thresholds` | array | 所提供的有序政策界限，用於將實測狀態分類。 |
| `tiersHigh` | integer | 垂直方向可支撐的最大貨櫃堆疊層數。 |
| `time` | number | 明確宣告的共用時間軸上的觀測時間或事件發生時間。 |
| `tooCheap` | number | 認為指定價格過低的受訪者比例。 |
| `tooExpensive` | number | 認為指定價格過高的受訪者比例。 |
| `topHeight` | integer | 所提供的直立式展示裝置頂端高度。 |
| `tradedUnits` | integer | 所提供的某一受觀測市場交易時段內的成交量。 |
| `transientRate` | number | 每間售予散客的客房所帶來的淨貢獻額。 |
| `turns` | integer | 所提供的幾何模型中完整旋轉的圈數。 |
| `variantCount` | integer | 實驗中觀測到的變體組受試者總數。 |
| `variantSuccesses` | integer | 變體組中觀測到的轉換次數。 |
| `versions` | array | 所提供的硬體或軟體版本及其確切支援範圍。 |
| `verticalRise` | integer | 所提供的某一段坡道上升的垂直高度。 |
| `viewpoints` | array | 所提供的視線剖面圖中的觀測位置。 |
| `volatility` | number | 相同期間內的報酬率標準差，以百分比表示。 |
| `volumeDivisor` | number | 所提供的已宣告運送規則下，每單位材積重量所對應的包裹體積。 |
| `voteWeight` | integer | 具名核准人掌握的投票權重，以整數表示。 |
| `walkSeconds` | number | 操作人員在目前步驟結束後的移動時間，以秒為單位。 |
| `warpEnds` | array | 所提供的局部交織圖中依序排列且具識別碼的縱向經紗。 |
| `watts` | number | 已宣告的規劃用電負載，以瓦特為單位。 |
| `weftPicks` | array | 所提供的局部交織圖中依序排列且具識別碼的各道橫向緯紗。 |
| `subcauses` | array | 因果分析中位於某一原因下一層的促成因素，各自說明該原因為何發生。 |
| `subject` | object | 描述或評判的對象。 |
| `subjectLabel` | string | 共同比較對象上方的標題。 |
| `peerLabel` | string | 用來與對象進行標竿比較的同儕群組名稱。 |
| `subtext` | string | 圖表標題下方的一行文字。 |
| `suffix` | string | 數字後方的單位或數量級。 |
| `support` | string | 旅程某一階段中支援服務提供的內部流程或系統。 |
| `supportEnd` | string | 宣告的版本支援結束日期，不含當日。 |
| `supportLabel` | string | 價值鏈中支援活動群組的譯名，與各區塊標題的譯文一併提供。 |
| `supports` | array | 某一對象所依賴的具名來源，各自附有所提供的數量，並標明來源是否仍有效、面臨風險或已失去。 |
| `supportActivities` | array | 價值鏈中由上而下堆疊的支援活動，每項均附有標題及所提供的占比。 |
| `symbols` | array | 依原樣提供的詞元文法定義，包括字面詞元或不透明的非終結符號參照。 |
| `targetLabel` | string | 所提供的目標值或計畫值的名稱，例如顯示在儀表的目標值旁或計畫欄上方。 |
| `targetLevel` | string | 所提供的項目目標等級的確切名稱。 |
| `targetPeriod` | string | 所提供的工作最遲應完成的確切類別，在圖表中橫跨標示。 |
| `system` | object | 情境圖所描述的系統。 |
| `target` | integer or number | 為測量值提供的參考量。 |
| `targetPercent` | number | 所提供的時間區間目標百分比，99.9 表示 99.9%，與 100 的差額為容許額度。 |
| `tieBreak` | string | 計算出的分配餘數完全相等時，決定優先順序的明確規則。 |
| `teeth` | integer | 所提供的齒輪實際齒數。 |
| `tags` | array | 項目上的膠囊形標籤。 |
| `takeaways` | array | 依序編號的重點。 |
| `tasks` | array | 檢查清單、矩陣或時程表中的任務，或附有所提供之預估完成時間的具名工作主軸。 |
| `terms` | array | 所提供的運算式或方程式的各個部分，依原文閱讀順序排列。 |
| `text` | string | 儲存格或註記的文字。 |
| `thought` | string | 當事人在旅程某一階段的想法。 |
| `threats` | object | 威脅象限。 |
| `tier` | integer | 要醒目標示的層級。 |
| `tierName` | string | 所提供的產品或服務在系列中所屬的層級名稱。 |
| `timeUnit` | string | 時間模型中各數量共用的時間單位名稱。 |
| `timeToPlateau` | string | 所提供的項目達到主流生產力水準所需的時間，從固定量表中選取。 |
| `timeToPlateauLabel` | string | 所提供的達到生產力高原期所需時間的圖例標題譯文，與各階段的譯名一併提供。 |
| `timeReference` | string | 為測量事件或觀測期間提供的共用時間座標基準。 |
| `timeRange` | object | 所提供的時間區間，選自已宣告的共用時間軸，起點與終點使用該軸的數值座標或確切日曆日期。 |
| `timers` | array | 所提供的計時器間隔，各自連結至確切的訊息參照。 |
| `tiers` | array | 定價級距。 |
| `tiles` | array | 樹狀矩形圖中面積與數值成正比的各個區塊，每個區塊均標明所屬群組。 |
| `title` | string | 卡片、區塊或整張圖表的標題。 |
| `to` | string | 關聯或已宣告作業所指向的目標記錄的確切識別碼。 |
| `todayDoor` | integer | 當日倒數格的編號，從 1 起算。 |
| `toCardinality` | string | 參與關聯的 `to` 實體數量。 |
| `tone` | string | 項目的語意色彩。 |
| `topLeft` | string | 左上象限的標籤。 |
| `topRight` | string | 右上象限的標籤。 |
| `tools` | array | 以同一把多功能工具的各種工具呈現的能力，每種工具依所提供的採用程度展開。 |
| `topic` | string | 心智圖的中心主題。 |
| `topic` | string | 生產者發布訊息或消費者讀取訊息的頻道，顯示在對應的連線上。 |
| `totalCount` | integer | 所提供的搜尋範圍內項目總數，以整數表示。 |
| `totalLabel` | string | 計算所得總計的標籤。 |
| `touchpoints` | array | 當事人在旅程某一階段與產品接觸的地方。 |
| `tracks` | array | 由步驟組成的平行軌道。 |
| `trackedCount` | integer | 所提供的追蹤群組在某一層級的數量，以整數表示。 |
| `trackedLabel` | string | 跨層級追蹤占比的群組名稱。 |
| `traits` | array | 為其中一方列出的特徵。 |
| `turn` | string | 所提供的下一手行棋方，適用於已宣告的有限棋盤局面。 |
| `turnLabel` | string | 標明所提供之 `turn` 的標題，指出目前正在計時或行棋的一方，例如「輪到對方」。 |
| `transitions` | array | 狀態間的轉移，每次均從一個確切的狀態識別碼指向另一個，並附有相符世代群組的計數。 |
| `unalignedLabel` | string | 未對齊（錯位）標記所代表的意義，顯示為該標記的圖例，例如以請求所用語言表示的「未對齊」。 |
| `unavailable` | integer | 所提供的成員 `capacity` 中該期間無法使用的整數單位數，例如休假天數。 |
| `unavailableLabel` | string | 標明無法使用之可用量單位的標題，例如「休假」。 |
| `uncapturedLabel` | string | 低於所提供的最低價格或門檻、未納入任何級距的觀測資料筆數說明，例如「超出預算」。 |
| `unknownLabel` | string | 觀測資料無法取得或未指定時的顯示標籤，與已知為零的情況區分。 |
| `unions` | array | 所提供的雙親伴侶關係，以及確切隸屬於各組關係的子女。 |
| `unit` | string | 各數值的單位。 |
| `uniformLoad` | number | 所提供的均布載重大小，為作用於模型中某一跨距上的正值。 |
| `unitDuration` | integer or number | 所提供的處理時間，按已宣告工作模型中的每一完整單位計算。 |
| `unitValue` | number | 所提供的每個計數標記（籌碼、代幣或方塊）代表的數量，與其可整除的各數值使用相同的前綴與數量級。 |
| `utilizationLabel` | string | 標明所提供的容量中使用中或上線部分占比的標題，占比經計算後四捨五入，例如「運作中，已四捨五入」。 |
| `unitPrice` | integer or number | 所提供的用量級距或線性成本模型中每單位收取的非負金額。 |
| `variableCost` | integer | 為已宣告的成本模型提供的每單位非負變動成本，以整數個貨幣次單位表示。 |
| `value` | integer or number or string | 所表示的數量，依比例繪製時為數值或完整單位的計數，照原樣顯示時為文字。 |
| `viewportHeight` | integer | 所提供的頁面首屏初始可視區高度，以像素為單位。 |
| `valueLabel` | string | 數值上方的標題，例如說明泡泡大小代表的意義或預測的實際涵蓋範圍。 |
| `values` | array | 每欄、每個選項、每個類別或每個有索引的樣本各對應一個值。 |
| `variables` | array | 所提供的布林輸入定義，依指定順序排列。 |
| `verdict` | string | 評判的結論。 |
| `vertices` | array | 所提供的平面多邊形頂點，依指定順序排列，使用已宣告的座標系。 |
| `via` | string | 請求從前一個節點抵達此節點所用的通訊協定或所需時間，顯示在對應的連線上。 |
| `vitalStatus` | string | 所提供的人物生存或死亡狀態，不受日期是否已知影響。 |
| `wait` | integer or number | 所提供的前一項活動結束至本項活動開始之間的等待時間，以各活動共用的單位表示。 |
| `wholeLabel` | string | 標明所提供之總量的標題，該總量與較小的數量對照繪製，例如「所有資料來源」。 |
| `weakPeriod` | string | 所提供的新增層較脆弱之期間的確切名稱，在累積圖形內標示。 |
| `weaknesses` | object | 劣勢象限。 |
| `weight` | integer | 所提供的評估準則在加權總計中的占比，以整數百分比表示。 |
| `weights` | array | 放置在雙軸平面上所提供位置的具名數量，各自依其數量大小等比例影響計算所得的加權中心位置。 |
| `weekdays` | array | 所提供的一週七天的顯示名稱，依星期一至星期日的順序排列。 |
| `weekdayIndex` | integer | 已宣告的星期一至星期日序列中從零到六的索引，包含零和六。 |
| `words` | array | 依原文順序逐次列出所提供的確切詞語，僅在模型使用時才包含已宣告的文法角色與依附關係參照。 |
| `winner` | string | 所提供的比賽結果中獲勝參賽者的確切參照。 |
| `winnerScore` | string | 所提供的獲勝者在單場比賽中的成績，照原樣顯示。 |
| `workingDaysDue` | integer | 所提供的收件後應計入的符合條件天數。 |
| `workingWeekdays` | array | 所提供的每週工作日序號，表示日曆通常將星期幾計為工作日。 |
| `workstreamId` | string | 所提供之工作主軸的確切參照。 |
| `x` | integer or number or string | 水平軸上的位置或位移分量，以具名等級表示，依比例繪製時則以數值表示。 |
| `voltage` | integer or number | 所提供的電位差，以已宣告的伏特為單位。 |
| `width` | integer or number | 所提供的空間圖形或已算繪行框的水平寬度，以已宣告的座標單位表示。 |
| `workstreams` | array | 各有識別碼的平行工作，附有所提供的時程，依序在各地點進行。 |
| `xLower` | integer | 所提供的雙軸規則區域水平下限。 |
| `xUpper` | integer | 所提供的雙軸規則區域水平上限。 |
| `yearIndex` | integer | 自投資日起算的年次，從 1 起算。 |
| `yLower` | integer | 所提供的雙軸規則區域垂直下限。 |
| `yUpper` | integer | 所提供的雙軸規則區域垂直上限。 |
| `zIndex` | integer | 所提供的已定位方框在父層堆疊情境中的 CSS 堆疊層級，為非 auto 的整數值。 |
| `treadDepth` | integer or number | 所提供的已宣告梯段中每一階踏面的水平進深。 |
| `top` | integer or number | 所提供的距來源上邊界向內縮排的距離，以已宣告的座標單位表示。 |
| `waypoints` | array | 所提供的具識別碼空間座標，或依已宣告的路線規格排序、確切指向這些座標的參照。 |
| `xAxis` | object | 水平軸。 |
| `xReversed` | boolean | 水平軸的數值向左遞增，如經典的成長率與市占率矩陣，資料及其意義維持不變。 |
| `xSplit` | number | 分隔線與水平軸的交點位置，以該軸本身的數值表示。 |
| `y` | integer or number or string | 垂直軸上的位置或位移分量，以具名等級表示，依比例繪製時則以數值表示。 |
| `yAxis` | object | 垂直軸。 |
| `zones` | array | 所提供的具名範圍，在數值刻度上以底色標示。 |
| `zone` | object | 所提供的數值刻度上唯一不過低也不過高的適當範圍，包含其標籤及 `start` 和 `end` 邊界。 |
| `ySplit` | number | 分隔線與垂直軸的交點位置，以該軸本身的數值表示。 |
| `lowerQuartile` | number | 所提供的分布第 25 百分位數。 |
| `median` | number | 所提供的分布中位數。 |
| `upperQuartile` | number | 所提供的分布第 75 百分位數。 |
| `upperMultiple` | number | 所提供的里程碑估計範圍最高值，以最終值或參考值的倍數表示。 |
| `lowerMultiple` | number | 所提供的里程碑估計範圍最低值，以最終值或參考值的倍數表示。 |
| `estimateMultiple` | number | 所提供的里程碑估計值，以最終值或參考值的倍數表示。 |
| `conditions` | array | 依序排列的布林條件名稱。 |
| `rules` | array | 互不重疊的決策情況，各自包含判斷條件及所提供的動作。 |
| `tests` | array | 依序為每個布林條件指定一項要求，可為是、否或不限。 |
| `sources` | array | 依序排列的實測流量來源名稱。 |
| `destinations` | array | 依序排列的實測流量目的地名稱。 |
| `year` | string | 項目的年份。 |
| `roles` | array | RACI 矩陣中具名的職責角色。 |
| `assignments` | array | 依宣告的角色順序提供的職責代碼字母，或指派給特定輸入位元組合的布林輸出值。 |
| `operator` | string | 提供的單一運算，可以是布林邏輯閘，也可以是驅動因素樹的節點結合各驅動因素的方式（乘、加、減、除，葉節點則無運算）。 |
| `outputLabel` | string | 布林邏輯閘運算所得輸出的名稱。 |
| `axes` | array | 依序排列的數值維度及提供的各維度刻度。 |
| `driving` | array | 提供的各項推動所述變革的力量。 |
| `restraining` | array | 提供的各項阻礙所述變革的力量。 |
| `drivingLabel` | string | 標示推動所述變革的力量所在一側的標題。 |
| `restrainingLabel` | string | 標示阻礙所述變革的力量所在一側的標題。 |
| `strength` | integer | 依宣告的順序尺度提供的力量或關係強度，以整數表示。 |
| `strengthLevels` | array | 提供的各強度等級名稱，由最弱至最強排列。 |
| `placed` | boolean | 提供的整體構成部分是否已就位而未缺漏。 |
| `placedLabel` | string | 圖例中顯示的構成部分已就位狀態名稱。 |
| `missingLabel` | string | 圖例中顯示的構成部分缺漏狀態名稱。 |
| `placedCount` | integer | 提供的群組中已就位的項目數，以整數表示。 |
| `missingCount` | integer | 提供的群組中仍缺漏的項目數，以整數表示。 |
| `missed` | integer | 提供的群組中未趕上截止時間的項目數，以整數表示。 |
| `missedLabel` | string | 未趕上截止時間的項目狀態名稱，例如「錯過時機」。 |
| `shipped` | integer | 提供的群組中趕上截止時間的項目數，以整數表示。 |
| `shippedLabel` | string | 趕上截止時間的項目狀態名稱，例如「已納入本次發布版本」。 |
| `doneLabel` | string | 圖例中顯示的步驟已完成狀態名稱。 |
| `pendingLabel` | string | 圖例中顯示的步驟尚未完成狀態名稱。 |
| `currentMember` | string | 提供的輪值成員中，目前輪值者的確切名稱。 |
| `availableLabel` | string | 圖例中顯示的成員可輪值狀態名稱。 |
| `awayLabel` | string | 圖例中顯示的成員輪值時缺席的狀態名稱。 |
| `threat` | string | 提供的危害，會依序遭遇多道防線。 |
| `loss` | string | 提供的危害突破所有防線後造成的損害。 |
| `lostLabel` | string | 集中列出漏斗各階段之間流失單位的標題，例如「已篩除」或「未錄取」。 |
| `lossAmount` | number | 提供的單一事件所涉及的金錢損失或其他可比擬的損失。 |
| `hazard` | object | 提供的領結分析中可能造成損害的來源。 |
| `topEvent` | object | 提供的危害失控事件，與其最終後果有別。 |
| `consequences` | array | 提供的失控事件可能導致的各種結果。 |
| `barriers` | array | 提供的預防或復原控制措施，各自指派給特定的致因或後果路徑。 |
| `path` | string | 防護屏障所屬致因或後果路徑的確切識別碼。 |
| `times` | array | 提供的時間邊界，須嚴格遞增。每對相鄰邊界界定一個訊號觀測區間。 |
| `trajectories` | array | 提供的各群體依序經過所有具名階段的完整路徑，保留整條路徑上各節點的確切成員歸屬與數量。 |
| `vectors` | array | 提供的同一物理量的具名笛卡兒座標分量，保留正負號，並採用同一歐幾里得尺度繪製。 |
| `flows` | array | 提供的各累積存量與明確指定的模型邊界之間的物質移轉，每項移轉均以其流率閥識別。 |
| `polarity` | string | 提供的正向或負向因果影響。在其他影響維持不變時，來源變動會使目標沿相同或相反方向變動。 |
| `windowSize` | integer | 提供的回溯計算所涵蓋的連續觀測值數量。 |
| `window` | string | 提供的對等成員間交流量測所共用的觀測範圍或時間窗。 |
| `windowDays` | integer | 提供的目標或額度適用的時間窗長度，以整數天表示。 |
| `terminals` | array | 提供的電阻網路具名電氣端點。 |
| `triangles` | array | 提供的三角形網格成員組成，每個三角形均包含三個確切的節點參照。 |
| `resistors` | array | 提供的具識別碼且電阻值為正的元件，以及為各元件宣告的受支援網路角色。 |
| `focalLength` | integer or number | 提供的焦距或投影平面距離，採用宣告的理想光學模型與共用空間單位。 |
| `objectDistance` | number | 提供的物體至理想薄透鏡光學平面的距離。 |
| `objectHeight` | number | 提供的物體高出光軸的高度，以透鏡模型的共用空間單位表示。 |
| `exons` | array | 提供的基因組外顯子區間，或轉錄本依確切順序對這些區間的參照。 |
| `transcripts` | array | 提供的完整轉錄本異構型，明確指定各自所含的外顯子及其確切順序。 |
| `strand` | string | 依明確宣告的座標慣例提供的基因組轉錄方向，為正向或負向。 |
| `pressure` | integer or number | 提供的熱力學狀態壓力。 |
| `pressureUnit` | string | 宣告的確切狀態壓力單位。 |
| `volume` | integer or number | 提供的實際體積。 |
| `volumeUnit` | string | 宣告的確切體積單位。 |
| `compressionRatio` | integer or number | 提供的氣體壓縮前初始體積與壓縮後最終體積之比。 |
| `heatPressureRatio` | integer or number | 提供的所宣告定容加熱過程前後的壓力比。 |
| `policies` | array | 提供的各個替代流程政策片段。 |
| `activity` | object | 提供的單一執行中工作。 |
| `completion` | object | 提供的正常後續工作。 |
| `handler` | object | 提供的條件式事件處理工作。 |
| `cancelActivity` | boolean | 宣告的附加事件是否會終止其所附加的活動。 |
| `pallet` | object | 提供的矩形可用支撐底面範圍。 |
| `cartons` | array | 提供的具識別碼且以單層排列的矩形包裝件，包含原始尺寸、平面放置位置與朝向。 |
| `parameter` | number | 提供的所宣告曲線建構方式的無因次參數。 |
| `samplingRate` | integer or number | 提供的每單位時間等間隔取樣的樣本數。 |
| `frequency` | integer or number | 提供的每單位時間週期數。 |
| `signals` | array | 提供的具識別碼的解析訊號模型。 |
| `density` | integer or number | 提供的所宣告均質材料每單位體積的質量。 |
| `densityUnit` | string | 宣告的確切單位體積質量單位。 |
| `baseline` | integer or number | 提供的所宣告立體視覺模型中相機光心之間的距離。 |
| `backlog` | object | 提供的項目通過瓶頸前等候的階段，包含階段標籤及以整數表示的等候項目數。 |
| `constraint` | object | 提供的佇列所通過的瓶頸，包含瓶頸標籤及每一宣告時間單位的處理容量。 |
| `passed` | object | 提供的項目通過瓶頸後抵達的階段，包含階段標籤及以整數表示的已通過項目數。 |
| `closed` | boolean | 提供的通道目前是否完全不通，因此沒有流率。 |
| `tubes` | array | 同一支架上的各個容器，各自依提供的數值及其目標值填充至相應高度。 |
| `concluded` | boolean | 提供的試驗或計畫是否已結束，未繼續進行。 |
| `concludedLabel` | string | 依請求用語指定的已結束狀態名稱，有任何項目已結束時提供。 |
| `controls` | array | 共同支撐同一對象的具名防護措施，各自標明是否完好或已切斷。 |

## 選項

| 名稱 | 型別 | 含義 |
| --- | --- | --- |
| `accent` | color | 單一強調色，由佈景主題填入。 |
| `accents` | colors | 每側或每個數列各有一種強調色，由佈景主題填入。 |
| `alignment` | choice | 共用的文字對齊方式。 |
| `avatarShape` | choice | 共用的頭像形狀。 |
| `borderWeight` | choice | 共用的卡片框線粗細。 |
| `cardFill` | choice | 共用的卡片填色。 |
| `cardShape` | choice | 共用的卡片圓角半徑。 |
| `colors` | choice | 共用的配色方式，使用單一強調色或各項目各用一種顏色。 |
| `columns` | number | 共用的格線欄數。 |
| `finish` | choice | 共用的材質。 |
| `iconPaint` | choice | 共用的圖示填色。 |
| `iconShape` | choice | 共用的圖示徽章形狀。 |
| `iconShell` | boolean | 共用的圖示徽章外圍白色底板。 |
| `iconSize` | choice | 共用的圖示徽章大小。 |
| `lineStyle` | choice | 共用的連接線虛線樣式。 |
| `lineWeight` | choice | 共用的線條粗細。 |
| `markerKind` | choice | 共用的里程碑標記。 |
| `markerSize` | choice | 共用的里程碑標記大小。 |
| `palette` | colors | 共用的樣式調色盤。 |
| `shadow` | choice | 共用的卡片陰影。 |
| `spacing` | choice | 共用的間距。 |
| `totals` | boolean | 是否顯示計算得出的總計。 |
| `typography` | choice | 共用的字級比例。 |
