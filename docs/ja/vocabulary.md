# 項目名とオプション

[日本語ガイド](../ja.md) · [開発ガイド](./contributing.md) · [English](../vocabulary.md)

テンプレートのスキーマで使う共通の名前、型、意味をまとめました。同じ概念にはどのテンプレートでも同じ名前を使います。検証コマンド `npm run check -- <id>` は[英語版の表](../vocabulary.md)を読み込み、未登録の名前、定義と異なる型、ラベルと既定値以外の共通オプションの変更を検出します。JSON では表の名前をそのまま使ってください。

## 命名規則

- 一つの名前は一つの意味を表します。意味が同じでデータの形式だけが違う場合に限り、複数の型を許容します。例えば `value` は、目盛りに合わせて描くときは数値、入力どおりに表示するときは文字列です。
- 名前を追加する前に、同じ概念を表す名前がすでにあるかどうか確認します。該当するものがなければ、その名前を必要とするテンプレートと同時に名前、型、意味を追加します。
- 見出しには用途に合った名前を使います。
  - `title` はカード、ブロック、図全体の見出しです。
  - `name` は人、プラン、選択肢、セット、レーン、グループなど、単独で識別できる対象の固有名です。
  - `label` はノード、辺、棒、扇形、イベント、統計値、軸など、カード以外の要素に付ける短い文字列です。
- 補足の文章は長さにかかわらず `description` とします。文章の長さは文字数の上限と記入指示で定めます。項目の下に並べる短い補足のリストには `points` を使います。
- 標準例の題材よりも、図の中での役割に合わせて命名します。例えば、例に出てくる `audiences`、`channel` に固有の名前を付けずに、構造を表す `branches`、`tag` を使います。特定のフレームワークの構成要素や、推奨する表現と避ける表現の対比など、図の主題が決まっている場合に限り、その主題に固有の名前を使えます。
- 集合には中身の複数形（`steps`、`nodes`、`stages`）を使います。対になる項目には `pros` と `cons`、`dos` と `donts` のようにそれぞれの役割を表す名前を付けます。項目群や列の見出しは `<role>Label`（`prosLabel`、`statusLabel` など）とします。
- 範囲の両端は `start` と `end` です。辺の両端は `from` と `to` で表し、ノードの `id` を指定します。
- 決まった選択肢の中から選ぶ種類は `kind`、意味を示す色は `tone` とします。状態を文字で示すには `status`、その色には `tone` を使います。
- スタイルの共通オプションは `DESIGN_STYLE_OPTIONS`、`LINE_STYLE_OPTIONS`、`TIMELINE_STYLE_OPTIONS`、`GRID_STYLE_OPTIONS`、`PERSON_STYLE_OPTIONS` からそのまま展開します。変更できるのは、その図での用途を説明するラベル（例「子項目のマーカー」）と、構図に合わせた既定値（例として、曲がりくねったロードマップの道筋を破線で示す設定）だけです。共通の定義に含まれないオプションも末尾の表に記載しています。

## コンテンツの項目

| 名前 | 型 | 意味 |
| --- | --- | --- |
| `ab` | string | 1 番目と 2 番目の集合が重なる部分のラベル。 |
| `aboveLabel` | string | 指定した基準線より上にある記号の意味を示す凡例。「赤字」など。 |
| `absoluteColumn` | boolean | 数式をコピーするときに指定した列の位置を固定するかどうか。 |
| `absoluteRow` | boolean | 数式をコピーするときに指定した行の位置を固定するかどうか。 |
| `acceptanceNumber` | integer | 指定した抜取検査の合格判定基準で許容される不良数の上限。 |
| `ac` | string | 1 番目と 3 番目の集合が重なる部分のラベル。 |
| `accessSide` | string | 壁の向きに合わせた機器の設置面のうち、保守領域の起点となる辺。 |
| `accurateWithin` | number | グループの平均着弾点が正確とみなされる、中心からの距離の上限。共通の単位で指定する。 |
| `acquisitionCost` | number | コホートの獲得に要した費用。その後の限界利益と同じ基準で算出する。 |
| `active` | array | グループ内で進行中の各項目の規模。着手順に並べ、項目ごとに一つの記号で表す。 |
| `activeCount` | integer | グループ内で使用中の台数。`capacity` 以下の整数で指定する。 |
| `actualCost` | number | 報告日までに発生した支出の累計。 |
| `actualCount` | integer | 計画と同じ基準で測った実績数量。整数で表す。 |
| `added` | integer | 1 期間に対象範囲に追加した作業量。整数で指定し、同じ期間に完了した作業量と対比する。 |
| `adoptionPercent` | number | 対象の利用者またはアカウントのうち、機能を使っている割合。1 は 1% を表し、省略は機能がまだ利用できないことを示す。 |
| `actualMass` | number | 小包や梱包した荷物の実測質量。 |
| `ad` | string | 1 番目と 4 番目の集合が重なる部分のラベル。 |
| `accounts` | array | 対象となる一連の転記すべてで使用する、識別子付きの元帳勘定の一覧。 |
| `accountId` | string | 転記先として指定した元帳勘定を正確に参照する ID。 |
| `action` | string | ジャーニーの各段階でその人が取る行動。 |
| `actors` | array | コンテキスト図でシステムを利用する人やクライアント。 |
| `adapterVersion` | string | 同時に利用できる組み合わせに含まれるアダプターのバージョンへの正確な参照。 |
| `adapterVersions` | array | アダプターのバージョン軸に表示するすべてのラベル。 |
| `addressableCount` | integer | 指定した分類に従い、対応可能とされたレコードの件数。 |
| `ageIndex` | integer | 起点を共有するコホート内で、経過期間を 1 から数えた番号。 |
| `ageMonths` | integer | 項目の作成から、または未処理のまま経過した月数。月未満の端数は含めない。 |
| `ages` | array | 進行中の各項目の着手からの経過日数。整数で指定し、リクエスト内の順に項目ごとに一つの記号で表す。 |
| `agents` | array | 資源の選好モデルを明示した、識別子付きの当事者の一覧。 |
| `ageRange` | object | 共通の年齢軸で、満年齢を指定して選んだ区間。 |
| `after` | object or string or number | 変更前後の比較のうち変更後の側、または 1 行分の変更後の値。縮尺に合わせて描く場合は数値を使う。 |
| `afterLabel` | string | 変更前後の比較図で、変更後を表す凡例の名前。 |
| `aisle` | integer | 1 から順に番号を振った保管用通路の番号。 |
| `aisleClearance` | integer | 閉じた引き出しの前面から空き寸法の基準面までを、引き出す方向に沿って測った距離。 |
| `aisles` | integer | 平行に並ぶ保管用通路の本数。 |
| `aisleSpacing` | number | 隣接する通路の中心線間の距離（メートル）。 |
| `alignedLabel` | string | 記号がそろっているときの意味を示す凡例。「整列済み」など、リクエストの言語で示す。 |
| `aliveThrough` | integer | 没年を指定しない場合に、その人の生存が確認できた最後の年。 |
| `allocations` | array | 資源全体を分割して各当事者や施策群に割り当てた、識別子付きの持ち分。 |
| `alternatePath` | array | 始点と終点が共通の代替経路上にある、正確な通過地点の順序付きリスト。 |
| `alternatives` | array | 指定した文法規則に含まれる排他的な選択肢。各選択肢は記号への正確な参照を順に並べたもの。 |
| `angleUnit` | string | 角度を表す量の単位。 |
| `annualDemand` | number | 1 年間に消費する見込みの在庫数量。 |
| `answer` | string | 決定木のノードに入る辺に付ける回答。 |
| `answerSeconds` | number | 問い合わせに応答するまでの待ち時間の目標上限（秒）。 |
| `appliedLoads` | array | 指定した静力学モデルに作用する荷重の一覧。正確な作用位置または作用範囲を含む。 |
| `area` | number | フロアまたは区画の面積。共通の空間単位で指定する。 |
| `arrival` | integer or number | レコードが到着した時点を共通の時間軸上の値で表したもの。 |
| `arrivalRate` | integer or number | 待ち行列モデルで、指定した時間単位あたりに到着する仕事の量。 |
| `arrivals` | array | あるレーンの各レコードの到着時刻。同じ日の共通の時刻基準を使う。 |
| `aspect` | string | 変更前後を比較する表の各行で取り上げる観点。 |
| `artboard` | object | 指定した平面上で図版を配置する領域の境界。 |
| `assemblies` | array | 完成品 1 個の組み立てに必要な部分組立品の識別子と個数。 |
| `assemblyId` | string | 指定した組立品または部分組立品への正確な参照。 |
| `assessments` | array | 役割と候補者の組み合わせごとの適格性または準備状況の評価。組み合わせの重複は認めない。 |
| `asset` | object | 元の図版の識別子と幾何学的な寸法。 |
| `assets` | array | 共通の運用期間でポートフォリオに組み入れられる金融資産。 |
| `assignedSeats` | integer | ひとまとまりのデスクのうち、チームに割り当てた席数。 |
| `asOf` | string | 状況を記録した時刻。24 時間制の `HH:MM` 形式で指定する。 |
| `attributes` | array | 選択肢を比較する際の属性。 |
| `atoms` | array | 指定した有限のルイス構造モデルに含まれる、識別子付きの原子。 |
| `atRiskLabel` | string | 壊れやすい部品に支えられているため危険と判定した部分を示す凡例。「一緒に落下」など。 |
| `atRiskTimes` | array | 生存曲線の時間軸に目盛りを付け、算出したリスク集合の人数を表にする時点の一覧。0 から始め、前の値より必ず大きい値を並べる。 |
| `audience` | string | 計画や図に示したサービスの対象者。 |
| `averageAssets` | number | 報告期間中の平均総資産。 |
| `averageEquity` | number | 純利益と同じ持分基準で算出した報告期間中の平均自己資本。 |
| `axis` | object | スペクトルを表す 1 本の軸。軸名と低い側、高い側の両端を指定する。 |
| `averageLabel` | string | 計算した平均値を示す行または記号の見出し。 |
| `backLabel` | string | 2 列を前後に配置する図で、意図的に先送りした項目を置く後列の名前。「後回し」など。 |
| `backstage` | string | ジャーニーの各段階で行う、顧客からは見えないサービス業務。 |
| `ballots` | array | 順位の付け方が異なる投票パターンと、各パターンの票数。 |
| `bands` | array | 従量課金の対象となる使用量の区分。 |
| `bandwidth` | number or integer | 指定した密度モデルで、平滑化の対象とする範囲の半幅。観測値の軸と同じ単位で指定する。 |
| `bankTransactions` | array | 銀行取引明細の各行。照合グループが判明している場合はその情報も含める。 |
| `bars` | array | 横棒グラフまたは縦棒グラフの各棒。 |
| `base` | number | 感度分析で変動幅を測る基準となるケースの結果。 |
| `baseCharge` | integer | 使用量に応じた段階別の料金を加える前に発生する固定料金。 |
| `baseLabel` | string | 感度分析の基準となるケースの見出し。「基本ケース」など。 |
| `baselineCount` | integer | 工程の管理限界の基準値を推定するために使う初期の測定回数。 |
| `basket` | string | 記録された購入に対応する買い物かごを一意に示す識別子。 |
| `baskets` | array | 同時に購入した商品をまとめた、名前付きの買い物かごまたはレシート。 |
| `bay` | integer | 手前の横通路から 1 を起点に順に数えたピッキング位置。 |
| `bays` | integer | 一列の作業台や通路に沿って繰り返し並ぶ作業場所または保管場所の数。 |
| `baySpacing` | number | 隣り合うピッキング位置の間隔（メートル）。 |
| `benefit` | integer | 選択したプロジェクトに由来する便益。他のプロジェクトと合算できる整数で表す。 |
| `benefitUnit` | string | 各プロジェクトの便益を合算するための共通単位。 |
| `better` | string | 指標の値が大きいほどよいか（`higher`）、小さいほどよいか（`lower`）を指定する。 |
| `ball` | object | フィールド上の位置を記録した時点で、ゴール方向の判定に使うボールの基準位置。 |
| `basis` | string | グラフの値を数量で示すか、全体に対する割合（%）で示すかの指定。 |
| `bearing` | integer | 北と東を基準とする平面で、風が吹いてくる方角を北から時計回りに測った角度（度）。無風の場合は `null` を明示する。 |
| `bids` | array | 配分用の注文簿に記録した、識別子、価格、数量を持つ注文。 |
| `billedQuantity` | integer | 照合した請求明細に記載された請求数量。整数で指定する。 |
| `billedUnitPrice` | number | 照合した請求明細に記載された 1 単位あたりの請求額。 |
| `bleed` | number | 仕上がりの裁ち位置から四辺それぞれの外側に図版を延ばす塗り足し幅。 |
| `bonds` | array | 指定した有限モデルで特定の原子同士を結ぶ、識別子付きの化学結合。 |
| `boats` | array | 係留した船として描く項目。指定した基準水位に対する各船の位置を、個別の値で表す。 |
| `both` | integer | 2 集合の状態を記録した時点で、両方に属している要素の数。 |
| `backgroundTint` | integer or number | 指定した印刷用色材 1 色の背景部分の網点濃度。 |
| `bc` | string | 2 番目と 3 番目の集合が重なる部分のラベル。 |
| `before` | object or string or number | 変更前後の比較のうち変更前の側、または 1 行分の変更前の値。縮尺に合わせて描く場合は数値を使う。 |
| `beforeLabel` | string | 変更前後の比較図で、変更前を表す凡例の名前。 |
| `belowLabel` | string | 指定した基準線上またはそれより下の記号の意味を示す凡例。「この価格なら黒字」など。 |
| `bestFor` | string | その選択肢が適している状況。 |
| `billingMode` | string | 使用量の各区分に料金を適用する方式。 |
| `birthAssignment` | string | 出生時に割り当てられた性別の明示的な記録。割り当てがなかったという記録も含む。 |
| `birthYear` | integer | 生まれた年を西暦で指定した値。 |
| `bins` | array | 数値の区間と各区間の観測数。 |
| `binWidth` | integer | 等間隔で階級分けした分布における各区間の幅。 |
| `booked` | number | 報告対象の通貨と期間を基準とした成約済みの受注額。 |
| `bottomHeight` | integer | 縦型ディスプレイの下端の高さ。 |
| `breakdown` | array | 全体を構成する一部分をさらに分解した内訳。各要素の合計はその部分の値と完全に一致する。 |
| `breakdownOf` | string | 内訳を示す対象となる部分の正確なラベル。 |
| `breakers` | array | 分電盤の回路を番号順に並べたもの。回路ごとの容量と負荷、遮断器が作動したかどうかを指定する。 |
| `bits` | string | 宣言したブール変数の順に並べた入力ビットの正確な組み合わせ。 |
| `block` | string | 項目を記入するキャンバス上の固定ブロック。 |
| `blockers` | array | 一つの障壁を構成する複数の障害。各障害を壁の 1 段として、下から順に積み上げる。 |
| `blockersLabel` | string | 複数の障害からなる障壁の名前。障害の上に見出しとして表示する。 |
| `blocks` | array | ラベル付きで要点を格納するキャンバスの各ブロック、または特定のフレームワークの固定要素。 |
| `boardSize` | integer | 盤面全体の各軸に沿って並ぶ交点の数。 |
| `borderWidth` | integer or number | 元の図版の枠線の太さ。指定した座標系の単位を使う。 |
| `bottomLeft` | string | 左下の象限のラベル。 |
| `bottomRight` | string | 右下の象限のラベル。 |
| `bottom` | integer or number | 元の図版の下端から内側に取る余白。指定した座標系の単位を使う。 |
| `boundary` | object | 他のすべてのグループを内包する最も外側のグループ。 |
| `boxes` | array | 配置済みの不透明なボックスが占める各領域。元の重ね合わせコンテキストの正確な親子関係と重なり順を含む。 |
| `branches` | array | 中心のテーマから分かれる枝。 |
| `branchLabel` | string | 枝の名前の上に表示する見出し。 |
| `budget` | integer or number | ひとまとまりの品目、適用対象のオファー、または支出予定台帳の支出上限。指定した金額単位で表す。 |
| `buffers` | array | 安全のための各緩衝枠。残りの余裕と、それを圧迫するリスク量を共通の単位で表す。 |
| `buffer` | integer | 計画や段階的な展開で不測の事態に備えて確保した予備量。整数で表す。 |
| `bufferUsed` | integer | 確認時点までに取り崩した予備量。整数で表す。 |
| `buckets` | array | 上限付きの各段階。一つの金額を優先順位どおりに各段階の上限まで充当し、余りだけを次の段階に回す。 |
| `cabinetDepth` | integer | 引き出しの移動軸に沿って、収納棚の背面から閉じた状態の前面までを測った長さ。 |
| `calendars` | array | 識別子付きの各日程表。通常、日数に算入する曜日を明示する。 |
| `callouts` | array | 対象の各部を指し示すラベル。 |
| `candidateLabel` | string | 候補を並べる列の見出し。 |
| `candidates` | array | 採点や順位付けによって決定する際の選択肢。 |
| `candidateStarts` | array | 比較対象となる、移動可能なタスクの開始位置 2 か所。それぞれに名前を付ける。 |
| `capitalCall` | number | 指定期間中に投資家がファンドに払い込んだ出資金。 |
| `cards` | array | カード形式のレイアウトに配置する各カード。 |
| `capacity` | integer or number | 利用可能な資源量。確約済みの使用量と同じ基準で明示する。 |
| `capacityLabel` | string | 明示した利用可能な資源量を表す見出し。 |
| `cars` | array | 名前を付けたエレベーターのかごまたはかごのグループと、それぞれが停止する階の正確な一覧。 |
| `cartonLength` | number | パレットの長さ方向に沿って測った段ボール箱の底面の長さ。 |
| `cartonWidth` | number | パレットの幅方向に沿って測った段ボール箱の底面の幅。 |
| `cashFlows` | array | 設備投資などのプロジェクトに帰属する、日付付きの入金額または支払額。 |
| `cashReceived` | number | 指定した契約または決済台帳全体について、期間内に実際に回収した現金の額。 |
| `caught` | integer | 安全網、管理策、方針によって食い止めた件数。すり抜けた件数と並べて整数で示す。 |
| `ceiling` | number | 飽和するチャネルのモデルで反応量が近づく上限。 |
| `censored` | integer | 指定した経過時点で、イベントが確認されないまま観察が終了した対象者の数。 |
| `centerSeats` | integer | 1 列の中央ブロックにある座席数。 |
| `challenges` | array | 個々の根拠に対応付けた反論と、それぞれへの回答。 |
| `changeLabel` | string | 前の期間との差を計算して表示する欄の見出し。「7 月比」など。 |
| `channels` | array | 名前付きの各メディアチャネル。支出額と反応モデルのパラメーターを含む。 |
| `cheap` | number | ある価格を安いと感じる回答者の割合。安すぎると感じる回答者も含む。 |
| `checkpoints` | array | 復旧用のコピー、日付付きの状況記録や予測対象期間など、記録された確認時点。 |
| `choice` | string | 結果が属する意思決定上の選択肢。 |
| `choices` | array | 指定した各次元に属するカテゴリー別の選択肢。次元は名前で正確に参照する。 |
| `claim` | string | 議論の構造を示す図で検討する中心的な命題。 |
| `claims` | array | 事象ごとに共通の規則で評価する、互いに独立した損失事例。 |
| `classes` | array | 名前と額面金額を持つ各券種。 |
| `clientVersion` | string | 同時に利用できる組み合わせに含まれるクライアントのバージョンへの正確な参照。 |
| `clientVersions` | array | クライアントのバージョン軸に表示するすべてのラベル。 |
| `cliffMonths` | integer | 初めて権利が確定するまでに必要な勤続月数。 |
| `closePrice` | number | 観測した 1 取引時間帯の終値。 |
| `closures` | array | 通常予定されている作業を休止する例外日。 |
| `cohort` | string | 観測値が属するコホートの正確な指定。 |
| `color` | string | 断面図に示す実物の素材や原料の色。6 桁の 16 進カラーコードで表す。 |
| `combinations` | array | カテゴリーの各次元から選択肢をちょうど一つずつ選んで作った、名前付きの組み合わせ。 |
| `completed` | integer | 1 期間に完了した作業量。整数で指定し、未完了の作業量から差し引く。 |
| `commissionPercent` | number | ある段階に算入された受注額に対して、その段階で適用する販売手数料率（%）。 |
| `commitments` | array | 計画上必要となる資源量の一覧。利用可能な量を使い切らない場合も、超える場合もある。 |
| `compartments` | array | 一つの容器を等しい固定サイズに分けた各区画。指定順に並べ、区画ごとの量を数えられる単位で描く。 |
| `capInsets` | object | 元の座標系で指定した内側への余白。四隅の固定領域と、各軸の中央に一つずつある伸縮領域を定める。 |
| `categories` | array | グラフのカテゴリー軸に沿って並べるラベル、または分類した原因の枝。表示順に指定する。 |
| `category` | string | カードの見出し上に添えるカテゴリー名、または集計した原因が属するカテゴリーへの正確な参照。 |
| `cells` | array | グリッドの各セル。`row` と `column` で配置を指定する。 |
| `children` | array | 子要素の所属関係を元の順序で並べたもの。 |
| `chromosomes` | array | 染色体の一組全体を例示する図で、セントロメアを持つ相同染色体ごとの識別子付きレコード。 |
| `clauses` | array | トークンの文法規則を指定順に並べたもの。各規則の選択肢となる列と出現回数の上下限を保持する。 |
| `classLabels` | object | 分類図であらかじめ定義したクラス名の訳。指定する場合は全クラス分を用意する。 |
| `cliffLabel` | string | 秩序のある状態から無秩序な状態に突然崩れ得る境界の見出し。「油断の崖」など。 |
| `causes` | array | 特性要因分析の各原因。カテゴリーごとにまとめるか、制御を失う事象に至る正確な経路を示す。 |
| `center` | string | リング、重なり部分、または変更案のパネルの中央に配置するラベル。 |
| `cd` | string | 3 番目と 4 番目の集合が重なる部分のラベル。 |
| `centerLabel` | string | `center` が何を示すかを表す見出し。「共通の目標」など。 |
| `championLabel` | string | 勝ち抜き式のトーナメントで総合優勝者に付ける見出し。「優勝」など。 |
| `change` | string | 指定した指標の変化。入力どおりに表示する。 |
| `changeovers` | array | ある稼働状態から別の稼働状態に切り替える段取り時間。移行元と移行先の順序を区別して指定する。 |
| `changes` | array | 変更前と変更後を対比する各行。 |
| `attacks` | array | 音を鳴らし始める順序と各音の長さ。長さは指定した拍の単位で表す。 |
| `barres` | array | 同じフレットで 1 本の指を使って複数の弦を押さえる範囲。対象の弦を正確に指定する。 |
| `baseId` | string | 多面体を折り畳む向きの基準とする元の面の正確な識別子。 |
| `characteristics` | array | 相互の関係と 2 項目ずつの相関を表示する技術特性の一覧。 |
| `characteristicId` | string | 指定した技術特性への正確な参照。 |
| `characteristicIds` | array | 相関を示す順序のない一対の技術特性への正確な参照。 |
| `check` | object | 再試行の流れで繰り返し戻る判定箇所。 |
| `checked` | boolean | タスクを完了したかどうか。 |
| `chasm` | string | 普及曲線で初期採用者と前期多数派の間にある隔たりについての注記。 |
| `chip` | string | 手順に添える小さなバッジの短い文言。 |
| `chipKind` | string | 手順のバッジに入る内容の種類。 |
| `code` | string | 記号に付ける英字または数字 1 文字のコード。`codes` 内の項目を指す。 |
| `codes` | array | コードを使うグリッドの凡例。各コードとその意味を対応付ける。 |
| `cohorts` | array | 同じ時期に開始した集団。各集団の開始時の人数と、その後の各期間に残った人数を含む。 |
| `colorants` | array | 指定した色分解モデルで使う印刷インキの全成分。各成分に識別子を付ける。 |
| `column` | integer or string | セルの列。仕様に応じて 0 から始まる番号、または指定済みの列の正確な識別子を使う。 |
| `committed` | number | 受注が確実と見込まれる追加の商談額。受注済みの案件は含めない。 |
| `comparisonLabel` | string | 比較対象として指定したグループまたは系列の正確な表示名。 |
| `comparisonValue` | number | 同じ時点に同じ観測基準で測った比較対象の値。 |
| `componentUses` | array | 識別子付きの部分組立品について、1 個あたりに使う部品の数量。 |
| `containers` | array | 識別子付きの各コンテナ。積み付け段、積み列、荷揚げ先を含む。 |
| `contracts` | array | 通知日と更新日を持つ、名前付きの商取引契約。 |
| `contribution` | number | 売上高から変動費を差し引いた製品の限界利益。売上高と同じ通貨単位で表す。 |
| `controlCount` | integer | 実験の対照群で観測した対象者の総数。 |
| `controlSuccesses` | integer | 対照群で観測したコンバージョン数。 |
| `coreRadius` | number | 巻き取った材料の内側にある芯の外半径。 |
| `correlation` | number | 指定した二つの資産の収益率の相関係数。 |
| `cost` | integer or number | 分割できないプロジェクトに必要な投資額、または比較できる条件にそろえた提案の総額。 |
| `costCells` | array | 明示したシナリオと選択肢のすべての組み合わせについて、観測した費用を並べたもの。 |
| `courses` | array | 切り出した範囲にある編み目の横列（コース）を、識別子を付けて指定順に並べたもの。 |
| `columnAxis` | string | 列方向の軸のラベル。 |
| `columns` | array | 表またはグリッドの各列。 |
| `components` | array | 一つの組立品の構成部品、または一つの層の中に列挙する構成要素。 |
| `coefficients` | array | 名前を付けた変数 X と Y にそれぞれ正確に対応する、順序付きの一次係数。 |
| `conclusion` | object | 指定したノードの一部から導いた結論。ラベルと、ループをたどる順に並べた構成ノードを含む。 |
| `constraints` | array | 連続した実行可能領域を定める、名前付きの一次不等式。 |
| `contours` | array | 明示した空間モデルにおける対象の閉じた輪郭。各輪郭に識別子を付ける。 |
| `cons` | array | 反対意見や不利な点の一覧。 |
| `consLabel` | string | 反対意見や不利な点の一覧の見出し。 |
| `consumers` | array | ハブから情報を読み取るノード。 |
| `contenderLabel` | string | 限られた枠を争う対象の見出し。「候補者」「SKU」など。 |
| `contenders` | array | `capacity` で定めた数の枠を争う対象の正確な名前。リクエストで枠を割り当てた対象を先に並べる。 |
| `continuation` | array | 再試行の判定に合格した後の手順。 |
| `condition` | string | 各人の観察結果を凡例で区別して示す表現型。 |
| `consultandId` | string | 相談を希望している人として指定した人物への正確な参照。 |
| `count` | integer | 区間、コホート、カテゴリーの組み合わせ、または経路全体に含まれる観測数や構成員数。このほか、全体を 100 とする構成図の単位数、ペトリネットのプレースに明示したトークン数、ルイス構造の結合で共有する電子対の数、または指定の操作で連続して消費もしくは出力する記号の数を表す。 |
| `countLabel` | string | 指定した件数や人数の見出し。コホートの各行に添える開始時の人数など。 |
| `counts` | array | 分布を幅の等しい連続した区間に分けたときの各区間の観測数。 |
| `cutoff` | integer | 指定した発送の対象に含める最も遅い時点。経過時間で表す。 |
| `days` | number | 現在の状態になってからの経過日数。 |
| `deadline` | integer | 指定したモデルで必要な全タスクを完了する期限。開始からの経過時間で表す。 |
| `deals` | array | 同じ手数料計算期間に計上された成約済みの売上を時系列に並べたもの。 |
| `defectPercentages` | array | 固定の抜取検査規則に対して指定する母集団の不良率。0～100 の百分率で表す。 |
| `deliverySite` | object | 荷物の最終配送先の座標とラベル。 |
| `demand` | integer | 対象期間中に見込まれる団体枠以外の個人客の需要量（室数）。 |
| `peakDemand` | number | 資源が対応する必要のある予測最大需要。`capacity` と同じ単位で指定する。 |
| `demandLabel` | string | 指定した最大需要の測定対象を示す見出し。「予測ピーク需要」など。 |
| `devices` | array | 設置済みの機器と、ラック内での位置および電気負荷。 |
| `dimensionUnit` | string | 梱包の外寸を表す共通の長さの単位。 |
| `directDistance` | number | 一つの出発地から受け入れ先まで直行する経路の距離。 |
| `dispatches` | array | 出発便の名前と締め切り時刻。各便の時刻は共通の基準で示す。 |
| `displayDistance` | integer | 共通の断面軸に沿って指定するディスプレイの水平位置。 |
| `displayPlane` | object | 視線を示す断面図におけるディスプレイの位置と上下の限界。 |
| `distance` | integer | リテラルとコピーを使う指定の復号モデルで、現在の出力位置から何バイトさかのぼるかを示す値。 |
| `densityModel` | string | 平滑化に使う数学的モデルを明示したもの。観測値や、観測値から推定した母集団の分布とは区別する。 |
| `correlations` | array | 特定の技術特性の組み合わせごとに指定する定性的な相関。 |
| `coverage` | string | 指定した観測値がどこまでそろっているかを明示したもの。必要に応じて初期条件も含む。 |
| `crossings` | array | ひもの交差箇所でどちらを上に通し、どちらを下に通すかを指定する操作。元の順序で並べる。 |
| `crossoverLabel` | string | 計算した運用益が累計入金額に初めて達する期間に付ける説明。「運用益が積立額を上回る」など。 |
| `criteria` | array | 候補や選択肢の評価基準。 |
| `critical` | number | 蓄積した量がこの水準に達すると貯留部が不安定になるというしきい値。蓄積量と同じ尺度で指定する。 |
| `currentLabel` | string | 指定した現在値や評価値の名前。成熟度の凡例で現状を示す記号の名前など。 |
| `currentLevel` | string | 項目の現在の評価段階として指定したレベルの正確な名前。 |
| `currentStage` | string | ジャーニーが到達した段階の正確な見出し。 |
| `currentMarker` | object | 現在のレベルを正確に指定した値と、その位置を示す説明文。 |
| `cta` | string | 料金プランで利用者に次の行動を促す文言。 |
| `cycles` | array | 継続的な改善の各サイクルを時系列に並べたもの。各期間、到達水準、その水準を維持した標準を含む。 |
| `customerNeeds` | array | 顧客の各要望と、明示した相対的な重要度の重み。 |
| `cut` | object | 折り畳みを終えたシートの座標系で、全層を切り抜く範囲を示す多角形。 |
| `dataType` | string | データ項目の型を入力どおりに記したもの。`uuid`、`text`、`timestamp` など。 |
| `date` | string | 出来事の日時を入力どおりに記したもの。 |
| `dateLabel` | string | 日付列の見出し。 |
| `delta` | number | 統計値の変化量。 |
| `deltaUnit` | string | 統計値の変化量を表す単位。 |
| `department` | string | メンバーの所属部署。 |
| `deathYear` | integer | 亡くなった年を西暦で指定した値。 |
| `delay` | string | 遅延が発生した項目の遅れの長さ。「2 週間」など、入力どおりに表示する。 |
| `deceased` | boolean | その人が亡くなっているかどうかの明示的な指定。 |
| `departure` | number | 対応関係が確認できたレコードの出発時点。共通の時間軸上の値で指定する。 |
| `departments` | array | リーダーの配下にある各部署。 |
| `denominators` | array | 番号付きの各分子または各カテゴリーに一対一で対応する総数。 |
| `denominator` | integer | 正確な割合を計算する基準となる総数。`null` を明示した場合は総数が不明であることを示す。 |
| `description` | string | 見出し、名前、ラベルの下に置く補足文。 |
| `depth` | integer or number | 部屋や家具の平面図で、第 2 軸に沿って測った水平方向の奥行き。 |
| `destination` | object | 項目の移動先。現在位置と同じ座標軸の `x` と `y` で指定する。 |
| `detailLabel` | string | 共通の主題について、枝ごとに調整する内容を示す見出し。 |
| `detractorsLabel` | string | ネットプロモータースコアで 0～6 点を付けた「批判者」を表す訳語。 |
| `dimensions` | array | 名前を付けたカテゴリー別の各要因と、それぞれに用意した選択肢。 |
| `direction` | string | 変化や流れの方向。統計値の増加（`up`）、減少（`down`）、横ばい（`unchanged`）、または本流から上向き（`up`）と下向き（`down`）のどちらに分岐するかを示す。 |
| `downLabel` | string | 本流から下向きに分岐する流れの分類名。 |
| `distanceFromStart` | number | 路線の最初の停留所から当該停留所までの道のり。`distanceUnit` の単位を使い、最初の停留所には 0 を指定する。 |
| `distanceUnit` | string | 経路上の各距離に共通して使う単位。 |
| `distribution` | number | 期間内にファンドの投資家に現金で分配した金額。 |
| `doLabel` | string | 推奨する行動の一覧の見出し。 |
| `dontLabel` | string | 避けるべき行動の一覧の見出し。 |
| `dropLabel` | string | 各段階で前段階から失われた割合を計算し、丸めて表示する欄の見出し。「前段階からの離脱率（概数）」など。 |
| `donts` | array | 避けるべきことの一覧。 |
| `dos` | array | 実行すべきことの一覧。 |
| `doors` | array | カウントダウンの番号付きの扉を順番に並べたもの。対応する作業が終わるとその扉を開く。 |
| `dropped` | array | グループ内で脱落した項目や見落とした項目の規模。項目ごとに一つの記号で表す。 |
| `drawerDepth` | integer | 引き出しが直線移動する軸に沿って測った引き出しの長さ。 |
| `drawerHeight` | integer | 引き出しの垂直方向の高さ。 |
| `drawers` | array | 収納棚の引き出しを上から順に並べたもの。カテゴリーごとに 1 段を割り当て、それぞれに整数の個数を指定する。 |
| `drawerTravel` | integer | 引き出しを完全に収納した位置から、指定の位置まで引き出す距離。 |
| `drawerWidth` | integer | 引き出しの移動方向に直交する幅。 |
| `drivingForces` | array | 提案した変更を後押しするものとして明示した定性的な要因。 |
| `drivers` | array | フライホイールの回転を促す要因。 |
| `driverId` | string | 指定した機械式伝動機構で、駆動側の部品を一意に示す識別子。 |
| `driverLength` | integer | 上側にあるドライバーピンの長さ。指定した長さの単位を使う。 |
| `duration` | integer or number | ある活動にかかった時間。共通の単位で指定する。 |
| `durations` | array | 各活動にかかった時間を、対象の活動と同じ順序で並べたもの。 |
| `demandRate` | integer or number | 在庫モデルで指定した時間単位あたりに在庫が消費される量。 |
| `deposit` | number | 複利運用する残高に各期の初めに加える、毎回同額の入金額。 |
| `depositLabel` | string | 複利運用する口座への入金額を示す見出し。「積立額」など。 |
| `depletionLabel` | string | 現在の消費率で残りの容量を使い切る時点を計算して示す見出し。「残り時間が尽きる時点」など。 |
| `durationLabel` | string | 図の所要時間が何を表すかを示す見出し。「段階ごとの平均滞在日数」など。 |
| `durationUnit` | string | 各経過時間について指定した共通の時間単位。 |
| `earliest` | integer | 三点見積もりで、最も早く完了した場合の経過時間。 |
| `earliestDate` | string | 記録された予測期間内で最も早い納品日。 |
| `elapsed` | integer | 一連の区間の先頭からすでに経過した時間。各区間に共通の単位で表す。 |
| `earnedValue` | number | 報告日までに実施した作業の累計予算額（アーンドバリュー）。 |
| `edgeLabel` | string | ノード間を結ぶ線の意味を示す凡例。「連携済み」「共通アカウント」など。 |
| `edges` | array | ノード間のつながり。 |
| `effect` | object | 特性要因分析で説明しようとする問題や結果。 |
| `effectiveDate` | string | 記録された出来事や変更が実際に効力を持った日付。 |
| `effectLabel` | string | 原因ごとの件数を示す特性要因図で、観測された結果に付ける短い名前。 |
| `elements` | array | 集合または重なり部分の要素。 |
| `end` | integer or number or string | 範囲の終端。入力どおりの日付、数値の境界、または枠の位置を示す整数の番号で表す。 |
| `exposure` | number | 安全のために確保した余裕やリスクの上限に対してかかる圧力または需要。比較対象と同じ単位で指定する。 |
| `exposureLabel` | string | リスクにさらされている量が何を表すかを示す見出し。「下振れ時の EBITDA 減少額」など。 |
| `risks` | array | 各リスクと、そのリスク選好度、許容度、負担能力の上限および現在のエクスポージャー。共通の尺度で示す。 |
| `appetite` | number | 組織が積極的に引き受けるリスクの上限。エクスポージャーと同じ尺度で指定する。 |
| `tolerance` | number | リスク選好度を超えて許容できる変動の上限。エクスポージャーと同じ尺度で指定する。 |
| `endLabel` | string | 経路の終点を示す名前。`startLabel` と対になる。 |
| `endMinute` | integer | 定期的な勤務時間帯の終了時刻。現地の午前 0 時からの経過分数で指定する。 |
| `endPercent` | number | 指定した境界の終了値をパーセントポイントで表した値。1 は 1% を表す。 |
| `energyReference` | string | エネルギー座標の原点に用いる共通の基準。 |
| `entries` | array | リスト、時系列、順位表、または名前の付いた順序尺度の各項目。 |
| `entrances` | array | 人が通る並列の各ゲート。現在の待ち人数、集計期間中の通過人数、閉鎖中かどうかを含む。 |
| `entities` | array | データモデルの各エンティティ。各エンティティを一つの枠で囲み、その中にフィールドを列挙する。 |
| `endpoints` | array | 接続や経路の空間上の始点と終点。 |
| `entity` | string | フィールドが属するエンティティの `id`。 |
| `equipment` | array | 指定したフロアに設置する機器ごとの識別子、設置面の範囲、保守に必要な領域。 |
| `eventCount` | integer | 特定の追跡時点で、引き続きリスク集合に属する対象者に観測されたイベントの数。 |
| `eventDate` | string | 指定した変更が発効する正確な暦日。 |
| `eventLabel` | string | 出来事または変更の境目に描く短いラベル。 |
| `events` | array | 時間軸上の時点、または始点と終点を明示した区間。 |
| `evidence` | string | 主張を裏付ける観察結果や元の命題。条件付き尤度比をモデル化した観測済みの命題も含む。 |
| `evidenceRecords` | array | 根拠の出所をただ一つの親レコードまで正確にたどれる各記録。 |
| `excessLabel` | string | 予定した使用量が利用可能な容量を超える分を計算して示す見出し。 |
| `expectedReturn` | number | 指定した運用期間における資産の期待収益率（%）。 |
| `expensive` | number | ある価格を高いと感じる回答者の割合。高すぎると感じる回答者も含む。 |
| `experiments` | array | 提案した各解決策に正確に対応付けた検証案。 |
| `expiryYear` | integer | 賃貸借契約が満了する暦年。 |
| `externals` | array | 対象のシステムが利用する外部システム、または対象のシステムを呼び出す外部システム。 |
| `entrants` | array | 大会の組み合わせ表全体に登録する、識別子付きの出場者。 |
| `electronPairs` | array | 特定の原子に属する非共有電子対。各電子対に識別子を付ける。 |
| `exclusion` | object | 指定したテキストの流し込みモデルで、行内の文字を配置できない予約領域。 |
| `eyeDistance` | integer | 共通の断面軸に沿って指定する目の水平位置。 |
| `eyeHeight` | integer | 視線を示す断面図での目の高さ。 |
| `facings` | integer | 同じ商品の陳列で、隣り合って正面から見えるパッケージの数。 |
| `factor` | number | 一つの区間が完了するごとに測定量に掛ける変化倍率。 |
| `factors` | array | 提案した戦略から参照する、識別子付きの内部要因と外部要因。 |
| `faces` | array | 平面上の正確なセル位置に配置した、識別子付きの多面体の各面。 |
| `failedSupplierId` | string | 割り当てモデルから除外した供給元への正確な参照。 |
| `failure` | string | 工程で不具合が起きたとされた一つの段階における問題の内容。 |
| `firstAcceptedCount` | integer | 最初のコホートの構成員のうち初回審査に合格した人数。 |
| `firstCompletion` | integer | 繰り返し行う作業が初めて完了するまでの経過時間。 |
| `firstDue` | integer | 定期作業の対象期間の開始から測った、最初の期限までの時間。 |
| `firstOnly` | integer | 対象範囲の記録時点で 1 番目の集合だけに属する要素の数。 |
| `floats` | array | `commitments` を満たすために利用できる各資源の量。共通の基準で指定する。 |
| `floor` | string | 指定した賃貸借契約の対象となる正確な階。 |
| `floors` | array | 物件内の各階とその賃貸可能面積。下の階から順に並べる。 |
| `focusLabel` | string | 強調する観測値を一つに特定する正確なラベル。 |
| `foreignAmount` | integer | 指定の比較条件で決済する外貨建ての想定元本。 |
| `foreignUnit` | string | 指定した決済モデルで用いる外貨 1 単位の正確な名称。 |
| `forwardRate` | number | 固定レートで決済する場合の、外貨 1 単位あたりの自国通貨額。 |
| `fragments` | array | 複製フォークの模式図で指定した位置に対応する、識別子付きの娘鎖の区間。 |
| `fragile` | string | 図で故障の影響をたどる部品を一つに特定する正確な名前。 |
| `fragileLabel` | string | 指定した壊れやすい部品に付ける凡例。「単一障害点」など。 |
| `formalCharge` | integer | 指定したルイス構造の電子配分規則に基づく原子の形式電荷。 |
| `frame` | string | どの出来事の時点で位置を観測するかを定めた基準。 |
| `frames` | array | 巣箱から取り出した巣枠をリクエスト内の順に並べたもの。チームまたは資源ごとに 1 枚を割り当て、各容量に対する負荷率を指定する。 |
| `frictions` | array | ジャーニーに沿って段階順に並べたつまずきの箇所。1 段階につき最大 1 件で、段階名、原因、そこに到達した人のうち離脱した割合（%）を示す。 |
| `finger` | integer | 楽器に触れる位置で使う、演奏する手の指番号。 |
| `folds` | array | 指定した折り方の規則に従い、シートを折る操作を順に並べたもの。 |
| `forecastDates` | array | 記録されたマイルストーンの予測日。報告日と同じ順序で一対一に対応する。 |
| `gates` | array | 連続する段階の間に設ける判断箇所。各箇所に判断内容と通過の基準を記す。 |
| `gears` | array | 識別子付きの各歯車と実際の歯数。 |
| `grade` | string | 現職者の給与に関する観測値が属する正確な給与等級。 |
| `grades` | array | 給与等級を順番に並べ、各等級の給与範囲を示したもの。 |
| `grants` | array | 株式報酬の各付与分。個別の株数と権利確定日程を含む。 |
| `groupRate` | number | 提案された団体に割り当てる客室 1 室あたりの純貢献利益。 |
| `handleSeconds` | number | 受け付けた問い合わせ 1 件が担当者 1 人を占有する平均時間（秒）。 |
| `hedgedAmount` | integer | 外貨建て想定元本のうち、固定レート契約でカバーする数量。整数で指定する。 |
| `highPrice` | number | 取引時間帯の最高値。共通の価格単位で指定する。 |
| `holders` | array | 同じ種類の持分を整数単位で保有する既存の保有者。 |
| `holdingPercent` | number | 年間保管費を 1 単位あたりの価値に対する割合（%）で表した値。 |
| `holes` | array | 項目ごとにゴルフの 1 ホールとして描く一覧。計画数をパー、実績数を打数で表す。 |
| `holeRadius` | number | 取り付け穴の配置図における各円形穴の半径。 |
| `horizonLength` | integer | 時刻 0 から始まるモデルの対象期間の長さ。 |
| `horizontalRun` | integer | スロープの 1 区間を水平方向に測った距離。 |
| `hubDistance` | number | 荷物の発送元から積み替え拠点までの距離。 |
| `hypothesis` | string | 二値の確率モデルで、その厳密な否定命題と対比する命題。 |
| `hypotheses` | array | 調査対象として同列に並べた複数の仮説。原因として確定したことを意味しない。 |
| `fail` | string | 判定に合格しなかった場合に進む経路のラベル。 |
| `feature` | string | 表の各行で説明する機能。 |
| `features` | array | 製品、プラン、またはカード形式のレイアウトに載せる機能や特徴。 |
| `feeling` | string | ジャーニーの各段階でその人が抱く感情。 |
| `feelingLabel` | string | その感情を言葉で表したラベル。 |
| `fields` | array | 所属するエンティティを明記したデータモデルのフィールド、または長さを指定し順番に並べたプロトコルフレームのフィールド。 |
| `flagged` | boolean | 項目に指定の目印を付けるかどうか。目印の意味は `flagLabel` で説明する。 |
| `flagLabel` | string | 対象の項目に付けた目印の意味を示す凡例。 |
| `footer` | array | 表の最終行。合計などの値を各列に一つずつ指定する。 |
| `fixedCost` | integer | 指定した費用モデルの固定費。通貨の補助単位で 0 以上の整数を指定する。 |
| `focus` | string | グラフで特に取り上げる一つの部分の正確なラベル。ドーナツグラフの中央に割合を示す部分や、関係行列で行を強調する項目など。 |
| `footnote` | string | 項目の下に記す出典や注記。 |
| `foundCount` | integer | 検索対象のうち、実際に見つかった該当項目の数。整数で指定する。 |
| `foundLabel` | string | 検索で見つかった該当項目が何を表すかを示す説明。「ルールで検出」など。 |
| `foundation` | object | 柱を下から支える土台。 |
| `from` | string | 関係や指定した操作の起点となるレコードの正確な識別子。 |
| `fullSupportEnd` | string | フルサポート期間の終端となる日付。この日は期間に含めず、ここから保守サポートが始まる。 |
| `extendedSupportEnd` | string | バージョンの `supportEnd` に続く任意の有償延長サポートの終了日。この日は期間に含めない。 |
| `fromCardinality` | string | 一つの関係に参加する `from` 側のエンティティの数。 |
| `frontLabel` | string | 2 列を前後に配置する図で、現在優先して進めている項目を置く前列の名前。「最優先」など。 |
| `frontstage` | string | ジャーニーの各段階で行う、顧客から見えるサービス業務。 |
| `growthLabel` | string | 入金した元本を超えて複利で増えた分の見出し。「運用益」など。 |
| `group` | string | 項目の所属グループ。 |
| `goods` | array | 識別子付きの各資源と、それぞれの利用可能な総量および単位。 |
| `goal` | string | 個々の目標を達成することで目指す全体の目的。 |
| `goals` | array | 積み立ての目的ごとに、現在までの積立額と目標額を共通の単位で示したもの。 |
| `gender` | string | 明示されたジェンダーの区分。 |
| `gapLabel` | string | 現状から目標までの隔たりの名前。両者を結ぶ括弧の横に表示する。 |
| `gaps` | array | 安全網でカバーできていない各箇所と、そこに残るリスク量およびすり抜けた件数。 |
| `groups` | array | 項目をまとめる各グループ。 |
| `handoffs` | array | 隣り合う段階間の引き継ぎを順に並べたもの。件数は段階数より一つ少なく、各引き継ぎの名前とそこで失われた件数を示す。 |
| `headline` | object | 最も目立つ位置に置く主要な統計値。 |
| `hardLabel` | string | 構成要素をハードとソフトに分けるフレームワークで、ハード面の要素を示す見出し。 |
| `heat` | string | グリッドのセルで表す強度。 |
| `height` | integer or number | 空間内の図形の垂直方向の大きさ。指定した座標系の単位で表す。 |
| `heightLabel` | string | `value` に加え、立体の高さで示すもう一つの量の見出し。「成長率」「リスクスコア」など。 |
| `heightUnit` | string | 各 `heightValue` に共通して使う単位。 |
| `heightValue` | number | 角度や面積で表す `value` と併せて示す、その部分のもう一つの量。0 を基準に値に比例する立体の高さで描く。 |
| `hydrogens` | integer | 指定した化学略記法で表示する、結合している水素原子の明示的な個数。 |
| `forecastLabel` | string | 過去の実績に続けて予測を示すグラフで、予測区間の上に置く見出し。 |
| `forecast` | object | 予測部分を示す二つの値の組。最初の対象期間を `start`、表示する名前を `label` で正確に指定する。 |
| `foreground` | object | 指定した描画順の規則で最前面にある図版の識別子と、その図版が占める範囲。 |
| `foregroundTint` | integer or number | 指定した印刷用色材 1 色の前景部分の網点濃度。 |
| `hero` | object | 強調して表示する先頭のカード。 |
| `high` | string | 軸の値が大きい側の端に付けるラベル。 |
| `highInput` | string | 感度分析で検証する入力の高い側の設定。「+10%」など。 |
| `highValue` | number | 入力を高い側に設定したときの結果。 |
| `highlight` | object | 強調する項目と、その項目に付けるバッジ。 |
| `hops` | array | リクエストが経由する各地点を通過順に並べたもの。 |
| `horizon` | string | ロードマップで項目が属する時間軸の区分。 |
| `horizons` | array | 成長の時間軸を区分するモデルで、あらかじめ定めた各区分を順に並べたもの。 |
| `hourglasses` | array | 砂時計として横に並べて描く、上限付きの各利用枠。総量と使用済みの量を含む。 |
| `hub` | object | 他のすべての要素が接続する中心部。 |
| `hurdles` | array | 目標に向かう途中で出会う障害を順番に並べたもの。それぞれを得点に応じた高さのハードルで描く。 |
| `housings` | array | 追跡対象の各項目を信号機の形で描き、得点に応じて下からランプを点灯させる。 |
| `icon` | string | アイコンの ID。 |
| `id` | string | 辺や親要素から参照する識別子。 |
| `importance` | integer | 顧客の要望の相対的な重要度を表す、単位のない重み。 |
| `inset` | number | 仕上がりの裁ち位置から安全領域まで、内側に一律に取る距離。 |
| `instrument` | string | 特定の音高を持たない楽器の名前。 |
| `inbound` | boolean | コンテキスト図のノードを結ぶ線がシステムに向かうかどうか。 |
| `hiddenLabel` | string | 検索対象のうち検出できなかった該当項目を示す説明。「未検出」など。 |
| `inCount` | integer | 1 期間に集団に加わった数。採用人数や新規獲得顧客数などを整数で指定する。 |
| `inLabel` | string | 各期間に集団に加わるものの名前。「採用者」など。`outLabel` と対になる。 |
| `inService` | string | 利用枠に限りのある資源が、現在処理している項目のラベル。待ち行列の項目とは別に示す。 |
| `initiatives` | array | ロードマップ上に配置する作業項目。 |
| `input` | object | 離散変換の入力として指定した、名前付きの標本列。 |
| `inputs` | array | 変換に使う資源、データ、リクエスト、または論理ゲートに入る名前付きのブール値を順に並べたもの。 |
| `intensity` | integer or number | 指定した単位と伝播モデルに基づく入射強度。 |
| `intervalDays` | integer | 同じ保持階層で保存する連続した複製の間隔。日数を整数で指定する。 |
| `intervalLength` | integer | 観測した各稼働区間に共通する経過時間。 |
| `introduced` | array | 計画や対象範囲の見直しに伴って追加した作業。 |
| `introducedLabel` | string | 計画や対象範囲の見直しに伴って追加した作業を示す見出し。 |
| `inputsLabel` | string | 変換の入力側に付ける見出し。 |
| `inflows` | array | ループの外部から各状態に入る量の一覧。状態の名前、流入元、流入量を示す。 |
| `inflow` | number | 1 期間に流入する量。その期間の `capacity` と比較する。 |
| `inflowLabel` | string | 容量に対して各期間に何が入ってくるかを示す見出し。 |
| `inlet` | object | 直線状の流れに入る当初の量とラベルおよび説明。ループからの戻り分を加える前の値を使う。 |
| `issuedCount` | integer | 指定した出庫順に従い、利用可能な入庫ロットから払い出した総数量。 |
| `issuedShares` | integer | 今回の発行で追加された持分の数量。整数で指定する。 |
| `issues` | array | 表面化していない各問題。共通単位で表した規模と、発覚しないまま経過した月数（整数）を指定する。 |
| `jobs` | array | 一つの処理装置に到着する仕事を順に並べ、それぞれの処理時間を示したもの。 |
| `inviteCount` | integer | 招待や紹介の連鎖のある世代に送った招待の総数。整数で指定し、このうち `value` 件が承諾されたことを表す。 |
| `inventoryDays` | number | 在庫を手元に保有する平均日数。 |
| `investment` | number | プロジェクトの開始時に支出する初期投資額。正の値で指定する。 |
| `itemLabel` | string | 項目列の見出し。 |
| `items` | array | ロードマップの各時間区分に配置するレコード。 |
| `journalEntries` | array | 識別子付きの各仕訳。指定したモデル内で、すべての借方と貸方の転記額が釣り合う。 |
| `entryId` | string | 転記を含む仕訳への正確な参照。 |
| `itinerary` | array | 駅の識別子で結んだ各移動区間を旅程順に並べたもの。利用路線を正確な名前で指定する。 |
| `kernel` | object | 入力標本列と畳み込む、名前付きの応答標本列。 |
| `kerf` | number | 切断経路を中心に材料が取り除かれる幅の全体。指定した長さの単位で示す。 |
| `kind` | string | 固定の選択肢から選ぶ種類。 |
| `kindCounts` | array | 一つの項目がフレームワークのどの分類に当てはまるかを尋ねたアンケートの回答数。分類の順に整数で指定する。 |
| `kinks` | array | 一つの流れを妨げる箇所を通過順に並べたもの。各箇所で、そこに到達した量のうち指定した割合をせき止める。 |
| `kinds` | array | フレームワークで定めた各分類の翻訳名と説明。分類の順に並べる。 |
| `keys` | array | 各鍵がピンを支える高さの組み合わせを、元のピン室の順にすべて並べたもの。 |
| `keyLifts` | array | 鍵が各ピンを支える高さ。元のピン室の順序で指定する。 |
| `keyResults` | array | OKR の目標に対する測定済みの主要な成果。各成果について目標名を `group` に記し、開始値、現在値、目標値を指定する。 |
| `label` | string | カード以外の図中の要素に付ける短い文字列。 |
| `latestDate` | string | 記録された予測期間内で最も遅い納品日。 |
| `ledgerEntries` | array | 元帳に記録された入金の各明細。照合グループが判明している場合はその情報も含める。 |
| `leftLabel` | string | 二つを対比するときの 1 番目または左側の名前。 |
| `leftSampleCount` | integer | 対になった一つの区間のうち、左側で測定した標本数。 |
| `leftSuccessCount` | integer | 対になった一つの区間のうち、左側で観測した成功件数。 |
| `limit` | number | 自己負担額を差し引いた後の 1 事象あたりの補償限度額。 |
| `latest` | integer | 三点見積もりで、最も遅く完了した場合の経過時間。 |
| `layout` | string | 配置が属する家具または在庫の構成を正確に指定したもの。 |
| `lane` | string | 項目が置かれるレーン。 |
| `laneLabel` | string | レーン列の見出し。 |
| `lanes` | array | スイムレーン形式のレイアウトの各行。 |
| `landingDepth` | integer or number | 階段の上側の踊り場について、階段の水平方向に沿って測った奥行き。 |
| `later` | string | 将来の時間区分の下に添える注記。 |
| `layer` | string | 項目が置かれる層。 |
| `layers` | array | システムを積み重ねて表す各層。 |
| `leader` | object | 組織の最上位に位置する人。 |
| `leadTime` | integer or number | 指定した在庫モデルで、発注から入荷までにかかる時間。 |
| `leanPercentage` | number | 積み重ねた物の中心が、直下の物の中心から左右にずれた量。下の物の半幅に対する割合（%）で表し、左向きを負とする。 |
| `leases` | array | 物件の賃貸借一覧に記載された入居済みの全区画。 |
| `left` | object or integer or number | 左側の内容、または左端から内側へ取る余白。余白には指定した座標系の単位を使う。 |
| `leftSupport` | integer | 台の原点を基準とした左の支点の水平位置。 |
| `legs` | array | 次々に続く引き渡し地点の間を、途切れずに輸送する各区間。 |
| `length` | integer or number | モデル化した区間の物理的な長さ。 |
| `lift` | integer | モデル内の荷物が上向きに移動した距離。指定した長さの単位で表す。 |
| `level` | string | グリッドのセルに付けた段階評価の正確な名前。 |
| `levelLabel` | string | 順序尺度で評価する対象を表す見出し。「成熟度」などを凡例の上に表示する。 |
| `levelNames` | array | 順序尺度の各段階の名前。 |
| `letters` | array | 頭字語を構成する各語を綴りの順に並べたもの。図には各語の頭文字を描く。 |
| `levels` | array | ピラミッドや成熟度尺度の各段階を順に並べたもの、または等値線を描くために明示したスカラー値のしきい値。 |
| `likelihoodRatio` | number | ある命題が成り立つ場合と、その否定が成り立つ場合に証拠が得られる条件付き確率の比。 |
| `ligands` | array | 指定した一つの四面体型立体中心に結合する、互いに異なる置換基。 |
| `latitude` | number or integer | 指定した角度単位と投影モデルで表す地理的な緯度。 |
| `lineItems` | array | 識別子付きの請求明細ごとに、見積もりと請求の数量および単価を対応付けたもの。 |
| `loadAmount` | number | 指定した力や重さの大きさ。指定した荷重単位で表す。 |
| `loadPercent` | number | 各項目の容量に対する負荷の割合。100 で容量ちょうど、100 を超えると過負荷を示す。 |
| `loadLabel` | string | `loadPercent` が測る対象を示す軸の見出し。「チーム稼働率」など。 |
| `losses` | array | 指定順に描く、名前付きの各減少量。それぞれが参照する段階の水準を引き下げる。 |
| `lossPercent` | integer | 障害に到達した流量のうち、そこで止まる割合。整数で指定し、20 は 20% を表す。 |
| `loadIntervals` | array | 電力の使用量が一定の各時間帯。対応するスケジュールを識別子で正確に指定する。 |
| `loadPosition` | integer | 台の原点を基準とした、力が作用する点の水平位置。 |
| `locations` | array | サービス提供地点の一覧。各地点の座標とその場所で観測した需要を含む。 |
| `lots` | array | 互いに代替できる品目の入庫ロット。日付とラベルを付け、払い出せる順に並べる。 |
| `longitude` | number or integer | 指定した角度単位と投影モデルで表す地理的な経度。 |
| `locations` | array | 作業の進行方向に沿って、連続する作業場所を位置の順に並べたもの。各場所に名前を付ける。 |
| `loop` | string | 段階が属するループ。 |
| `loopCount` | integer | 経路が同じ場所に戻る回数。やり直し、再提出、再度の問い合わせなどの回数を指定する。 |
| `loops` | array | 二つのループからなる循環の各ループ。符号付き因果モデルで、向きに沿って閉じる辺の正確な並びも含む。 |
| `loadUnit` | string | 分布荷重または集中荷重として指定した物理的な荷重の単位。区間の長さの単位とは区別する。 |
| `localTime` | integer | 指定した正確な時相や時刻のずれと照合する現地時刻。共通の時間単位で表す。 |
| `load` | integer | 指定したつり上げモデルで、引き上げる力に対抗する荷重。 |
| `loads` | array | 複素インピーダンスで表す電気負荷の一覧。抵抗とリアクタンスの値は指定どおり保持する。 |
| `low` | string | 軸の値が小さい側の端に付けるラベル。 |
| `lowInput` | string | 感度分析で検証する入力の低い側の設定。「-10%」など。 |
| `lowPrice` | number | 取引時間帯の最安値。共通の価格単位で指定する。 |
| `lowValue` | number | 入力を低い側に設定したときの結果。 |
| `machineSeconds` | number | 手作業で材料を投入した後に設備が無人で稼働する時間（秒）。 |
| `manualSeconds` | number | 作業者が一つの作業場所で費やす時間（秒）。 |
| `marks` | array | グリッド上に置くコード付きの記号。各記号の位置を `row` と `column` で指定する。 |
| `markValue` | integer | 単位図で同じ形の記号一つが代表する構成員数。整数で指定する。 |
| `marginLabel` | string | バリューチェーンのマージンを表す訳語。他のグループ名の訳と一緒に指定する。 |
| `marginPercent` | number | 各活動の割合と同じ全体を基準としたマージンの割合。1 は 1% を表す。 |
| `margin` | number | 安全のために確保した余裕の大きさ。リスク量と同じ単位で指定する。 |
| `massUnit` | string | 実重量、容積重量、請求重量に共通して使う単位。 |
| `majorityLabel` | string | 保有量の多い順に持ち分を合計し、全体の半分を超えるために必要な最少人数を求めた値の名前。「バス係数」など。 |
| `maturities` | array | 金利曲線の各期間を短い順に並べたもの。ラベルと、年数で表した期間 `x` を指定する。 |
| `maturity` | number | 対象を固定した債務のうち、指定期間内に満期を迎える元本。 |
| `maximum` | integer or number | 図で表す量の上限。 |
| `maxLeadTime` | integer | 見積もりを比較するときに許容する納期の上限。整数の日数で示し、その日数も許容範囲に含める。 |
| `measureLabel` | string | 記録された件数が表す指標の正確な表示名。 |
| `members` | array | 部署の所属者、集合の要素を正確に示す識別子、または名前と投票の重みを持つ承認者。 |
| `merges` | array | 階層的クラスタリングで行う結合を発生順に並べたもの。結合する二つの要素と結合時の距離を指定する。 |
| `maxOccurs` | integer | 指定した文法規則が出現できる合計回数の上限。上限の回数を含む。 |
| `midpoint` | number | 指定した給与範囲内で給与方針の基準とする値。 |
| `middleLabel` | string | 両端に重みを置き、意図的に空けた中央部分の説明。「中央には配置なし」など。 |
| `minimum` | integer or number | 数量、価格の切り替わるロット、または規定の区分に設定した下限。 |
| `minimumLabel` | string | 下限を示す水平線の名前。「契約上の最低水準」など。 |
| `minimumReturn` | number | 継続に値する限界収益の下限。追加支出 1 単位あたりに得られる成果を同じ単位で示し、1 は損益分岐点を表す。 |
| `minute` | integer | 需要の観測記録で、現地の午前 0 時からの経過分数を整数で表した値。 |
| `mostLikely` | integer | 三点見積もりで、完了までの経過時間として最も可能性の高い値。 |
| `minOccurs` | integer | 指定した文法規則が出現しなければならない合計回数の下限。下限の回数を含む。 |
| `messageId` | string | 指定したメッセージへの正確な参照。 |
| `messages` | array | 参加者の間でやり取りするメッセージを送信順に並べたもの。 |
| `measurement` | object | 数値系列のラベルと、必要に応じて指定する共通単位。 |
| `metric` | string | 従量課金の対象となる数量が測るもの。 |
| `metrics` | array | 統計図で示す各統計値、またはベンチマークの測定項目に対応する行。 |
| `metronomes` | array | 共通のテンポ目盛りを使い、ピラミッド型メトロノームで描く各項目。各項目に同じ単位で速度を指定し、必要に応じて目標速度も指定する。 |
| `milestones` | array | タイムラインやロードマップに載せる日付付きの節目、またはチームの進行経路に沿って順に示す節目。 |
| `model` | string | 計算に使う数学モデルや統計モデルの前提。作成者が指定したもので、独立した検証は行っていない。 |
| `month` | integer | 指定の起点から経過した観測月の番号。 |
| `months` | array | 表示する日付範囲と重なるグレゴリオ暦の各月。月名を指定する。 |
| `meter` | string | 指定した楽曲の拍子記号。 |
| `module` | integer | 歯車のモジュール。ピッチ円直径を歯数で割った値を指定の長さの単位で示す。 |
| `movableTask` | object | 候補となるスケジュールによって配置が変わる一つのタスク。 |
| `movingPulleys` | integer | 指定したロープの掛け方で、荷に取り付けられて一緒に動く滑車の数。 |
| `name` | string | 人や物など、単独で識別できる対象の固有名。 |
| `need` | string | バリューチェーン、関係行列、またはワードリーマップで、指定した利用者や顧客の要望への正確な参照。 |
| `negativeCount` | integer | 一つの観測値またはスコアに対応する、陰性と判明している結果の件数。 |
| `negativeLabel` | string | 二値分類で実際に観測された陰性クラスの名前。 |
| `neither` | integer | 対象範囲の記録時点で、指定した二つの集合のどちらにも属さない要素の数。 |
| `netAssetValue` | number | 投資家向けの報告基準に基づきファンド内に残る期末の純資産額。 |
| `netIncome` | number | 指定した報告期間の純利益。売上高と同じ会計基準で算出する。 |
| `newest` | object | 集計した中で最も新しい 1 件。構成図とは別に描き、`group` で指定した区分の件数に含める。 |
| `newHolder` | string | 今回発行する新しい持分をすべて受け取る保有者の名前。 |
| `normalStressX` | number | 指定したテンソルの規約に基づく、x 軸に直交する面の符号付き垂直応力。 |
| `normalStressY` | number | 指定したテンソルの規約に基づく、y 軸に直交する面の符号付き垂直応力。 |
| `next` | string | 次の時間区分の下に添える注記。 |
| `nodes` | array | グラフ、木構造、または図を構成するノード。 |
| `nominal` | number | 部品または物理的なはめ込み溝の呼び寸法。 |
| `motif` | object | 元の図版の形状。指定した変換に従って位置と広がりを決める。 |
| `matches` | array | 指定したトーナメント形式の全試合の結果。元の組み合わせ枠の順に並べる。 |
| `matchScores` | object | 1 試合の結果として指定する両者の得点の組。 |
| `loserScore` | string | 1 試合で負けた側の成績。入力どおりに表示する。 |
| `moves` | array | 指定した有限の盤面移動モデルで、移動先の候補となる識別子付きの各位置。 |
| `observations` | array | 指定した観測座標、時刻、または日付における測定値や件数の系列。 |
| `obstacleId` | string | 指定した平面図に配置された障害物への正確な参照。 |
| `obstacles` | array | 指定した衝突判定の規則が適用される、識別子付きの空間領域。 |
| `note` | object | 手順の横に添える補足説明。 |
| `notes` | object | 図の区画または方向別にまとめた注記。 |
| `now` | string | 現在の時間区分の下に添える注記。 |
| `observationTime` | number | イベントモデル全体の状態を表示する指定時点。 |
| `observation` | string | 観察された状態や症状。観察内容を説明する仮説とは区別する。 |
| `numerator` | integer | 正確な割合の分子となる、選択した単位数。`null` を明示した場合は選択数が不明であることを示す。 |
| `objective` | object | 連続した実行可能領域で最大化する、名前付きの線形目的関数。 |
| `objectives` | array | OKR ツリーの各目標。それぞれに見出しを付ける。 |
| `offers` | array | 同一の対象範囲について、価格と納期を比較できる各提案。 |
| `offsetMinutes` | integer | UTC に加えて現地時刻を求めるための時差。分単位の整数で表す。 |
| `offset` | integer | 時差が一定の区間で、現地の時計が正確な時刻からどれだけずれているかを示す符号付きの値。 |
| `onwardDistance` | number | 積み替え拠点から荷物の配送先までの共通経路の距離。 |
| `openPrice` | number | 観測した 1 取引時間帯の始値。 |
| `operators` | array | 各項の間に置く加算（`plus`）、減算（`minus`）、乗算（`times`）、除算（`divide`）の演算子。個数は項数より一つ少ない。 |
| `operations` | array | 記号に対する操作を元の順に並べたもの。入力から消費する記号や出力する記号の規則を正確に指定する。 |
| `opportunities` | object or array | 「機会」の象限、または指定の成果を改善するための識別子付きの機会。 |
| `opportunity` | string | ジャーニーのある段階を改善できる点。 |
| `optionName` | string | 意思決定に使う一つの選択肢への正確な参照。 |
| `options` | array | 比較する選択肢。 |
| `orbitals` | array | 各軌道のエネルギー準位、識別情報、電子の占有状態。 |
| `obstacle` | object | 経路が内部に入れないように指定した空間上の障害物。 |
| `orderCost` | number | 補充を 1 回発注する際にかかる固定費。 |
| `orders` | array | 名前付きの各注文の記録。準備が整う正確な時刻を共通の時刻基準で表す。 |
| `orientation` | string | 間取り図で、形状の決まった家具を横向き（`horizontal`）と縦向き（`vertical`）のどちらに配置するかの指定。 |
| `origins` | array | 各発送元と、それぞれの発送件数および比較に用いる距離。 |
| `outages` | array | 識別子付きの各サービスが利用できなかった期間の開始時刻と終了時刻。 |
| `outcome` | object | フローが行き着く先。 |
| `outcomeLabel` | string | 測定結果、または成功として数えることを定義した事象のラベル。 |
| `outcomes` | array | 指定した各選択肢について、起こり得るすべての結果とその確率および利得。 |
| `outputs` | array | 変換によって生まれる結果、製品、成果物。 |
| `outflows` | array | ループの各状態から外部へ出る量の一覧。状態の名前、流出先、流出量を示す。 |
| `outCount` | integer | 1 期間に集団から離れた数。退職者数や解約顧客数などを整数で指定する。 |
| `outLabel` | string | 各期間に集団から離れるものの名前。「退職者」など。`inLabel` と対になる。 |
| `outlet` | object | ループを経た後で直線状の流れから出る量と、そのラベルおよび説明。 |
| `outputsLabel` | string | 変換の出力側に付ける見出し。 |
| `openingBacklog` | integer or number | 待ち行列モデルの開始時に処理を待っている作業量。 |
| `openingLabel` | string | 最初の期間に入る前の合計を表示する列の名前。「計画」「開始時」など。 |
| `opening` | object | 直線方向のすき間を確認する際の、物理的なはめ込み溝の寸法の上下限。 |
| `openingStock` | integer or number | 指定した在庫サイクルの開始時の在庫数量。 |
| `otherCount` | integer | ある段階で追跡対象のグループに属さない人の総数。整数で指定する。 |
| `otherLabel` | string | 追跡対象のグループに属さない人全体の名前。`trackedLabel` と対になる。 |
| `owners` | array | 各担当者またはチームを読む順に並べたもの。それぞれが抱える処理待ち件数を示す。 |
| `outside` | boolean | グループが境界の外にあるかどうか。 |
| `overhangDepth` | number | 日よけのひさしが壁面から水平に突き出した距離。 |
| `overhangHeight` | number | 日よけの対象となる開口部の下端から、ひさしの先端までの高さ。 |
| `overlap` | object | 二つの集合に共通する部分。 |
| `overlaps` | object | 2 つの集合の組み合わせごとに、その共通部分に付けるラベル。 |
| `overlapLabel` | string | 指定した複数の区間または領域に共通する部分を計算して示す見出し。 |
| `overallLabel` | string | 連続する段階の最終段階に残った量が当初の総量に占める割合を、計算して丸めた値の見出し。「OEE」など。 |
| `overdueLabel` | string | 各行の目標経過時間を超えたと判定したセルを示す凡例。「SLA 超過」など。 |
| `overrides` | array | 特定の適用範囲に対して明示した、設定を上書きする正確な値。 |
| `owner` | string | 項目に責任を負う人またはチーム。 |
| `ownerLabel` | string | 担当者の列の見出し。 |
| `ownershipPercent` | number | すべての持分を株式に転換したと仮定した場合の保有比率（%）。 |
| `packColumns` | integer | 購入した 1 ケース内で個々の品物を置く位置の列数。 |
| `packRows` | integer | 購入した 1 ケース内で個々の品物を置く位置の行数。 |
| `painPoint` | string | ジャーニーの各段階で困ること。 |
| `pages` | array | 指定したすべてのページの内容。固定の通し番号を保持し、読み手が読む順に並べる。 |
| `parcels` | array | 名前を付けた各発送荷物の外寸と実重量。 |
| `parent` | string | ノードまたはグループの親の `id`。 |
| `partialLabel` | string | 一部だけを満たす記号の意味を示す凡例。機能比較表での部分対応や、要素が部分的にそろっていることを表す。 |
| `parents` | array | 指定した各子の親への正確な参照。 |
| `particles` | array | 外部粒子の各状態を元の順序で並べたもの。 |
| `pairs` | array | 対応付けた各観測結果。共通の基準による二つの測定値、または 2 軸上の二つの位置を含む。 |
| `participants` | array | シーケンス図でメッセージを交わす参加者。それぞれにライフラインがある。 |
| `partitionX` | number | 部屋の平面図の原点を基準とした、取り外せる間仕切りの水平位置。 |
| `parts` | array | 組立品の部品または測定した全体の構成要素。それぞれの関係に応じた項目を持つ。 |
| `partId` | string | 指定した在庫品または組立品の部品への正確な参照。 |
| `partLabel` | string | 各全体から一つずつ取り出して強調する部分の名前。各期間の市場に占める特定企業のシェアなど。 |
| `pass` | string | 判定に合格した場合に進む経路のラベル。 |
| `passivesLabel` | string | ネットプロモータースコアで 7 点または 8 点を付けた「中立者」を表す訳語。 |
| `pattern` | string | 指定したブール関数のインプリカント（含意項）。変数の宣言順に、値が固定されたビットと制約のない位置を保持する。 |
| `payableDays` | number | 購入から仕入先への支払いまでの平均日数。 |
| `payer` | string | 指定した輸送区間の運賃を負担する当事者。 |
| `pieces` | array | 盤面全体のある局面に配置された、識別子付きのチェスの駒。 |
| `pitchRadius` | number | 取り付け穴の配置の中心から、各穴の中心までの距離。 |
| `placements` | array | 各材料の配置図や呼び寸法でのはめ合わせ図で、部品を正確な位置に配置したもの。 |
| `plannedCount` | integer | 指定した計画に基づく予定数量。整数で表す。 |
| `plannedLabel` | string | 指定した計画量または現在量の名前。目印の横に「5 月計画」などと表示する。 |
| `plannedValue` | number | 報告日までに実施する予定だった作業の累計予算額。 |
| `platformDepth` | integer | 長方形の台を第 2 軸に沿って測った奥行き。 |
| `players` | array | 識別子付きの各参加者と、その人が担当できると明示したポジションへの参照。 |
| `people` | array | 図に描く人物の一覧。 |
| `period` | string | 料金の請求期間、または指定した観測期間への正確な参照。 |
| `periods` | array | 時間の経過を表す各列。 |
| `periodCount` | integer | 計算で求める系列が続く、長さの等しい期間の数。整数で指定する。 |
| `periodLabel` | string | 順番に並ぶ期間が何を数えているかを示す見出し。「勤続年数」など。 |
| `phases` | array | タイムライン上の各期間。 |
| `pillars` | array | フレームワークを支える柱。 |
| `plan` | integer | 強調して表示するプランの番号。 |
| `plates` | array | 同時に進める各項目を回転する皿で表したもの。皿の傾きが指定値を示す。 |
| `platformLength` | integer | 指定した左側の原点から測った台の全長。 |
| `plans` | array | 料金プランの一覧。 |
| `plugged` | boolean | 指定した損失が止まっているかどうか。止まった箇所には補修の印を描き、流出は描かない。 |
| `points` | array | 項目の下に列挙する短い補足文。 |
| `pointsLabel` | string | 各側の下に列挙する `points` の見出し。「未解決の項目」など。 |
| `ports` | array | 荷揚げ先として指定した順序。 |
| `positiveCount` | integer | 一つの観測値またはスコアに対応する、陽性と判明している結果の件数。 |
| `positiveLabel` | string | 二値分類で実際に観測された陽性クラスの名前。 |
| `power` | number | 負荷区間中の電力需要（kW）。 |
| `powerBudget` | number | 実際に使用できる電力負荷の上限（ワット）。 |
| `preference` | number | 普通株への分配に先立ち、契約に基づいて優先株に支払う残余財産の優先分配額。 |
| `preferred` | object | 複数の候補の中で望ましい結果として選んだ一つの案。見出しと説明を含む。 |
| `priceUnit` | string | 価格と料金に共通して使う通貨単位。 |
| `probabilities` | array | 対応する結果と同じ順序で指定した各確率。モデルの前提は別途明示し、独立した検証は行っていない。 |
| `probability` | number | 指定した結果が生じる確率を百分率で表した値。 |
| `probe` | object | 指定した空間座標系で、覆われているかどうかを調べる位置。 |
| `paths` | array | 識別子付きの各経路。通過地点への正確な参照とその順序を保持する。 |
| `polarizers` | array | 理想的な偏光フィルターを光の進行順に並べたもの。各フィルターの識別子と透過軸の回転角を指定する。 |
| `postings` | array | 借方または貸方の転記をすべて並べたもの。各転記から対応する仕訳と元帳勘定を正確に参照する。 |
| `pins` | array | シリンダーのモデル内で、下側のピンとドライバーピンの組を順に並べたもの。 |
| `priors` | array | 指定した一つの二値命題について、識別子を付けて示す各事前確率。 |
| `principal` | number | 返済予定表を算出する基になる借入元本。指定の通貨単位で表す。 |
| `primer` | object | 娘鎖の指定された 5′ 末端にある RNA の区間。 |
| `priority` | integer | 配位子の優先順位。1 を最高、4 を最低として明示し、ラベルの文字列からは推定しない。 |
| `poles` | array | 三角形のフレームワークの各頂点に置く、対等な三つの概念。 |
| `position` | string | 項目を置く位置。 |
| `positionUnit` | string | 指定した位置と距離に共通して使う正確な単位。 |
| `prefix` | string | 数値の前に付ける通貨記号や目印。 |
| `preciseWithin` | number | グループの観測値が精密とみなされる、平均値の周りのばらつきの上限。共通単位で指定する。 |
| `preferenceModel` | string | 指定したすべての当事者に適用する、資源の選好に関する明示的な規則。 |
| `primaryLabel` | string | バリューチェーンの主活動グループの訳名。各ブロックの見出しの訳と一緒に指定する。 |
| `primaryActivities` | array | バリューチェーンの主活動を価値が流れる順に並べたもの。各活動の見出しと割合を指定する。 |
| `price` | number or string | 価格。グラフに描く場合は数値、入力どおりに表示する場合は文字列で指定する。 |
| `process` | object | 入力した資源を出力結果に結び付ける変換処理。 |
| `profiles` | array | 名前を付けた空間配置の候補。それぞれに正確な順序を持つ形状の区間が属する。 |
| `progress` | number | 確認時点での完了率（%）。 |
| `progressPercent` | number | 確認時点での正確な完了率をパーセントポイントで示した値。1 は 1% を表す。 |
| `processLabel` | string | 中央の変換処理に付ける見出し。 |
| `product` | string | 観測した購入商品の正確な識別子。 |
| `products` | array | 品ぞろえの中で連続して陳列する、または箱単位で発注する、名前付きの各商品群。 |
| `project` | string | キャッシュフローが属するプロジェクトの正確な指定。 |
| `projectionLabel` | string | 指定した平均ペースが今後の期間も続くと仮定した予測の名前。 |
| `producers` | array | ハブに情報を送るノード。 |
| `projects` | array | 共通の評価基準で比較し、投資先を選ぶ各設備投資プロジェクト。 |
| `promotersLabel` | string | ネットプロモータースコアで 9 点または 10 点を付けた「推奨者」を表す訳語。 |
| `pros` | array | 賛成意見や利点の一覧。 |
| `prosLabel` | string | 賛成意見や利点の一覧の見出し。 |
| `purchases` | array | 観測した購入商品と、それぞれが入っていた買い物かごとの対応関係。 |
| `quadrant` | string | 項目が属する象限。 |
| `quadrants` | array or object | マトリクスを構成する四つの象限。 |
| `quantity` | integer | 指定の料金モデルまたは分割できない資源の配分モデルで、消費または配分した数量。整数で指定する。 |
| `question` | string | 判定箇所で問う内容。 |
| `queue` | integer | 順に進む工程のある段階の手前で待っている項目数。整数で指定する。 |
| `quote` | string | 話者の発言を一字一句そのまま引用した文。 |
| `quotedQuantity` | integer | 照合した請求明細に対応する見積数量。整数で指定する。 |
| `quotedUnitPrice` | number | 照合した請求明細に対応する見積単価。 |
| `quotes` | array | 引用文とその発言者の組の一覧。 |
| `rampWidth` | integer | スロープの各区間に共通する、第 2 軸方向の幅。 |
| `ramps` | array | 流れに合流する量や流れから出ていく量を順に並べたもの。ラベル、値、方向（流入は `in`、流出は `out`）をそれぞれ指定する。 |
| `racks` | array | 横に並ぶ機器用ラック。各ラックに名前、ラックユニットで表した使用可能な高さ、電力の上限を指定する。 |
| `rank` | integer | 順位表での順位。 |
| `ranking` | array | 1 票分の選好を示すため、対象への正確な参照を希望順に並べたもの。 |
| `rate` | string | ファネルの段階間のコンバージョン率。入力どおりに表示する。 |
| `ratePercent` | number | 支払期間ごとの利率をパーセントポイントで示した値。1 は 1% を表す。 |
| `rateLabel` | string | 前段階から各段階に残った割合を計算し、丸めて表示する欄の見出し。「前段階からの維持率（概数）」など。 |
| `ratings` | array | 一つの評価基準についての各得点。 |
| `reachRadius` | number | 識別子付きの施設の基準点から届く範囲を、平面上の直線距離で指定した値。 |
| `reasons` | array | 一つの主張を裏付ける各論拠と、その証拠を正確に特定する情報。 |
| `receivableDays` | number | 販売から顧客の代金を回収するまでの平均日数。 |
| `receivedDate` | string | カウントダウンの起点として指定する受領日。 |
| `recordedDate` | string | 出来事または変更を台帳に記録した日付。 |
| `relevantCount` | integer | 検索対象の中にある該当項目の総数。整数で指定する。 |
| `recoveredCount` | integer | 一度差し戻され、手直しを経て承認された構成員数。 |
| `recovery` | array | 再試行の判定に合格しなかった後の復旧手順。 |
| `records` | array | 確定的な変換処理を通過する、識別情報を持つデータレコードを指定順に並べたもの。 |
| `recoveryPointTarget` | number | 障害発生時に失われる可能性のある直前のデータについて、許容する時間の目標上限（時間）。 |
| `recoveryTimeTarget` | number | 指定したサービス水準に復旧するまでの時間の目標上限（時間）。 |
| `referencePath` | array | 始点と終点が共通の基準経路上にある、正確な通過地点の順序付きリスト。 |
| `regions` | array | 共通の空間内で境界と名前を定めた各領域。観測値の所属先を決めるために使う。 |
| `relation` | string | ノードとシステムをつなぐ線に記す関係の説明。 |
| `relationKinds` | array | 項目間の関係の種類。各種類にラベルを付け、必要に応じて意味を示す色を指定する。各辺から種類を正確に参照する。 |
| `releaseDate` | string | 指定したバージョンのサポートが始まる日。 |
| `remainingLabel` | string | 未使用の容量や対象範囲内で未完了の作業量など、計算で求めた残量の見出し。 |
| `sourceLabel` | string | 各支流が分かれる前に流れに入る総量の名前。 |
| `streams` | array | 流れの途中で外に出ていく各流量を順番に並べたもの。ラベル、値、方向をそれぞれ指定する。 |
| `total` | integer or number | 流れの開始時に与えられた総量。これを基準に各部分の大きさを描く。 |
| `towers` | array | 取り組みごとに 1 本の塔を描き、計画数に対して実績数の高さまで積み上げる一覧。数量は整数で指定する。 |
| `upCount` | integer | 1 期間に直下の階層からその階層に上がった人数。昇進者数などを整数で指定し、外部からの流入数 `inCount` と区別する。 |
| `upLabel` | string | 本流から上向きに分岐する流れの分類名。 |
| `removed` | array | 計画や対象範囲の見直しに伴って除外した作業。 |
| `reachedLabel` | string | 直列につないだ経路で、最初の障害に達する前に応答や動作を確認できた部分を示す凡例。「応答あり」など。 |
| `removedLabel` | string | 計画や対象範囲の見直しに伴って除外した作業を示す見出し。 |
| `repeatEvery` | integer | 定期的な作業の期限から次の期限までの間隔。正の整数で指定する。 |
| `repeatLabel` | string | 段階を繰り返す頻度や、どの条件を満たすまで繰り返すかなどの規則。 |
| `repeatStage` | string | 一方向に進む工程で、次に進む前に繰り返す一つの段階の正確な見出し。 |
| `required` | integer | ある期間に必要な人数。整数で指定し、その期間に実際にいる人数 `count` と比較する。 |
| `requirements` | array | 特定の段階と作業系統に正確に対応付けた準備状況の確認項目。 |
| `response` | string | 特定の反論や異議に対する回答。 |
| `responseScale` | number | 指数型の反応曲線において支出額の尺度を決めるパラメーター。 |
| `restrainingForces` | array | 提案した変更を妨げるものとして明示した定性的な要因。 |
| `restsOn` | array | 部品を直接下から支える各部品の正確な名前。 |
| `responses` | array | 固定の評価尺度で、各点数の回答数を点数順に並べたもの。整数で指定する。 |
| `retained` | array | 見直し前の計画や対象範囲から引き続き実施する作業。 |
| `retention` | number | 事象ごとの補償を適用する前に各事象について自己負担する金額。 |
| `retentionTiers` | array | 複製の保持計画を、保存間隔が短い階層から順に並べたもの。各階層で一定の日数間隔を空け、整数で指定した数の複製を保持する。 |
| `retainedLabel` | string | 計画や対象範囲の見直し後も継続する作業を示す見出し。 |
| `retryLabel` | string | 前の手順に戻る矢印のラベル。 |
| `retryTo` | string | 再試行の際に戻る手順の `id`。 |
| `residual` | object | 対策後に項目が入ると見込まれるセル。`row` と `column` で指定する。 |
| `resources` | array | 負荷のかかっている各資源。現在の負荷と、その資源が処理できる容量を示す。 |
| `result` | object | 式の各項を計算した結果。 |
| `reactance` | number | 電気負荷のインピーダンスの符号付き虚部。 |
| `revisions` | array | 一つの目標の改定値を古い順に並べ、日付と理由をそれぞれ記したもの。末尾が現在の値。 |
| `reference` | object | 比較する各系列の横に繰り返し示す基準系列。全体平均や計画など。 |
| `referenceLine` | object | 比較値やしきい値をラベル付きの線で図示するための指定。分類を伴う図では、線上とその下の記号および線より上の記号の凡例も指定する。 |
| `rejectedCount` | integer | 指定の検査工程で、到着した集団から取り除かれた個数。 |
| `receiptQuantity` | integer or number | 在庫補充によって入荷した数量。 |
| `reorderPoint` | integer or number | 指定した在庫モデルで、在庫がこの値以下になると補充を発注する基準在庫量。 |
| `referenceResistance` | number | 負荷インピーダンスの正規化に使う基準抵抗。正の実数で指定する。 |
| `radius` | integer or number | 指定した中心から円の外周までの半径。共通の空間単位で表す。 |
| `recipients` | array | 指定の配分規則に基づく、各受取人の識別子と相対的な重み。 |
| `relationships` | array | 顧客の要望と技術特性の間で、強さが判明している関係をすべて示したもの。 |
| `resistance` | number | 電気負荷のインピーダンスの実部。 |
| `resizedSize` | object | 指定したサイズ変更モデルで、同じ元図版を変更した後の目標寸法。 |
| `returnedCount` | integer | 最初のコホートの構成員のうち、1 回の手直しに回された人数。 |
| `revenue` | number | 指定した期間と通貨を基準に計上した売上高。 |
| `reviewDates` | array | マイルストーンの予測を記録した日付を時系列に並べたもの。 |
| `reviewMonth` | integer | 全体のスケジュールを見直す時点を示す経過月数。 |
| `right` | object or integer or number | 右側の内容、または右端から内側へ取る余白。余白には指定した座標系の単位を使う。 |
| `rightLabel` | string | 二つを対比するときの 2 番目または右側の名前。 |
| `rightSampleCount` | integer | 対になった一つの区間のうち、右側で測定した標本数。 |
| `rightSuccessCount` | integer | 対になった一つの区間のうち、右側で観測した成功件数。 |
| `rightSupport` | integer | 台の原点を基準とした右の支点の水平位置。 |
| `riserCount` | integer | 段の寸法が一定の直線階段で、垂直に立ち上がる段の数。 |
| `riserHeight` | integer or number | 各段に共通する蹴上げの高さ。 |
| `ring` | integer | 項目を置くリングの番号。 |
| `rings` | array | ハブを囲むリング、または原点や中心から外側に広がる同心円状の帯。 |
| `riskHolder` | string | 指定した輸送中に貨物の危険を負担する当事者。 |
| `role` | string | 文脈に応じて人、指定した外部状態、または議論の構成要素が担う役割。 |
| `roomDepth` | integer | 長方形の部屋を平面図で見たときの奥行き。指定した長さの単位を使う。 |
| `roomWidth` | integer | 長方形の部屋を平面図で見たときの幅。指定した長さの単位を使う。 |
| `rotation` | integer or number | 明示した角度単位と回転方向の規則に従って符号を付けた回転角。 |
| `roof` | object | 柱の上に載る屋根の部分。 |
| `rootLabel` | string | 地面の基準線より下の深さで表す、表に出ない投資量の名前。「これまでの投資額」など。 |
| `rootValue` | number | ある段階で表に出ない投資量。地上に示す `value` に対し、地面の基準線から下へ値に比例する深さで描く。 |
| `rounds` | array | 同じ一連の段階を繰り返した各回を順に並べたもの。 |
| `roundLabels` | array | 勝ち抜き式のトーナメントで、1 回戦から決勝まで各ラウンドに一つずつ付ける見出し。 |
| `routeId` | string | 指定した名前を持つ、連続した経路への正確な参照。 |
| `routes` | array | 区間の順序を保持した、名前付きの運行経路や物理的経路、または信頼性モデルの特定の段階に属する代替経路。 |
| `routines` | array | 名前を付けた定期作業の一覧。初回の期限と繰り返し間隔を指定する。 |
| `row` | integer or string | セルの行。仕様に応じて 0 から始まる番号、または指定済みの行の正確な識別子を使う。 |
| `rotated` | boolean | 長方形の部品を 90 度回転し、縦と横の寸法を入れ替えて配置するかどうか。 |
| `rowAxis` | string | 行方向の軸のラベル。 |
| `rows` | array | 表またはグリッドの各行。 |
| `ruleRegions` | array | 指定した二つの数値軸上で規則ごとに定めた長方形の範囲。それぞれ独立に評価する。 |
| `runtimeVersion` | string | 同時に利用できる組み合わせに含まれる実行環境のバージョンへの正確な参照。 |
| `runtimeVersions` | array | 実行環境のバージョン軸に表示するすべてのラベル。 |
| `satellites` | array | ハブの周りに置く項目。 |
| `scale` | string | 図での評価に段階と得点のどちらを使うかの指定。 |
| `scenarioName` | string | 指定した一つのシナリオへの正確な参照。 |
| `scopeId` | string | 設定の継承ツリーにある特定の適用範囲への正確な参照。 |
| `scoreMax` | integer or number | 取り得る最高得点。 |
| `seats` | integer | 指定した配置で、あるテーブルに実際に割り当てた椅子の数。 |
| `secondOnly` | integer | 対象範囲の記録時点で 2 番目の集合だけに属する要素の数。 |
| `selectedAdapter` | string | 複数の実行環境で比較するアダプターの正確なバージョン。 |
| `selectedClient` | string | 複数の実行環境で比較するクライアントの正確なバージョン。 |
| `selectedId` | string | 測定した関係を強調する対象として指定したレコードの正確な識別子。 |
| `selectedLabel` | string | 選択したレコードに添える文の見出し。 |
| `serviceDepth` | number | 機器の設置面の辺から外側に向かって直線で測った、保守領域の奥行き。 |
| `settingId` | string | 指定した一つの設定への正確な参照。 |
| `settings` | array | 識別子付きの各設定と、最上位の適用範囲で指定した既定値。 |
| `settlementUnit` | string | 決済費用の比較に用いる自国通貨の正確な名称。 |
| `sharePercent` | number | 一つの部分が全体に占める割合。1 は 1% を表す。 |
| `shares` | integer | 指定した保有者が該当の持分区分で保有する数量。整数で表す。 |
| `sizeUnit` | string | 項目の規模を表す共通の単位。 |
| `shelf` | string | 商品を連続して並べる棚の正確なラベル。 |
| `shelves` | array | 小売店の棚割り図で、各棚を段の順に並べたもの。 |
| `sideSeats` | integer | 1 列の左右にある二つの座席ブロックそれぞれの席数。 |
| `slabThickness` | integer | 断面図に描いた材料の垂直方向の厚さ。 |
| `slackLabel` | string | 並行する作業をどれだけ遅らせても全体の終了時点が変わらないかを計算した時間の名前。「余裕時間」「フロート」など。 |
| `spend` | number | 共通の通貨基準で表した支出額。 |
| `spotRate` | number | 一つの直物為替シナリオで、外貨 1 単位に相当する自国通貨額。 |
| `stack` | integer | コンテナ積み付け区画の横方向の位置を 1 から順に数えた番号。 |
| `stacks` | integer | コンテナ積み付け区画の幅方向に並ぶ積み列の数。 |
| `stops` | array | 指定した旅程に含まれる停車地点を順に並べたもの。 |
| `strands` | array | 途切れずに続く組みひもの各ひもを区別する識別子。初期の並び順で指定する。 |
| `sheet` | object | 平らな状態の元のシートの寸法と、共通で使う正確な長さの単位。 |
| `scores` | array | 候補の各得点。 |
| `scenarios` | array | 名前を付けた稼働条件または代替予測の系列を指定順に並べたもの。 |
| `scope` | array | バーンアップチャートで各期間末に到達すべき累計作業量。期間ごとに変わる場合がある。 |
| `scopeLabel` | string | バーンアップチャートで、完了済みの作業量が最終的に到達すべき累計値の見出し。 |
| `samples` | array | 識別子付きの数値の生データと、各観測値が属するグループの正確な指定。 |
| `sampleSize` | integer | 一つの抜取検査規則で評価する互いに独立した観測値の数。 |
| `section` | string | タスクが属する区画。 |
| `sections` | array | 文書の各節または物体の輪郭の各区間を順に並べたもの。用途、内容、または実測した形状を含む。 |
| `setupDuration` | integer or number | 指定した繰り返し作業のモデルで、毎回の準備にかかる時間。 |
| `segment` | integer | 特定のモデルで固定された区分のうち、強調する区分の番号。 |
| `segments` | array | ドーナツグラフの扇形、円形の模式図で同列に並ぶ区画、寄与量の合計や件数と金額の構成を示す区分、または普及曲線で定めた母集団の各区分。 |
| `selectedIndex` | integer | 計算過程を強調する離散出力または被覆判定用の標本の番号。 |
| `sensitivities` | array | 一度に 1 項目を変える感度分析で、不確かな入力値を並べたもの。各入力について低い設定と高い設定およびそれぞれの結果を示す。 |
| `series` | array | 名前付きのグラフの各系列。カテゴリーごとに一つの値を持つ。 |
| `sequences` | array | 各記号列の全体と識別子。指定した役割と、元データ内の開始位置を含む。 |
| `sequence` | string | 一つの列として指定した、順序を含めて正確な記号の並び。 |
| `shearStress` | number | 指定した直交面の規約に基づく、符号付きの対称なせん断応力成分。 |
| `shearHeight` | integer | 指定した鍵の支持基準線から測った、内筒と外筒の境界の共通の高さ。 |
| `serviceId` | string | 指定したサービスへの正確な参照。 |
| `services` | array | カードとして描くサービス、または停止状況を示すレーンごとに識別したサービス。 |
| `sessionCount` | integer | ページの先頭から閲覧を始めたセッションの実測件数。整数で表す。 |
| `sets` | array | 名前付きの各集合。所属を示す境界線、または凡例に対応する所属情報の行として描く。 |
| `sides` | array | 比較する各側の内容。 |
| `sites` | array | 位置を指定した各拠点。取扱量の実測値、正確な勤務時間帯、UTC との時差などの属性を含む。 |
| `side` | string | 指定したチェスの局面で駒が属する陣営、または対比する二つの側のうち項目が属する側。 |
| `slopes` | array | 一つの山の各斜面として描く蓄積箇所。それぞれに 1 期間に加わる量と限界の深さを指定する。 |
| `slots` | array | カレンダーのグリッドの脇に縦に並ぶ時間枠。 |
| `softLabel` | string | 構成要素をハードとソフトに分けるフレームワークで、ソフト面の要素を示す見出し。 |
| `solutions` | array | 個々の改善機会に正確に対応付けた解決案。 |
| `species` | string | 対応している粒子の中から指定した粒子の種類。 |
| `span` | object | 順に並んだ期間の一部分。`start` と `end` に対象期間の正確な名前を指定する。 |
| `standingPercent` | integer | 項目が元の状態からどれだけ倒れずに残っているかを示す整数の割合。100 は無傷を表す。 |
| `spins` | array | 一つの軌道におけるスピンの占有状態を慣例に従って指定したもの。 |
| `spools` | array | 糸巻きとして描く各明細。最初の量と残量をそれぞれ指定する。 |
| `standard` | string | 改善の成果を維持するための標準、規則、または慣行の名前。 |
| `stage` | string | 項目が属する段階。 |
| `stages` | array | 工程、サイクル、ファネル、またはジャーニーを構成する各段階。 |
| `stageNames` | array | フレームワークで定めた各段階の見出しの訳を段階順に並べたもの。 |
| `stations` | array | 模式図に載せる名前付きの駅、または経路をたどる順に並べた各駅への正確な参照。 |
| `stackLabel` | string | 干し草の山で表した検索対象の内容。「審査したカード決済」など。 |
| `stitchCount` | integer | 指定した編み目の横列ごとに、切り出した範囲にあるループ位置の数。 |
| `start` | integer or number or string | 範囲の始点。入力どおりの日付、数値の境界、または枠の位置を示す整数の番号で表す。 |
| `startCount` | integer | 構成員が途中で増えないコホートで、最初の検査工程に到着した当初の個数。 |
| `startLabel` | string | 経路の始点の名前。到達先の `outcome` と対になる。 |
| `stateCode` | string | 指定した地図データで州を特定する 2 文字の正確なコード。 |
| `startMinute` | integer | 定期的な勤務時間帯の開始時刻。現地の午前 0 時からの経過分数で指定する。 |
| `startPercent` | number | 指定した境界の開始値をパーセントポイントで示した値。1 は 1% を表す。 |
| `states` | array | 状態機械で定めた各状態、または二つの分類を対応付けたコホートで定めた各状態。 |
| `stats` | array | 主な内容を補足する統計値。 |
| `status` | string | 状態を示す文字列。 |
| `statusLabel` | string | 状態を示す列の見出し。 |
| `staves` | array | 得点を付けた各要因を、得点に応じた高さの樽の側板で描く。最も短い板の高さが、樽にためられる水位を決める。 |
| `steps` | array | 工程を構成する各手順。 |
| `systems` | array | 人がアクセス権を持つシステム、資源、または担当業務。それぞれの権限保有者数を整数で指定する。 |
| `stones` | array | 盤面全体の正確な交点に置いた、識別子付きの黒石または白石。 |
| `strategies` | array | 提案する行動と、その行動で組み合わせる各要因への正確な参照。 |
| `safetyStock` | integer or number | 指定した在庫モデルで、入荷時に維持する予備在庫の数量。 |
| `strengths` | object | 「強み」の象限。 |
| `strings` | array | 楽器のすべての弦を順に並べ、各弦が押弦、開放、ミュートのいずれかを指定したもの。 |
| `submittedCount` | integer | 指定した審査工程に入る最初のコホートの規模。 |
| `sunElevation` | number | 壁面に直交する平面内で、水平線から上に測った太陽の角度（度）。 |
| `supplier` | string | 複数の支出カテゴリーで共通して使う、仕入先の正確な識別子。 |
| `supplierId` | string | タスクを当初割り当てた供給元への正確な参照。 |
| `suppliers` | array | 指定した一対一の担当割り当てモデルにおける、識別子付きの各供給元。 |
| `supportedCombinations` | array | 併用を認めるバージョンの正確な組み合わせを漏れなく列挙したもの。 |
| `swingLength` | integer | 蝶番で動くパネルが指定の可動範囲を回転するとき、回転軸から外端までの半径方向の長さ。 |
| `tables` | array | 指定した室内配置での各テーブル。正確な座標、床面で占める範囲、椅子の数を含む。 |
| `taktSeconds` | number | 必要数量 1 単位あたりに使える生産時間（秒）。 |
| `targetDate` | string | 独立したマイルストーンの目標として指定した日付。 |
| `tariffPeriods` | array | 1 日の共通の時刻基準に沿って途切れずに続く各時間帯と、各時間帯の正確な単価。 |
| `thickness` | number | 材料の厚み、または半径方向に測った構造の厚み。指定した長さの単位で表す。 |
| `threshold` | integer | 分布の区分または承認の境界を決める数値のしきい値。 |
| `timing` | object | すべての経過時間と、それらに共通する単位。 |
| `thresholds` | array | 測定した状態を分類するための規則上の境界値を順に並べたもの。 |
| `tiersHigh` | integer | 垂直方向に積み重ねて支えられるコンテナの最大段数。 |
| `time` | number | 明示した共通の時間軸上での観測時点または出来事の発生時点。 |
| `tooCheap` | number | ある価格を安すぎると感じる回答者の割合。 |
| `tooExpensive` | number | ある価格を高すぎると感じる回答者の割合。 |
| `topHeight` | integer | 縦型ディスプレイの上端の高さ。 |
| `tradedUnits` | integer | 観測した市場の取引時間帯で成立した取引数量。 |
| `transientRate` | number | 団体枠以外の個人客に販売した客室 1 室あたりの純貢献利益。 |
| `turns` | integer | 幾何モデルでちょうど 1 周を 1 回として数えた回転数。 |
| `variantCount` | integer | 実験で変更案を適用した群の観測対象者の総数。 |
| `variantSuccesses` | integer | 変更案を適用した群で観測したコンバージョン数。 |
| `versions` | array | ハードウェアまたはソフトウェアの各バージョンと、正確なサポート期間の境界。 |
| `verticalRise` | integer | スロープの 1 区間を進んだときの垂直方向の上昇量。 |
| `viewpoints` | array | 視線を示す断面図で指定した各観察位置。 |
| `volatility` | number | 同じ運用期間における収益率の標準偏差（%）。 |
| `volumeDivisor` | number | 指定した配送規則で容積重量 1 単位に相当する荷物の体積。 |
| `voteWeight` | integer | 名前を付けた承認者が保有する投票の重み。整数で表す。 |
| `walkSeconds` | number | 現在の手順を終えた後に作業者が移動する時間（秒）。 |
| `warpEnds` | array | 指定した部分の織組織図にある、識別子付きの経糸を順に並べたもの。 |
| `watts` | number | 設備計画で想定する電力負荷（ワット）。 |
| `weftPicks` | array | 指定した部分の織組織図で、緯糸を通す各回に識別子を付けて順に並べたもの。 |
| `subcauses` | array | 特性要因分析で、ある原因の一つ下の階層にある要因。それぞれが、その原因が発生する理由を説明する。 |
| `subject` | object | 説明または評価の対象。 |
| `subjectLabel` | string | 共通の対象に付ける見出し。 |
| `peerLabel` | string | ベンチマークで対象と比較する同種のグループの名前。 |
| `subtext` | string | 図のタイトルの下に添える 1 行。 |
| `suffix` | string | 数値の後に付ける単位や桁の大きさを表す記号。 |
| `support` | string | ジャーニーの各段階でサービス提供を支える内部の業務やシステム。 |
| `supportEnd` | string | 指定したバージョンのサポート終了日。この日はサポート期間に含めない。 |
| `supportLabel` | string | バリューチェーンの支援活動グループの訳名。各ブロックの見出しの訳と一緒に指定する。 |
| `supports` | array | 一つの対象が依存する支えの一覧。それぞれの名前、量、現在も有効か、危険にさらされているか、すでに失われたかを示す。 |
| `supportActivities` | array | バリューチェーンの支援活動を上から順に並べたもの。各活動の見出しと割合を指定する。 |
| `symbols` | array | トークン文法におけるリテラルトークン、または内部構造を解釈せずに参照する非終端記号の正確な定義。 |
| `targetLabel` | string | 指定した目標値や計画値の名前。ゲージの目標の横や、計画列の上などに表示する。 |
| `targetLevel` | string | 項目が到達を目指すレベルの正確な名前。 |
| `targetPeriod` | string | 作業の期限が属するカテゴリーの正確な指定。グラフを横切る目印で示す。 |
| `system` | object | コンテキスト図の対象となるシステム。 |
| `target` | integer or number | 測定値と比較するために指定した基準量。 |
| `targetPercent` | number | 対象期間の目標割合。`99.9` は 99.9% を表し、100% との差が許容量になる。 |
| `tieBreak` | string | 配分の計算で生じた余りが完全に等しい場合の優先順位を明示した規則。 |
| `teeth` | integer | 歯車の実際の歯数。 |
| `tags` | array | 項目に付ける丸みを帯びたタグ。 |
| `takeaways` | array | 番号を付けた重要なポイント。 |
| `tasks` | array | チェックリスト、マトリクス、スケジュールの各タスク、または完了時刻の見積もりを指定した名前付きの各作業系統。 |
| `terms` | array | 指定された式または等式の各項を、元の式を読む順に並べたもの。 |
| `text` | string | セルや注記に入れる文章。 |
| `thought` | string | ジャーニーの各段階でその人が考えること。 |
| `threats` | object | 「脅威」の象限。 |
| `tier` | integer | 強調して表示する段階の番号。 |
| `tierName` | string | 提案が属する商品構成上の階層の名前。 |
| `timeUnit` | string | 時間モデル内の量に共通して使う時間単位の名前。 |
| `timeToPlateau` | string | 項目が本格的な普及によって生産性を発揮するまでの期間。固定の尺度から選ぶ。 |
| `timeToPlateauLabel` | string | 生産性が安定するまでの期間を示す凡例の見出しの訳。段階名の訳と一緒に指定する。 |
| `timeReference` | string | 測定した出来事や観測区間の時刻を表す共通の基準。 |
| `timeRange` | object | 共通の時間軸上で選択した時間区間。始点と終点には、その軸の数値座標または正確な暦日を指定する。 |
| `timers` | array | 特定のメッセージへの参照に対応付けたタイマーの各区間。 |
| `tiers` | array | 料金の各段階。 |
| `tiles` | array | ツリーマップで値に比例する面積を持つ各区画。所属グループの名前を指定する。 |
| `title` | string | カード、ブロック、または図全体の見出し。 |
| `to` | string | 関係や指定した操作の終点となるレコードの正確な識別子。 |
| `todayDoor` | integer | カウントダウンで当日に当たる枠を 1 から順に数えた番号。 |
| `toCardinality` | string | 一つの関係に参加する `to` 側のエンティティの数。 |
| `tone` | string | 項目の意味を表す色。 |
| `topLeft` | string | 左上の象限のラベル。 |
| `topRight` | string | 右上の象限のラベル。 |
| `tools` | array | 一つの多機能ツールの各道具として描く機能。指定した普及率に応じて道具を開く。 |
| `topic` | string | マインドマップの中心となる主題。 |
| `topic` | string | 送信側が発行先とする、または受信側が読み取るチャネル。接続線上に表示する。 |
| `totalCount` | integer | 検索対象の項目の総数。整数で指定する。 |
| `totalLabel` | string | 計算で求めた合計に付けるラベル。 |
| `touchpoints` | array | ジャーニーの各段階でその人が製品と接する場所や機会。 |
| `tracks` | array | 並行して進む一連の手順をそれぞれ並べたレーン。 |
| `trackedCount` | integer | ある階層で追跡対象のグループに属する人数。整数で指定する。 |
| `trackedLabel` | string | 階層を通して割合の変化を追跡するグループの名前。 |
| `traits` | array | 比較する片側について列挙する特徴。 |
| `turn` | string | 指定した盤面の局面で次に手を指す側。 |
| `turnLabel` | string | 現在手番を迎えている側や持ち時間が進んでいる側を示す `turn` の見出し。「相手の手番」など。 |
| `transitions` | array | ある状態の正確な ID から別の状態の正確な ID への各遷移。対応付けたコホートでは件数も含める。 |
| `unalignedLabel` | string | 位置がそろっていない記号の意味を示す凡例。「不揃い」など、リクエストの言語で示す。 |
| `unavailable` | integer | メンバーの `capacity` のうち対象期間に利用できない量。休暇日数などを整数で指定する。 |
| `unavailableLabel` | string | 利用できない分の容量を示す見出し。「休暇」など。 |
| `uncapturedLabel` | string | 指定した最低価格や最も低いしきい値に届かず、どの段階にも含まれない観測件数の説明。「価格が予算を超過」など。 |
| `unknownLabel` | string | 利用できない観測値や未指定の観測値の表示名。値が 0 と判明している場合と区別する。 |
| `unions` | array | 親同士の組み合わせと、その組に属する子の正確な一覧。 |
| `unit` | string | 各値の単位。 |
| `uniformLoad` | number | モデル化した区間全体に均等にかかる荷重の大きさ。正の値で指定する。 |
| `unitDuration` | integer or number | 指定した作業モデルで、数量 1 単位を処理するのにかかる時間。 |
| `unitValue` | number | チップ、トークン、ブロックなど数えられる記号一つが表す量。各値を余りなく割り切れる量とし、接頭記号や桁の単位は各値にそろえる。 |
| `utilizationLabel` | string | 指定した容量のうち使用中または稼働中の割合を計算し、丸めて表示する欄の見出し。「稼働率（概数）」など。 |
| `unitPrice` | integer or number | 使用量の各区分または線形の費用モデルで、1 単位あたりに請求する 0 以上の金額。 |
| `variableCost` | integer | 指定した費用モデルの 1 単位あたりの変動費。通貨の補助単位で 0 以上の整数を指定する。 |
| `value` | integer or number or string | 対象の量。縮尺に合わせて描く場合は数値または整数の個数、入力どおりに表示する場合は文字列で表す。 |
| `viewportHeight` | integer | ページを最初に開き、スクロールせずに見える表示領域の高さ（ピクセル）。 |
| `valueLabel` | string | 値の上に置く見出し。バブルの大きさが示す量や、予測に対する実績の範囲などを示す。 |
| `values` | array | 列、選択肢、カテゴリー、または番号付きの標本ごとに一つずつ指定した値。 |
| `variables` | array | ブール値をとる入力の定義を指定順に並べたもの。 |
| `verdict` | string | 判断の結果として下した結論。 |
| `vertices` | array | 指定した座標系で、平面上の多角形の頂点を順に並べたもの。 |
| `via` | string | 直前の経由地点から次の地点にリクエストが到達する方法。プロトコルや所要時間を接続線に表示する。 |
| `vitalStatus` | string | 日付が不明な場合でも別途指定する、その人の生存または死亡の状態。 |
| `wait` | integer or number | 直前の活動が終了してから今回の活動が始まるまでの待ち時間。各活動の共通単位で示す。 |
| `wholeLabel` | string | 小さい数量と比較して描く全体量を示す見出し。「全データソース」など。 |
| `weakPeriod` | string | 蓄積した層のうち弱い層が追加された期間の正確な名前。該当する層の内部に目印を付ける。 |
| `weaknesses` | object | 「弱み」の象限。 |
| `weight` | integer | 重み付き合計に占める各基準の割合。整数の百分率で指定する。 |
| `weights` | array | 2 軸の平面上で指定した位置に置く、名前付きの各数量。数量の大きさに比例して計算上の重心を引き寄せる。 |
| `weekdays` | array | 月曜から日曜までの順に指定する 7 曜日の表示名。 |
| `weekdayIndex` | integer | 月曜から日曜までを順に 0～6 で表す番号。 |
| `words` | array | 元の文に現れる各単語を表記と順序を保って並べたもの。文法上の役割や係り先への参照は、モデルで使用する場合だけ含める。 |
| `winner` | string | 指定した試合結果で勝者となった出場者への正確な参照。 |
| `winnerScore` | string | 1 試合の勝者の成績。入力どおりに表示する。 |
| `workingDaysDue` | integer | 受領後に数える、算入対象となる日数。 |
| `workingWeekdays` | array | カレンダーで通常の稼働日に含める曜日を番号で指定したもの。 |
| `workstreamId` | string | 指定した作業系統への正確な参照。 |
| `x` | integer or number or string | 水平軸の位置または変位の水平成分。段階名で表すか、縮尺に合わせて描く場合は数値で表す。 |
| `voltage` | integer or number | 電位差をボルトで示した値。 |
| `width` | integer or number | 空間内の図形または描画する行ボックスの水平方向の幅。指定した座標系の単位で表す。 |
| `workstreams` | array | 並行して進める識別子付きの各作業。順に並ぶ作業場所をたどる日程をそれぞれ指定する。 |
| `xLower` | integer | 2 軸で定めた規則の適用領域の水平方向の下限。 |
| `xUpper` | integer | 2 軸で定めた規則の適用領域の水平方向の上限。 |
| `yearIndex` | integer | 投資日を起点とし、最初の年を 1 として数えた年の番号。 |
| `yLower` | integer | 2 軸で定めた規則の適用領域の垂直方向の下限。 |
| `yUpper` | integer | 2 軸で定めた規則の適用領域の垂直方向の上限。 |
| `zIndex` | integer | 位置指定したボックスが親の重ね合わせコンテキスト内で持つ CSS の重なり順。`auto` 以外の整数で明示する。 |
| `treadDepth` | integer or number | 指定した階段の各段で、踏面の奥行きを水平方向に測った距離。 |
| `top` | integer or number | 元の図版の上端から内側へ取る余白。指定した座標系の単位で示す。 |
| `waypoints` | array | 識別子付きの空間座標、または経路の仕様に従い、それらの座標への正確な参照を順に並べたもの。 |
| `xAxis` | object | 水平軸。 |
| `xReversed` | boolean | 成長率と市場占有率のマトリクスのように、水平軸の値が左に向かって増えるかどうか。元のデータとその意味は変えない。 |
| `xSplit` | number | 分割線が水平軸と交わる位置。水平軸の目盛りの値で指定する。 |
| `y` | integer or number or string | 垂直軸の位置または変位の垂直成分。段階名で表すか、縮尺に合わせて描く場合は数値で表す。 |
| `yAxis` | object | 垂直軸。 |
| `zones` | array | 数値目盛りに沿って色を付ける、名前付きの各範囲。 |
| `zone` | object | 数値目盛りの中で低すぎず高すぎない適正範囲を一つ指定したもの。ラベルと、両端の `start` および `end` を含む。 |
| `ySplit` | number | 分割線が垂直軸と交わる位置。垂直軸の目盛りの値で指定する。 |
| `lowerQuartile` | number | 指定した分布の第 25 パーセンタイル（第 1 四分位数）。 |
| `median` | number | 指定した分布の中央値。 |
| `upperQuartile` | number | 指定した分布の第 75 パーセンタイル（第 3 四分位数）。 |
| `upperMultiple` | number | マイルストーン時点での見積範囲の上限。最終値または基準値に対する倍率で示す。 |
| `lowerMultiple` | number | マイルストーン時点での見積範囲の下限。最終値または基準値に対する倍率で示す。 |
| `estimateMultiple` | number | マイルストーン時点の見積値。最終値または基準値に対する倍率で示す。 |
| `conditions` | array | 真偽で判定する各条件の名前を順に並べたもの。 |
| `rules` | array | 互いに重複しない判定ケース。各ケースに検査条件と実行する処理を指定する。 |
| `tests` | array | 順に並んだ各真偽条件について、はい（`yes`）、いいえ（`no`）、どちらでも可（`any`）のいずれかを一つずつ指定する。 |
| `sources` | array | 測定した流れの出発点の名前を順に並べたもの。 |
| `destinations` | array | 測定した流れの到達先の名前を順に並べたもの。 |
| `year` | string | 項目の年。 |
| `roles` | array | RACI マトリクスで名前を付けた責任分担上の各役割。 |
| `assignments` | array | 宣言した役割の順に責任区分の記号を並べたもの、または正確な入力ビットの組み合わせに割り当てた各ブール出力。 |
| `operator` | string | 一つの演算を指定する。論理ゲートの種類、またはドライバーツリーのノードが要因を組み合わせる演算（`times`、`plus`、`minus`、`divide`）を使う。葉ノードには必ず `none` を指定する。 |
| `outputLabel` | string | 論理ゲートの計算結果を表す出力の名前。 |
| `axes` | array | 数値で表す各次元を順に並べ、それぞれの尺度を指定したもの。 |
| `driving` | array | 明示した変更を後押しする各要因。 |
| `restraining` | array | 明示した変更に抵抗する各要因。 |
| `drivingLabel` | string | 明示した変更を後押しする要因の側の見出し。 |
| `restrainingLabel` | string | 明示した変更に抵抗する要因の側の見出し。 |
| `strength` | integer | 作用や関係の強さ。指定した順序尺度に従い整数で表す。 |
| `strengthLevels` | array | 強さの各段階の名前を最も弱いものから順に並べたもの。 |
| `placed` | boolean | 全体の構成要素として指定した部分が欠けずに所定の位置にあるかどうか。 |
| `placedLabel` | string | 所定の位置にある部分の状態を示す凡例の名前。 |
| `missingLabel` | string | 欠けている部分の状態を示す凡例の名前。 |
| `placedCount` | integer | グループのうち所定の位置にそろっている項目の数。整数で指定する。 |
| `missingCount` | integer | グループのうちまだ欠けている項目の数。整数で指定する。 |
| `missed` | integer | グループのうち締め切りに間に合わなかった項目の数。整数で指定する。 |
| `missedLabel` | string | 締め切りに間に合わなかった項目の状態名。「乗り遅れ」など。 |
| `shipped` | integer | グループのうち締め切りに間に合った項目の数。整数で指定する。 |
| `shippedLabel` | string | 締め切りに間に合った項目の状態名。「リリースに含む」など。 |
| `doneLabel` | string | 完了した手順の状態を示す凡例の名前。 |
| `pendingLabel` | string | 未完了の手順の状態を示す凡例の名前。 |
| `currentMember` | string | 持ち回りで現在の当番に当たるメンバーの正確な名前。 |
| `availableLabel` | string | 当番を担当できるメンバーの状態を示す凡例の名前。 |
| `awayLabel` | string | 不在で当番を担当できないメンバーの状態を示す凡例の名前。 |
| `threat` | string | 一連の防御策に向かって進むものとして指定した脅威。 |
| `loss` | string | 危険がすべての防御策を通り抜けたときに生じる被害。 |
| `lostLabel` | string | ファネルの段階間で脱落したものを一か所に集めて示す見出し。「除外」「不採用」など。 |
| `lossAmount` | number | 一つの事象に伴う損失額、または同じ尺度で比較できる損失量。 |
| `hazard` | object | ボウタイ分析で、被害をもたらすおそれのある危険源。 |
| `topEvent` | object | 危険源の制御を失う事象。その後に生じ得る結果とは区別する。 |
| `consequences` | array | 制御を失った事象から生じ得る各結果。 |
| `barriers` | array | 特定の原因経路または結果に至る経路に割り当てた予防策や復旧策。 |
| `path` | string | 防護策が属する原因経路または結果に至る経路の正確な識別子。 |
| `times` | array | 前の値より必ず大きい時刻を順に並べた境界値。隣り合う二つの境界で信号の各観測区間を定める。 |
| `trajectories` | array | 名前を付けたすべての段階をコホートが通る完全な経路。経路全体にわたって所属ノードと件数を正確に保持する。 |
| `vectors` | array | 共通の量を表す、名前を付けた各ベクトルの符号付き直交座標成分。共通のユークリッド尺度で描く。 |
| `flows` | array | 蓄積箇所どうし、または蓄積箇所と明示したモデル境界の間での物質の移動。それぞれを流量調節弁で識別する。 |
| `polarity` | string | 因果関係の正負。他の影響を一定にしたとき、原因の変化と同じ方向に結果が変われば正（`positive`）、逆方向なら負（`negative`）を示す。 |
| `windowSize` | integer | ある時点までの直近の値で計算する際に使う、連続した観測値の数。 |
| `window` | string | 同列の対象間のやり取りを測定するときに共通して用いる観測範囲または期間。 |
| `windowDays` | integer | 目標や許容量が適用される期間の長さ。日数を整数で指定する。 |
| `terminals` | array | 抵抗回路網の名前付きの端子。 |
| `triangles` | array | 三角形メッシュの各三角形を構成する、三つのノードへの正確な参照。 |
| `resistors` | array | 正の抵抗値を持つ識別子付きの部品と、指定した回路網で各部品が担える役割。 |
| `focalLength` | integer or number | 指定した理想光学モデルにおける焦点距離または投影面までの距離。共通の長さの単位を使う。 |
| `objectDistance` | number | 理想的な薄レンズの光学面から物体までの距離。 |
| `objectHeight` | number | 光軸から上に測った物体の高さ。レンズモデルの共通の長さの単位を使う。 |
| `exons` | array | ゲノム上のエクソンの各区間、または転写産物からそれらの区間への正確な参照を順に並べたもの。 |
| `transcripts` | array | 各アイソフォームの全体と、それぞれを構成するエクソンの正確な並び。 |
| `strand` | string | 明示した座標系の規約で、ゲノムの転写方向がプラス（`plus`）とマイナス（`minus`）のどちらかを示す。 |
| `pressure` | integer or number | 指定した熱力学的状態の圧力。 |
| `pressureUnit` | string | その状態の圧力を表すために指定した正確な単位。 |
| `volume` | integer or number | 指定した物体や物質の体積。 |
| `volumeUnit` | string | 体積を表すために指定した正確な単位。 |
| `compressionRatio` | integer or number | 気体を圧縮する前の体積を圧縮した後の体積で割った比。 |
| `heatPressureRatio` | integer or number | 指定した定容加熱の前後での圧力比。 |
| `policies` | array | 処理方針の違いを比較するために指定した各工程の一部分。 |
| `activity` | object | 現在実行中の一つのタスク。 |
| `completion` | object | 正常に完了した場合に続けて行うタスク。 |
| `handler` | object | 条件を満たしたときにイベントを処理するタスク。 |
| `cancelActivity` | boolean | タスクに関連付けたイベントが発生したとき、そのタスクを終了するかどうか。 |
| `pallet` | object | 荷物を支えるために使用できる長方形の底面領域。 |
| `cartons` | array | 1 段に配置する識別子付きの各長方形の荷物。元の寸法、平面上の位置、向きを含む。 |
| `parameter` | number | 指定した曲線の構成法で使う、単位のないパラメーター。 |
| `samplingRate` | integer or number | 等間隔で取得する単位時間あたりの標本数。 |
| `frequency` | integer or number | 単位時間あたりの繰り返し回数。 |
| `signals` | array | 識別子付きの各信号を数式で表したモデル。 |
| `density` | integer or number | 指定した均質な材料の単位体積あたりの質量。 |
| `densityUnit` | string | 単位体積あたりの質量を表すために指定した正確な単位。 |
| `baseline` | integer or number | 指定したステレオモデルでのカメラの光学中心間の距離。 |
| `backlog` | object | 処理の制約箇所の手前で項目が待機する段階。ラベルと、整数で表した待ち件数を示す。 |
| `constraint` | object | 待ち行列の項目が通過する処理上の制約箇所。ラベルと、指定した時間単位あたりの処理能力を示す。 |
| `passed` | object | 制約箇所を通過した項目が到達する段階。ラベルと、整数で表した通過件数を示す。 |
| `closed` | boolean | 現在チャネルを何も通過できず、流量がない状態かどうか。 |
| `tubes` | array | 一つのラックに並ぶ各容器。容器ごとに設定した目標値に対して、指定した値まで満たして描く。 |
| `concluded` | boolean | 指定した試験やプログラムが終了しているかどうか。 |
| `concludedLabel` | string | 終了した項目が一つでもある場合に指定する、終了状態の名前。リクエストで使う表現に合わせる。 |
| `controls` | array | 一つの対象を支える名前付きの各安全策。正常に機能しているか、断たれているかを示す。 |

## オプション

| 名前 | 型 | 意味 |
| --- | --- | --- |
| `accent` | color | テーマが設定する単一のアクセントカラー。 |
| `accents` | colors | テーマが設定するアクセントカラー。比較の各側または系列ごとに 1 色を使う。 |
| `alignment` | choice | 共通設定。テキストの配置。 |
| `avatarShape` | choice | 共通設定。アバターの形。 |
| `borderWeight` | choice | 共通設定。カードの枠線の太さ。 |
| `cardFill` | choice | 共通設定。カードの塗り。 |
| `cardShape` | choice | 共通設定。カードの角の丸みの半径。 |
| `colors` | choice | 共通設定。共通のアクセントカラー 1 色か、項目ごとの色かを選ぶ。 |
| `columns` | number | 共通設定。グリッドの列数。 |
| `finish` | choice | 共通設定。素材の質感。 |
| `iconPaint` | choice | 共通設定。アイコンの塗り。 |
| `iconShape` | choice | 共通設定。アイコンバッジの形。 |
| `iconShell` | boolean | 共通設定。アイコンバッジの周囲に白い台座を付けるかどうか。 |
| `iconSize` | choice | 共通設定。アイコンバッジの大きさ。 |
| `lineStyle` | choice | 共通設定。接続線の実線や破線のパターン。 |
| `lineWeight` | choice | 共通設定。線の太さ。 |
| `markerKind` | choice | 共通設定。マイルストーンの目印の種類。 |
| `markerSize` | choice | 共通設定。マイルストーンの目印の大きさ。 |
| `palette` | colors | 共通設定。スタイルに使う配色パレット。 |
| `shadow` | choice | 共通設定。カードの影。 |
| `spacing` | choice | 共通設定。要素間の余白。 |
| `totals` | boolean | 計算で求めた合計を表示するかどうか。 |
| `typography` | choice | 共通設定。文字サイズの段階。 |
