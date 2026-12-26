# Vocabulary

[简体中文](./zh-Hans/vocabulary.md) · [Deutsch](./de/vocabulary.md) · [Español](./es/vocabulary.md) · [Français](./fr/vocabulary.md) · [Português (Brasil)](./pt-BR/vocabulary.md) · [日本語](./ja/vocabulary.md) · [Bahasa Indonesia](./id/vocabulary.md) · [繁體中文](./zh-Hant/vocabulary.md) · [Tiếng Việt](./vi/vocabulary.md) · [한국어](./ko/vocabulary.md) · [Italiano](./it/vocabulary.md) · [Nederlands](./nl/vocabulary.md) · [Türkçe](./tr/vocabulary.md) · [Polski](./pl/vocabulary.md)

Each field or option has a shared name and meaning. The template checker reads the English tables below. It rejects unknown names, incompatible types and changes to shared options beyond the label and default.

See the [contribution guide](../CONTRIBUTING.md) to add a template, test it locally or translate it.

## Rules

- One name, one meaning. A name lists more than one type only when the meaning is the same and the shape differs: a
  `value` is a number when it is drawn to scale and text when it is shown as written.
- Before adding a name, look for one below that already covers the concept. Add a new name only for a concept nothing
  here covers, with its type and meaning, in the same change as the design that needs it.
- Headings:
  - `title` is the heading of a card, block, or the whole diagram;
  - `name` is the proper name of something that exists on its own (a person, plan, option, set, lane, or group);
  - `label` is short text on a mark that is not a card (a node, edge, bar, slice, event, stat, or axis).
- Secondary text under any of those is `description`, whatever its length; the limit and the instruction say how
  long. Short supporting phrases listed under an item are `points`.
- Names describe the role a field plays in the structure, not the canonical example's subject: `branches` and `tag`,
  not `audiences` and `channel`. A subject name is right only when the design has that subject's fixed identity (a
  named framework's blocks, preferred and avoided wording).
- A collection is the plural of what it holds (`steps`, `nodes`, `stages`). Paired roles name themselves (`pros` and
  `cons`, `dos` and `donts`), and the heading over a role or column is `<role>Label` (`prosLabel`, `statusLabel`).
- A range is `start` and `end`; an edge is `from` and `to`, naming node `id`s.
- A variant from a fixed set is `kind`; a semantic color is `tone`; a status text is `status`, with its color in `tone`.
- Shared style options come from `DESIGN_STYLE_OPTIONS`, `LINE_STYLE_OPTIONS`, `TIMELINE_STYLE_OPTIONS`,
  `GRID_STYLE_OPTIONS`, and `PERSON_STYLE_OPTIONS`, spread unchanged. A design may change only the label, to say what the
  option controls there (`Sub-item markers`), and the default, when its composition needs it (a winding roadmap path
  reads as dashed). An option no shared set holds is listed
  under Options.

## Content fields

| Name | Type | Meaning |
| --- | --- | --- |
| `ab` | string | Label of the overlap of the first and second sets. |
| `aboveLabel` | string | What a mark above a supplied reference line means, shown as its key, such as Loss-making. |
| `absoluteColumn` | boolean | Preserve the supplied column coordinate during formula copying. |
| `absoluteRow` | boolean | Preserve the supplied row coordinate during formula copying. |
| `acceptanceNumber` | integer | Largest count of observed defects allowed by a supplied acceptance-sampling rule. |
| `ac` | string | Label of the overlap of the first and third sets. |
| `accessSide` | string | Supplied wall-oriented face of a footprint from which the service zone extends. |
| `accurateWithin` | number | Supplied largest distance of a group's average miss from the centre that still counts as accurate, in the shared unit. |
| `acquisitionCost` | number | Acquisition outlay for a cohort on the same basis as subsequent contribution. |
| `active` | array | Supplied sizes of a group's items currently in progress, in the order they were started, one mark each. |
| `activeCount` | integer | Supplied whole number of a group's units in use, at most its `capacity`. |
| `actualCost` | number | Cumulative expenditure incurred by the reporting date. |
| `actualCount` | integer | Whole quantity realized on the same measurement basis as its plan. |
| `added` | integer | Supplied whole amount of work added to a scope during one period, set against the work finished in it. |
| `adoptionPercent` | number | Supplied percentage of the intended users or accounts that use a capability, where 1 represents 1%; absent means not yet available. |
| `actualMass` | number | Supplied measured mass of a parcel or package. |
| `ad` | string | Label of the overlap of the first and fourth sets. |
| `accounts` | array | Supplied identified ledger accounts used by a complete finite posting set. |
| `accountId` | string | Exact reference to the supplied ledger account receiving a posting. |
| `action` | string | What the person does at a journey stage. |
| `actors` | array | People or clients that use the system in a context diagram. |
| `adapterVersion` | string | Exact supplied adapter version reference in a simultaneous compatibility combination. |
| `adapterVersions` | array | Supplied complete labels on the adapter version axis. |
| `addressableCount` | integer | Supplied subset of records designated addressable under the stated classification. |
| `ageIndex` | integer | One-based development age within an origin cohort. |
| `ageMonths` | integer | Supplied whole months an item has existed or been outstanding. |
| `ages` | array | Supplied whole days in progress of each item currently in progress, one mark each, in the request's order. |
| `agents` | array | Supplied identified parties with a declared resource-preference model. |
| `ageRange` | object | Supplied exact-age interval selected within a declared common age axis. |
| `after` | object or string or number | The after side of a comparison, or one row's after value: a number when drawn to scale. |
| `afterLabel` | string | Name of the after side of a before/after chart, shown in its legend. |
| `aisle` | integer | One-based numbered storage aisle. |
| `aisleClearance` | integer | Supplied distance from the closed drawer front to the clearance plane along travel. |
| `aisles` | integer | Number of parallel storage aisles. |
| `aisleSpacing` | number | Distance in meters between adjacent aisle centerlines. |
| `alignedLabel` | string | What an aligned mark means, shown as its key, such as Aligned in the request's language. |
| `aliveThrough` | integer | Last supplied year a person was known alive when no death year is supplied. |
| `allocations` | array | Supplied identified shares of a complete resource bundle, assigned to parties or grouped initiatives. |
| `alternatePath` | array | Exact ordered waypoints on the alternate route between shared route endpoints. |
| `alternatives` | array | Exclusive ordered sequences of exact symbol references within a supplied grammar clause. |
| `angleUnit` | string | Supplied unit of an angular quantity. |
| `annualDemand` | number | Expected inventory units consumed in one year. |
| `answer` | string | The answer on the edge into a decision-tree node. |
| `answerSeconds` | number | Target maximum waiting time in seconds for a contact to be answered. |
| `appliedLoads` | array | Supplied loads with exact positions or footprints in a declared static model. |
| `area` | number | Supplied floor or suite area in the common spatial unit. |
| `arrival` | integer or number | Supplied arrival instant of a record in a common time coordinate. |
| `arrivalRate` | integer or number | Supplied rate of work arriving per declared time unit in a queue model. |
| `arrivals` | array | Supplied arrival times of one lane's records on a common same-day clock. |
| `aspect` | string | What a before/after row compares. |
| `artboard` | object | Supplied bounds of a declared planar artwork field. |
| `assemblies` | array | Supplied identified subassemblies and copies required in one finished assembly. |
| `assemblyId` | string | Exact reference to a supplied assembly or subassembly. |
| `assessments` | array | Unique role–candidate eligibility or readiness assessments. |
| `asset` | object | Supplied identified source graphic and its geometric dimensions. |
| `assets` | array | Financial assets available to a portfolio on a common horizon. |
| `assignedSeats` | integer | Workstations allocated to a team within a desk bank. |
| `asOf` | string | Supplied 24-hour time, HH:MM, at which a status snapshot was taken. |
| `attributes` | array | Attributes the options are compared on. |
| `atoms` | array | Supplied identified atoms in a declared finite Lewis model. |
| `atRiskLabel` | string | Key caption for the parts derived as at risk because they rest on a fragile part, such as Falls with it. |
| `atRiskTimes` | array | Supplied strictly increasing times from 0 at which a survival chart's time axis is ticked and its derived at-risk counts are tabulated. |
| `audience` | string | Who a plan or mapped service serves. |
| `averageAssets` | number | Average total assets over the reporting period. |
| `averageEquity` | number | Average equity over the reporting period on the same ownership basis as net income. |
| `axis` | object | The one named axis of a spectrum: its label and its low and high ends. |
| `averageLabel` | string | Heading of a derived average row or mark. |
| `backLabel` | string | Name of the back row of a two-row layout, holding the deliberately deferred items, such as Back burner. |
| `backstage` | string | A journey stage's service activity hidden from the customer. |
| `ballots` | array | Distinct ranked ballot records and their supplied counts. |
| `bands` | array | Ranges of a usage-priced quantity. |
| `bandwidth` | number or integer | Supplied smoothing support half-width in the observation axis's unit under a declared density model. |
| `bankTransactions` | array | Supplied bank statement entries with explicitly known reconciliation groups when present. |
| `bars` | array | Bars of a bar or column chart. |
| `base` | number | Supplied base-case outcome that sensitivity swings are measured from. |
| `baseCharge` | integer | Fixed monetary charge owed before applying any graduated usage bands. |
| `baseLabel` | string | Heading naming the base case of a sensitivity analysis, such as Base case. |
| `baselineCount` | integer | Number of initial measurements used to estimate reference process limits. |
| `basket` | string | Exact basket identity for a recorded purchase. |
| `baskets` | array | Named baskets or receipts of co-purchased products. |
| `bay` | integer | One-based pick position measured from the front cross-aisle. |
| `bays` | integer | Number of repeated work or storage positions along a bank or aisle. |
| `baySpacing` | number | Distance in meters between successive pick positions. |
| `benefit` | integer | Additive whole-unit benefit attributable to a selected project. |
| `benefitUnit` | string | Common unit of additive project benefits. |
| `better` | string | Supplied favorable direction of a metric: higher or lower. |
| `ball` | object | Supplied goalward ball reference in a declared positional field snapshot. |
| `basis` | string | Whether chart values are amounts or percentages of one whole. |
| `bearing` | integer | Supplied clockwise wind-from angle in degrees in a declared north/east plane; explicit null accompanies calm. |
| `bids` | array | Identified price and quantity orders in an allocation book. |
| `billedQuantity` | integer | Supplied whole units charged on a matched invoice line. |
| `billedUnitPrice` | number | Supplied price charged per unit on a matched invoice line. |
| `bleed` | number | Supplied artwork extension on every side beyond the final trim. |
| `bonds` | array | Supplied identified bonds between exact atoms in a declared finite model. |
| `boats` | array | Items drawn as moored boats floating on a supplied reference level, each set against it by its own supplied value. |
| `both` | integer | Population covered by exactly both declared sets in a two-set snapshot. |
| `backgroundTint` | integer or number | Supplied background component of one declared printing colorant. |
| `bc` | string | Label of the overlap of the second and third sets. |
| `before` | object or string or number | The before side of a comparison, or one row's before value: a number when drawn to scale. |
| `beforeLabel` | string | Name of the before side of a before/after chart, shown in its legend. |
| `belowLabel` | string | What a mark at or below a supplied reference line means, shown as its key, such as Profitable at this price. |
| `bestFor` | string | When an option is the right choice. |
| `billingMode` | string | How usage bands are billed. |
| `birthAssignment` | string | Explicit supplied sex assignment at birth, including a supplied statement that no assignment was made. |
| `birthYear` | integer | Supplied Gregorian year of a person’s birth. |
| `bins` | array | Supplied numeric intervals and their observation counts. |
| `binWidth` | integer | Width of each interval in an equal-width binned distribution. |
| `booked` | number | Closed bookings on the reported currency and period basis. |
| `bottomHeight` | integer | Supplied bottom height of a vertical display. |
| `breakdown` | array | Supplied sub-parts of one broken-out part of a whole, adding up exactly to that part. |
| `breakdownOf` | string | Exact label of the part of a whole that its breakdown splits. |
| `breakers` | array | Circuits of a breaker panel in numbered order, each with a supplied load against its own capacity and whether it tripped. |
| `bits` | string | Exact input-bit combination in the declared Boolean variable order. |
| `block` | string | Which fixed block of a canvas an entry fills. |
| `blockers` | array | Obstacles that together make up one barrier, each drawn as one course of a wall, from the base up. |
| `blockersLabel` | string | Name of the barrier the blockers make up, shown as the heading over them. |
| `blocks` | array | The labeled blocks of a canvas, each holding points, or the fixed elements of a named framework. |
| `boardSize` | integer | Supplied number of intersections on each axis of a complete finite board. |
| `borderWidth` | integer or number | Supplied source graphic border thickness in its declared coordinate unit. |
| `bottomLeft` | string | Label of the bottom-left quadrant. |
| `bottomRight` | string | Label of the bottom-right quadrant. |
| `bottom` | integer or number | Supplied inset from the lower source boundary in the declared coordinate unit. |
| `boundary` | object | The outer group every other group sits inside. |
| `boxes` | array | Supplied positioned opaque box footprints with exact context ancestry and source stack levels. |
| `branches` | array | Branches off a central topic. |
| `branchLabel` | string | Heading over the branch names. |
| `budget` | integer or number | Supplied spending limit for a bundle, eligible offer, or commitment ledger, in the declared amount unit. |
| `buffers` | array | Supplied safety buffers, each with a margin of headroom and the exposure pressing on it in one common unit. |
| `buffer` | integer | Whole contingency reserve declared for a plan or rollout. |
| `bufferUsed` | integer | Whole units of contingency drawn down as of a checkpoint. |
| `buckets` | array | Capped tiers filled in strict priority from one supplied amount, each taking up to its capacity before the excess passes to the next. |
| `cabinetDepth` | integer | Supplied length from cabinet back to closed front along a drawer's travel axis. |
| `calendars` | array | Identified schedules with the exact weekdays that normally count. |
| `callouts` | array | Labels pointing at parts of a subject. |
| `candidateLabel` | string | Heading over the candidate column. |
| `candidates` | array | Choices in a scored or ranked decision. |
| `candidateStarts` | array | Two supplied labeled start positions for the movable task in a comparison. |
| `capitalCall` | number | Investor capital paid into a fund during the stated period. |
| `cards` | array | Cards of a card layout. |
| `capacity` | integer or number | Explicit supplied available amount of a resource on the commitments' common basis. |
| `capacityLabel` | string | Heading naming the explicit available resource amount. |
| `cars` | array | Supplied named lift cars or banks and the exact levels they serve. |
| `cartonLength` | number | Supplied carton footprint length along the pallet length. |
| `cartonWidth` | number | Supplied carton footprint width across the pallet. |
| `cashFlows` | array | Dated monetary receipts or payments attributed to capital projects. |
| `cashReceived` | number | Actual cash collected during the period for the declared contract or complete settlement ledger. |
| `caught` | integer | Supplied whole number of counted units a safety net, control or policy stopped, beside those that got through its gaps. |
| `ceiling` | number | Limiting modeled response for a saturating channel. |
| `censored` | integer | Subjects whose observation ends without an observed event at the specified age. |
| `centerSeats` | integer | Number of seats in the central block of a row. |
| `challenges` | array | Supplied objections tied to exact supporting reasons, with their responses. |
| `changeLabel` | string | Heading over a derived change against the previous period, such as vs July. |
| `channels` | array | Named media channels with spend and modeled response parameters. |
| `cheap` | number | Share of survey respondents who consider a given price inexpensive, including too cheap. |
| `checkpoints` | array | Recorded checkpoints such as recovery copies, dated status observations, or dated forecast windows. |
| `choice` | string | Decision alternative to which an outcome belongs. |
| `choices` | array | Supplied categorical alternatives belonging to exact named dimensions. |
| `claim` | string | Supplied central proposition examined by the argument diagram. |
| `claims` | array | Supplied independent loss cases evaluated under a common per-event rule. |
| `classes` | array | Named ticket classes with face values. |
| `clientVersion` | string | Exact supplied client version reference in a simultaneous compatibility combination. |
| `clientVersions` | array | Supplied complete labels on the client version axis. |
| `cliffMonths` | integer | Months of service before the first vesting event. |
| `closePrice` | number | Supplied closing price of one observed session. |
| `closures` | array | Supplied date exceptions that suspend normally scheduled work. |
| `cohort` | string | Exact cohort for an observation. |
| `color` | string | Physical material or ingredient color represented in a cutaway, as a six-digit hex literal. |
| `combinations` | array | Named selections of exactly one supplied choice per categorical dimension. |
| `completed` | integer | Supplied whole amount of work finished during one period, removed from what is still open. |
| `commissionPercent` | number | Marginal sales commission as a percentage of credited bookings within a tier. |
| `commitments` | array | Supplied planned resource demands, which may leave capacity unused or exceed it. |
| `compartments` | array | Equal fixed-size divisions of one container, in supplied order, each holding a supplied amount drawn as counted units. |
| `capInsets` | object | Supplied source-coordinate insets defining fixed corner regions and one central stretch band on each axis. |
| `categories` | array | Ordered labels along a chart's category axis or grouped cause branches. |
| `category` | string | Eyebrow category over a card or exact category reference of a counted cause. |
| `cells` | array | Cells of a grid, each placed by `row` and `column`. |
| `children` | array | Supplied child memberships in their original order. |
| `chromosomes` | array | Supplied identified centromere-bearing homolog records in a complete illustrative chromosome complement. |
| `clauses` | array | Ordered supplied token-grammar clauses, each retaining its alternative sequences and occurrence bounds. |
| `classLabels` | object | Optional complete translations of the fixed classes in a classification chart. |
| `cliffLabel` | string | Heading naming the boundary where an ordered state can collapse abruptly into an unordered one, such as Complacency cliff. |
| `causes` | array | Causes in a cause-and-effect analysis, grouped under a category or naming exact paths to a loss-of-control event. |
| `center` | string | Label drawn at the middle of a ring, overlap or proposed-change panel. |
| `cd` | string | Label of the overlap of the third and fourth sets. |
| `centerLabel` | string | Heading naming what `center` is, such as a shared goal. |
| `championLabel` | string | Heading naming the overall winner's title in an elimination bracket, such as Champion. |
| `change` | string | A metric's supplied change, shown as written. |
| `changeovers` | array | Supplied directed setup durations between exact operating states. |
| `changes` | array | Before/after rows. |
| `attacks` | array | Supplied ordered musical attacks with durations in the declared beat unit. |
| `barres` | array | Supplied single-finger spans across exact instrument strings at one fret. |
| `baseId` | string | Exact source face anchoring the declared polyhedral fold orientation. |
| `characteristics` | array | Supplied technical characteristics whose relationships and pairwise correlations are shown. |
| `characteristicId` | string | Exact reference to a supplied technical characteristic. |
| `characteristicIds` | array | Exact references to the supplied technical characteristics in an unordered correlation pair. |
| `check` | object | The decision a retry flow loops on. |
| `checked` | boolean | Whether a task is done. |
| `chasm` | string | Note on the gap between early adopters and the early majority of an adoption curve. |
| `chip` | string | Short chip text on a step. |
| `chipKind` | string | What a step's chip holds. |
| `code` | string | The short code of a mark, one letter or digit, naming an entry of `codes`. |
| `codes` | array | The key of a coded grid: each code with what it means. |
| `cohorts` | array | Groups that started together, each with its starting count and the members it retains in each later period. |
| `colorants` | array | Supplied complete identified printing-ink components under the declared separation model. |
| `column` | integer or string | Cell column: a zero-based index or exact supplied column identity, as declared by the contract. |
| `committed` | number | Additional committed pipeline, exclusive of already booked business. |
| `comparisonLabel` | string | Exact display name of the supplied comparison group or series. |
| `comparisonValue` | number | Supplied contemporaneous value for the comparator on the same observation basis. |
| `componentUses` | array | Supplied per-copy component quantities in identified subassemblies. |
| `containers` | array | Identified boxes with tier, stack and discharge destination. |
| `contracts` | array | Named commercial agreements with notice and renewal dates. |
| `contribution` | number | Supplied product contribution after variable costs in the same monetary unit as revenue. |
| `controlCount` | integer | Total observed control-arm subjects in an experiment. |
| `controlSuccesses` | integer | Observed conversions in the control arm. |
| `coreRadius` | number | Supplied radius of the core's outer surface, below any wound stock. |
| `correlation` | number | Return correlation coefficient between the two declared assets. |
| `cost` | integer or number | Investment required by an indivisible project or comparable total amount of a supplied offer. |
| `costCells` | array | Supplied complete cost observations across explicitly identified scenario–option pairs. |
| `courses` | array | Supplied identified cropped yarn-course occurrences in their declared order. |
| `columnAxis` | string | Label of the column axis. |
| `columns` | array | Columns of a table or grid. |
| `components` | array | Parts of one assembly, or parts listed inside a layer. |
| `coefficients` | array | Supplied ordered linear coefficients corresponding exactly to the named X and Y variables. |
| `conclusion` | object | The finding drawn from a subset of supplied nodes: its label and its member nodes in loop order. |
| `constraints` | array | Supplied named linear inequalities defining a continuous feasible domain. |
| `contours` | array | Supplied identified closed target boundaries under an explicitly declared spatial model. |
| `cons` | array | Points against. |
| `consLabel` | string | Heading over the points against. |
| `consumers` | array | Nodes that read from a hub. |
| `contenderLabel` | string | Heading naming who competes for a fixed number of slots, such as Candidates or SKUs. |
| `contenders` | array | Exact supplied names competing for a fixed `capacity` of slots, those the request places listed first. |
| `continuation` | array | Steps after a retry check passes. |
| `condition` | string | Supplied phenotype whose observed status is keyed across people. |
| `consultandId` | string | Exact reference to the supplied person seeking counseling. |
| `count` | integer | Number of supplied observations or members in an interval, cohort, category combination or complete trajectory, units in a complete hundred-unit composition, explicitly supplied tokens at a Petri place, shared electron pairs in a declared Lewis bond, or consecutive symbols consumed or emitted by a declared operation. |
| `countLabel` | string | Heading over supplied counts, such as starting members beside cohort rows. |
| `counts` | array | Supplied observation counts in consecutive, equal-width distribution intervals. |
| `cutoff` | integer | Latest included elapsed time for a declared dispatch. |
| `days` | number | Elapsed days in the current state. |
| `deadline` | integer | Supplied latest elapsed time to finish all required tasks under the declared model. |
| `deals` | array | Chronological closed sales credited to the same commission period. |
| `defectPercentages` | array | Supplied population defect percentages on the 0–100 scale for a fixed sampling rule. |
| `deliverySite` | object | Supplied coordinates and label for the final shipment destination. |
| `demand` | integer | Forecast units of transient demand in a capacity period. |
| `peakDemand` | number | Supplied forecast peak a resource must carry, in the same unit as its `capacity`. |
| `demandLabel` | string | Heading naming what the supplied peak demands measure, such as Forecast peak demand. |
| `devices` | array | Installed equipment with rack positions and electrical load. |
| `dimensionUnit` | string | Supplied common linear unit for the exterior dimensions of packages. |
| `directDistance` | number | Supplied distance from one origin to the receiving site on its direct route. |
| `dispatches` | array | Supplied named departures with cutoffs on a common clock. |
| `displayDistance` | integer | Supplied horizontal position of the display on a shared section axis. |
| `displayPlane` | object | Supplied locations and vertical limits of a display within a sightline section. |
| `distance` | integer | Supplied backward byte offset from the current output position in a declared literal/copy decoding model. |
| `densityModel` | string | Explicit supplied mathematical smoothing model; distinct from observed values and an inferred population distribution. |
| `correlations` | array | Supplied qualitative correlations between exact technical characteristic pairs. |
| `coverage` | string | Explicit declaration of supplied observations' completeness and, where relevant, initial condition. |
| `crossings` | array | Supplied local over/under strand-crossing operations in source order. |
| `crossoverLabel` | string | Caption for the first period whose derived growth reaches the deposits paid in, such as Growth overtakes contributions. |
| `criteria` | array | What candidates or options are rated on. |
| `critical` | number | Supplied level at which an accumulating store becomes unstable, on the same scale as what it holds. |
| `currentLabel` | string | Name of the supplied current or assessed values, such as the current mark in a maturity key. |
| `currentLevel` | string | Exact name of the supplied level an item is currently assessed at. |
| `currentStage` | string | Exact title of the supplied stage a journey has reached. |
| `currentMarker` | object | The exact current level and the caption that marks it. |
| `cta` | string | Call-to-action text on a pricing tier. |
| `cycles` | array | Successive improvement cycles in time order, each with its period, the level it reached and the standard that held it. |
| `customerNeeds` | array | Supplied customer needs with their explicit relative importance weights. |
| `cut` | object | Supplied through-cut polygon in the final folded sheet's coordinate frame. |
| `dataType` | string | The type of a data field, as written (uuid, text, timestamp). |
| `date` | string | When something happens, as written. |
| `dateLabel` | string | Heading over the date column. |
| `delta` | number | Change of a stat. |
| `deltaUnit` | string | Unit of a stat's change. |
| `department` | string | Department a member belongs to. |
| `deathYear` | integer | Supplied Gregorian year of a person’s death. |
| `delay` | string | Supplied amount by which a delayed item runs late, as written, such as 2 wk. |
| `deceased` | boolean | Explicit supplied deceased status. |
| `departure` | number | Supplied departure instant of a matched record in a common time coordinate. |
| `departments` | array | Departments under a leader. |
| `denominators` | array | Supplied total counts aligned one-for-one with indexed numerators or categories. |
| `denominator` | integer | Supplied total unit count forming the basis of an exact share; explicit null means the total is unknown. |
| `description` | string | Secondary text under a title, name, or label. |
| `depth` | integer or number | Supplied horizontal extent along the second axis of a room or furnishing footprint. |
| `destination` | object | Supplied position an entry moves to, by `x` and `y` on the same axes as its current position. |
| `detailLabel` | string | Heading over what each branch tailors from the shared subject. |
| `detractorsLabel` | string | Translated name of a Net Promoter Score's detractors, who score 0 to 6. |
| `dimensions` | array | Named categorical factors with their supplied alternatives. |
| `direction` | string | Which way something goes: whether a stat went up, down, or stayed, or which side, up or down, a stream leaves a flow toward. |
| `downLabel` | string | Name of the supplied class of streams that leave a flow downward. |
| `distanceFromStart` | number | Supplied distance of a stop from the first stop along its line, in `distanceUnit`; 0 for the first stop. |
| `distanceUnit` | string | Supplied unit shared by the route distances. |
| `distribution` | number | Amount returned in cash to fund investors during the period. |
| `doLabel` | string | Heading over the dos. |
| `dontLabel` | string | Heading over the don'ts. |
| `dropLabel` | string | Heading naming a derived, rounded share each stage loses from the previous one, such as Lost vs previous stage, rounded. |
| `donts` | array | Things to avoid. |
| `dos` | array | Things to do. |
| `doors` | array | Numbered slots of a countdown in order, each opened once its work is done. |
| `dropped` | array | Supplied sizes of a group's items dropped or missed, one mark each. |
| `drawerDepth` | integer | Supplied length of a drawer along its translation axis. |
| `drawerHeight` | integer | Supplied vertical height of a drawer. |
| `drawers` | array | Drawers of a cabinet from the top down, one per category, each with a supplied whole count. |
| `drawerTravel` | integer | Requested drawer translation measured from the fully stowed position. |
| `drawerWidth` | integer | Supplied drawer width perpendicular to its travel axis. |
| `drivingForces` | array | Explicitly supplied qualitative factors supporting a proposed change. |
| `drivers` | array | Forces that turn a flywheel. |
| `driverId` | string | Exact supplied identity of the driving component in a declared mechanical transmission. |
| `driverLength` | integer | Supplied upper driver-pin length in the declared spatial unit. |
| `duration` | integer or number | Supplied elapsed time of an activity in one common unit. |
| `durations` | array | Supplied elapsed times in the same order as the activities they measure. |
| `demandRate` | integer or number | Supplied rate at which a modeled stock is consumed per stated time unit. |
| `deposit` | number | Supplied equal amount added at the start of every period of a compounding balance. |
| `depositLabel` | string | Heading naming the money paid into a compounding balance, such as Your contributions. |
| `depletionLabel` | string | Heading naming the derived moment a capacity drawn down at its current rates runs out, such as Hours run out. |
| `durationLabel` | string | Heading naming what drawn durations show, such as Average days in stage. |
| `durationUnit` | string | Exact common unit in which elapsed durations are supplied. |
| `earliest` | integer | Supplied earliest elapsed finish in a three-point estimate. |
| `earliestDate` | string | Supplied earliest delivery date in an explicitly recorded forecast window. |
| `elapsed` | integer | Supplied time already passed since the start of consecutive durations, in their common unit. |
| `earnedValue` | number | Cumulative budgeted value of work performed by the reporting date. |
| `edgeLabel` | string | What a drawn link between nodes means, shown as its key, such as Integrated or Shared accounts. |
| `edges` | array | Links between nodes. |
| `effect` | object | The problem or outcome a cause-and-effect analysis explains. |
| `effectiveDate` | string | Supplied date on which a recorded event or change took effect. |
| `effectLabel` | string | Short name of the observed outcome in a counted cause-and-effect diagram. |
| `elements` | array | Members of a set or overlap. |
| `end` | integer or number or string | End of a range: a date as written, a numeric bound, or an integer slot index. |
| `exposure` | number | Supplied pressure or demand against a safety buffer's margin or a risk's limits, in the same unit. |
| `exposureLabel` | string | Heading naming what the exposures measure, such as Downside EBITDA hit. |
| `risks` | array | Supplied risks, each with its appetite, tolerance and capacity limits and current exposure in one common measure. |
| `appetite` | number | Supplied upper limit of the risk an organization actively accepts, in the exposure's measure. |
| `tolerance` | number | Supplied upper limit of acceptable variation beyond a risk's appetite, in the exposure's measure. |
| `endLabel` | string | Name of where routes finish, the counterpart of `startLabel`. |
| `endMinute` | integer | Local minute from midnight when a recurring working window closes. |
| `endPercent` | number | Ending value of a supplied boundary in percentage points, where 1 represents 1%. |
| `energyReference` | string | Supplied common reference for energy coordinates. |
| `entries` | array | Records of a list, timeline, ranking, or named ordinal scale. |
| `entrances` | array | Supplied parallel gates people pass through, each with its queue waiting now, the count it admitted in a counting window, and whether it is closed. |
| `entities` | array | Entities of a data model, each drawn as a box listing its fields. |
| `endpoints` | array | Supplied spatial start and end points of a connection or route. |
| `entity` | string | `id` of the entity a field belongs to. |
| `equipment` | array | Supplied identified equipment footprints and required service zones in a declared floor. |
| `eventCount` | integer | Observed events at a given follow-up age among subjects still at risk. |
| `eventDate` | string | Supplied exact calendar date when the named change takes effect. |
| `eventLabel` | string | Short label of a supplied event or change drawn at its boundary. |
| `events` | array | Points or explicitly bounded intervals on a timeline. |
| `evidence` | string | Supplied observation or source proposition supporting an argument, including an observed proposition whose conditional likelihood ratio is modeled. |
| `evidenceRecords` | array | Supplied records with exact single-parent evidence provenance. |
| `excessLabel` | string | Heading naming the derived amount by which planned commitments exceed capacity. |
| `expectedReturn` | number | Expected asset return in percent on the declared horizon. |
| `expensive` | number | Share of survey respondents who consider a given price expensive, including too expensive. |
| `experiments` | array | Supplied proposed tests attached to exact proposed solutions. |
| `expiryYear` | integer | Calendar year in which a lease expires. |
| `externals` | array | Systems outside the one in scope that it uses or that call it. |
| `entrants` | array | Supplied identified competitors in a declared complete tournament bracket. |
| `electronPairs` | array | Supplied identified nonbonded two-electron occurrences attached to exact atoms. |
| `exclusion` | object | Supplied reserved region unavailable to inline text in a declared flow model. |
| `eyeDistance` | integer | Supplied horizontal position of an eye on a shared section axis. |
| `eyeHeight` | integer | Supplied eye height in a sightline section. |
| `facings` | integer | Number of visible adjacent packs in a product run. |
| `factor` | number | Supplied multiplicative change in a measured quantity per complete interval. |
| `factors` | array | Identified internal and external factors referenced by proposed strategies. |
| `faces` | array | Supplied identified polyhedral face panels at exact planar cell positions. |
| `failedSupplierId` | string | Exact reference to the supplier removed from the assignment model. |
| `failure` | string | What went wrong at the one stage a process marks as broken. |
| `firstAcceptedCount` | integer | Original cohort members cleared on their first review. |
| `firstCompletion` | integer | Supplied elapsed time of the first completed recurring action. |
| `firstDue` | integer | First supplied due time measured from the start of a recurring-work window. |
| `firstOnly` | integer | Exclusive population belonging only to the first set in a coverage snapshot. |
| `floats` | array | Supplied amounts that hold a subject up against its `commitments`, on one basis. |
| `floor` | string | Exact floor carrying the declared lease. |
| `floors` | array | Bottom-to-top levels in a property with their rentable areas. |
| `focusLabel` | string | Exact label identifying the one supplied observation to emphasize. |
| `foreignAmount` | integer | Supplied foreign-currency notional to settle under a declared comparison. |
| `foreignUnit` | string | Exact name of one foreign-currency unit in a stated settlement model. |
| `forwardRate` | number | Supplied domestic amount per foreign unit for a declared fixed-rate settlement. |
| `fragments` | array | Supplied identified daughter-strand intervals on declared schematic replication-fork stations. |
| `fragile` | string | Exact name of the one supplied part whose failure the diagram traces. |
| `fragileLabel` | string | Key caption for the supplied fragile part, such as Single point of failure. |
| `formalCharge` | integer | Supplied atom charge under a declared Lewis electron-allocation convention. |
| `frame` | string | Supplied observation-frame convention identifying the event at which positions are observed. |
| `frames` | array | Frames lifted from a hive box in the request's order, one per team or resource, each with a supplied load percentage of its own capacity. |
| `frictions` | array | Supplied friction points along an ordered journey in stage order, at most one per stage, each naming its stage, its cause and the percentage of arrivals lost there. |
| `finger` | integer | Supplied playing-hand finger number at an instrument contact. |
| `folds` | array | Supplied ordered sheet folds under the declared folding convention. |
| `forecastDates` | array | Recorded expected milestone dates in exact one-to-one order with reporting dates. |
| `gates` | array | Decision points between consecutive stages, each naming the decision and its criterion for passing. |
| `gears` | array | Supplied identified gears with their actual tooth counts. |
| `grade` | string | Exact compensation grade for an incumbent pay observation. |
| `grades` | array | Ordered compensation grades with salary ranges. |
| `grants` | array | Equity awards with individual share quantities and vesting schedules. |
| `groupRate` | number | Net contribution per room allocated to a proposed group. |
| `handleSeconds` | number | Mean time in seconds an offered contact occupies one agent. |
| `hedgedAmount` | integer | Supplied whole units of a foreign-currency notional covered by a fixed-rate contract. |
| `highPrice` | number | Supplied session high in the common price unit. |
| `holders` | array | Supplied existing holders of whole units of a single ownership class. |
| `holdingPercent` | number | Annual holding cost expressed as a percentage of unit value. |
| `holes` | array | Supplied items each drawn as one golf hole: the planned count as par, the actual count as strokes. |
| `holeRadius` | number | Supplied radius of each circular hole in a mounting pattern. |
| `horizonLength` | integer | Supplied duration of a model window from time zero. |
| `horizontalRun` | integer | Supplied horizontal distance along one ramp section. |
| `hubDistance` | number | Supplied distance from a shipment origin to the transfer hub. |
| `hypothesis` | string | Supplied proposition contrasted with its exact complement in a binary probability model. |
| `hypotheses` | array | Supplied peer propositions to investigate, without asserting that they are established causes. |
| `fail` | string | Label of a check's failing path. |
| `feature` | string | The feature a table row describes. |
| `features` | array | Features of a product, plan, or card layout. |
| `feeling` | string | How the person feels at a journey stage. |
| `feelingLabel` | string | Words for that feeling. |
| `fields` | array | Fields of a data model naming their entity, or ordered fields of a protocol frame with supplied lengths. |
| `flagged` | boolean | Whether an item carries the design's supplied flag mark, explained by `flagLabel`. |
| `flagLabel` | string | What the flag mark on flagged items means, shown as its key. |
| `footer` | array | The closing row of a table, one supplied value per column, such as totals. |
| `fixedCost` | integer | Supplied nonnegative fixed cost in whole monetary subunits for a declared cost model. |
| `focus` | string | Exact label of the one part a chart singles out, such as the share shown in each donut's centre or the item whose row a relationship matrix highlights. |
| `footnote` | string | Source or remark under an item. |
| `foundCount` | integer | Supplied whole number of the relevant items in a searched pool that were found. |
| `foundLabel` | string | What the found relevant items in a searched pool are, such as Flagged by the rules. |
| `foundation` | object | The base under pillars. |
| `from` | string | Exact identifier of the source record for a relation or declared operation. |
| `fullSupportEnd` | string | Exclusive calendar end of full support, after which maintenance support begins. |
| `extendedSupportEnd` | string | Exclusive calendar end of optional paid extended support, which follows a version's `supportEnd`. |
| `fromCardinality` | string | How many of the `from` entity take part in a relationship. |
| `frontLabel` | string | Name of the front row of a two-row layout, holding the items being pushed now, such as Front burner. |
| `frontstage` | string | A journey stage's service activity visible to the customer. |
| `growthLabel` | string | Heading naming what compounding has added to a balance beyond its deposits, such as Investment growth. |
| `group` | string | The group an item belongs to. |
| `goods` | array | Supplied identified resources with their complete available quantities and units. |
| `goal` | string | The overarching goal a set of objectives serves. |
| `goals` | array | Supplied goals that amounts are set aside for, each with the amount reached and its target in one common unit. |
| `gender` | string | Explicit supplied gender category. |
| `gapLabel` | string | Name of the distance between a current and a target state, shown beside the bracket that spans it. |
| `gaps` | array | Supplied gaps in a safety net's coverage, each with the exposure it leaves open and the count of units that got through it. |
| `groups` | array | Groups that hold items. |
| `handoffs` | array | Transfers between consecutive stages, in order and one fewer than the stages, each naming the handoff and the supplied count lost at it. |
| `headline` | object | The leading stat. |
| `hardLabel` | string | Heading naming the hard elements of a framework that splits its elements into hard and soft groups. |
| `heat` | string | Intensity of a grid cell. |
| `height` | integer or number | Supplied vertical extent of a spatial shape in its declared coordinate unit. |
| `heightLabel` | string | Heading naming the second quantity a part's solid height shows beside its `value`, such as Growth or Risk score. |
| `heightUnit` | string | Common unit of the `heightValue`s. |
| `heightValue` | number | A part's second quantity, drawn to scale as its solid's height from zero beside the `value` its angle or area shows. |
| `hydrogens` | integer | Explicit attached-hydrogen count shown as declared chemical shorthand. |
| `forecastLabel` | string | Heading over the forecast span of a chart that continues an actual history. |
| `forecast` | object | Paired forecast designation: the exact first period as `start` and its displayed `label`. |
| `foreground` | object | Supplied identified topmost artwork footprint under the declared painting convention. |
| `foregroundTint` | integer or number | Supplied foreground component of one declared printing colorant. |
| `hero` | object | The emphasized lead card. |
| `high` | string | Label of an axis's high end. |
| `highInput` | string | Supplied high setting of an input tested in a sensitivity analysis, such as +10%. |
| `highValue` | number | Supplied outcome at an input's high setting. |
| `highlight` | object | Which item is emphasized, and the badge it carries. |
| `hops` | array | Stops a request makes, in order. |
| `horizon` | string | Which roadmap horizon an item is in. |
| `horizons` | array | The fixed horizons of a growth-horizons model, in order. |
| `hourglasses` | array | Finite allowances drawn side by side as hourglasses, each with its total and the amount used. |
| `hub` | object | The center everything else connects to. |
| `hurdles` | array | Obstacles met in order on the way to a goal, each drawn as a hurdle as tall as its score. |
| `housings` | array | Tracked items, each drawn as a signal housing with lamps lit from the bottom to its score. |
| `icon` | string | Icon id. |
| `id` | string | Identifier that edges and parents refer to. |
| `importance` | integer | Supplied dimensionless relative importance weight of a customer need. |
| `inset` | number | Supplied uniform distance inward from the trim boundary to the safe area. |
| `instrument` | string | Supplied named unpitched musical instrument. |
| `inbound` | boolean | Whether the link of a context node points toward the system. |
| `hiddenLabel` | string | What the relevant items in a searched pool that were not found are, such as Still undetected. |
| `inCount` | integer | Supplied whole number that came into a population during one period, such as hires or customers won. |
| `inLabel` | string | Name of what comes into a population each period, such as Hires, the counterpart of `outLabel`. |
| `inService` | string | Label of the supplied item a constrained resource is serving now, apart from the items queued for it. |
| `initiatives` | array | Work items placed on a roadmap. |
| `input` | object | Named sampled sequence supplied as the source of a discrete transformation. |
| `inputs` | array | Resources, data or requests consumed by a transformation, or ordered named boolean inputs of a gate. |
| `intensity` | integer or number | Supplied incident physical intensity under a declared unit and propagation model. |
| `intervalDays` | integer | Supplied whole number of days between consecutive copies a retention tier keeps. |
| `intervalLength` | integer | Common elapsed duration of each observed operating interval. |
| `introduced` | array | Supplied work added when a plan or scope is revised. |
| `introducedLabel` | string | Heading naming work added to a revised plan or scope. |
| `inputsLabel` | string | Heading over a transformation's inputs. |
| `inflows` | array | Supplied amounts entering a loop's states from outside it, each naming its state, where it comes from and how much. |
| `inflow` | number | Supplied amount arriving in one period, set against that period's `capacity`. |
| `inflowLabel` | string | Heading naming what arrives each period against a capacity. |
| `inlet` | object | The supplied amount entering a linear flow before any loop returns part of it, with its label and description. |
| `issuedCount` | integer | Total units withdrawn from the available receipt lots under the specified issuing order. |
| `issuedShares` | integer | Supplied whole ownership units added in the declared issuance. |
| `issues` | array | Supplied hidden problems, each with a size in one common unit and the whole months it has been hidden. |
| `jobs` | array | Ordered arrivals with service durations for a single processor. |
| `inviteCount` | integer | Supplied whole number of invitations sent to one generation of an invitation or referral loop, of which its `value` accepted. |
| `inventoryDays` | number | Average days inventory remains on hand. |
| `investment` | number | Positive initial capital outlay, debited at project inception. |
| `itemLabel` | string | Heading over the item column. |
| `items` | array | Records placed into roadmap horizons. |
| `journalEntries` | array | Supplied identified journal entries whose complete debit and credit postings balance within the declared model. |
| `entryId` | string | Exact reference to the supplied journal entry containing a posting. |
| `itinerary` | array | Supplied ordered travel legs on exact named routes between station references. |
| `kernel` | object | Named sampled response sequence convolved with a supplied input sequence. |
| `kerf` | number | Supplied full material-removal width centered on a cut path in the declared spatial unit. |
| `kind` | string | A variant from a fixed set. |
| `kindCounts` | array | Supplied whole numbers of survey answers classifying one item into each of a framework's fixed kinds, in kind order. |
| `kinks` | array | Supplied blockers along one flow in the order it meets them, each stopping a percentage of the flow that reaches it. |
| `kinds` | array | Supplied translated names and descriptions for a framework's fixed kinds, in kind order. |
| `keys` | array | Supplied complete key-support profiles in the original chamber order. |
| `keyLifts` | array | Supplied key support heights in the original ordered pin chambers. |
| `keyResults` | array | Measured key results of OKR objectives, each naming its objective in `group` with its start, current value and target. |
| `label` | string | Short text on a mark that is not a card. |
| `latestDate` | string | Supplied latest delivery date in an explicitly recorded forecast window. |
| `ledgerEntries` | array | Supplied ledger receipt entries with explicitly known reconciliation groups when present. |
| `leftLabel` | string | Name of the first or left side of a paired comparison. |
| `leftSampleCount` | integer | Measured sample count on the left side of one paired segment. |
| `leftSuccessCount` | integer | Count of measured successes on the left side of one paired segment. |
| `limit` | number | Supplied coverage maximum per event after retention. |
| `latest` | integer | Supplied latest elapsed finish in a three-point estimate. |
| `layout` | string | Exact supplied furniture or stock configuration to which a placement belongs. |
| `lane` | string | The lane an item sits in. |
| `laneLabel` | string | Heading over the lane column. |
| `lanes` | array | Rows of a swimlane layout. |
| `landingDepth` | integer or number | Supplied extent of an upper stair landing along the flight's horizontal direction. |
| `later` | string | Note under the later horizon. |
| `layer` | string | The layer an item sits in. |
| `layers` | array | Stacked levels of a system. |
| `leader` | object | The person at the top of an organization. |
| `leadTime` | integer or number | Supplied elapsed time between an order and its receipt in a declared inventory model. |
| `leanPercentage` | number | Supplied signed sideways offset of a stacked item's centre from the centre of the item beneath it, as a percentage of that item's half-width; negative toward the left. |
| `leases` | array | Complete set of occupied suites in a property rent roll. |
| `left` | object or integer or number | The left side, or a supplied left-boundary inset in the declared coordinate unit. |
| `leftSupport` | integer | Horizontal position of the left support relative to the platform origin. |
| `legs` | array | Contiguous transport movements between successive handover points. |
| `length` | integer or number | Supplied physical length of a modeled span. |
| `lift` | integer | Supplied upward displacement of a modeled load in the declared length unit. |
| `level` | string | Exact name of the supplied ordinal rating a grid cell carries. |
| `levelLabel` | string | Heading naming what an ordinal scale's levels rate, such as Maturity, shown over its key. |
| `levelNames` | array | Names of an ordinal scale's levels. |
| `letters` | array | Terms of an acronym in spelling order, each drawn as its initial letter. |
| `levels` | array | Ordered levels of a pyramid or maturity scale, or explicitly supplied scalar contour thresholds. |
| `likelihoodRatio` | number | Supplied conditional evidence probability ratio for a proposition versus its complement. |
| `ligands` | array | Supplied distinct substituents at one declared tetrahedral stereogenic center. |
| `latitude` | number or integer | Supplied geographic latitude in the declared angular unit and projection model. |
| `lineItems` | array | Matched quoted and billed quantities and unit prices for identified invoice lines. |
| `loadAmount` | number | Magnitude of a supplied force or weight in the declared load unit. |
| `loadPercent` | number | Supplied load as a percentage of an item's own capacity, where 100 means exactly at capacity and above 100 overloaded. |
| `loadLabel` | string | Heading naming what the supplied `loadPercent` values measure, shown on their axis, such as Team utilization. |
| `losses` | array | Supplied named amounts, each reducing the level of the stage it names, drawn in supplied order. |
| `lossPercent` | integer | Supplied whole percentage of the flow arriving at a blocker that it stops, where 20 means 20%. |
| `loadIntervals` | array | Supplied time spans of constant power usage under exact schedule identities. |
| `loadPosition` | integer | Horizontal position of an applied force relative to the platform origin. |
| `locations` | array | Service locations with coordinates and observed local demand. |
| `lots` | array | Dated and labelled receipts of interchangeable units in the order they can be issued. |
| `longitude` | number or integer | Supplied geographic longitude in the declared angular unit and projection model. |
| `locations` | array | Named consecutive work locations ordered by their position along a declared progression. |
| `loop` | string | Which loop a stage belongs to. |
| `loopCount` | integer | Supplied number of times a route goes back over the same ground (rework rounds, resubmissions, repeat contacts). |
| `loops` | array | Loops of a two-loop cycle, including exact closed directed edge sequences of a signed causal model. |
| `loadUnit` | string | Unit of a supplied physical load, distributed or concentrated as declared, distinct from the span's length unit. |
| `localTime` | integer | Supplied local-clock coordinate queried against declared exact-time phases and offsets in one common time unit. |
| `load` | integer | Supplied resisting force of a declared lifting model. |
| `loads` | array | Supplied complex electrical loads, retaining exact resistance and reactance values. |
| `low` | string | Label of an axis's low end. |
| `lowInput` | string | Supplied low setting of an input tested in a sensitivity analysis, such as -10%. |
| `lowPrice` | number | Supplied session low in the common price unit. |
| `lowValue` | number | Supplied outcome at an input's low setting. |
| `machineSeconds` | number | Unattended equipment time in seconds after manual loading. |
| `manualSeconds` | number | Time in seconds spent by an operator at a station. |
| `marks` | array | Coded marks of a grid, each placed by `row` and `column`. |
| `markValue` | integer | Supplied whole number of members each identical mark of a unit chart stands for. |
| `marginLabel` | string | Translated name of a value chain's margin, given with the other translated group names. |
| `marginPercent` | number | Supplied margin as a percentage of the same whole as the activity shares, where 1 represents 1%. |
| `margin` | number | Supplied headroom of a safety buffer, in the same unit as its exposure. |
| `massUnit` | string | Supplied common unit for actual, dimensional, and billed mass. |
| `majorityLabel` | string | Name of the derived count of the fewest largest holders whose combined share is more than half a whole, such as Bus factor. |
| `maturities` | array | Ordered terms of a rate curve from shortest to longest, each a label and its term in years as `x`. |
| `maturity` | number | Principal of a fixed book of obligations due within the supplied period. |
| `maximum` | integer or number | Supplied upper limit of the quantity depicted. |
| `maxLeadTime` | integer | Inclusive maximum accepted lead time in whole days under a quote comparison. |
| `measureLabel` | string | Exact display name of the supplied measure represented by the recorded counts. |
| `members` | array | People in departments, exact member identifiers in a set, or named approvers with voting weights. |
| `merges` | array | Supplied joins of a hierarchical clustering in the order they happen, each naming its two members and the distance at which they join. |
| `maxOccurs` | integer | Inclusive maximum total permitted occurrences of a supplied grammar clause. |
| `midpoint` | number | Policy reference inside a supplied salary range. |
| `middleLabel` | string | Caption of the deliberately empty middle between two weighted ends, such as Nothing in the middle. |
| `minimum` | integer or number | Supplied lower bound of a quantity, price-break lot or policy band. |
| `minimumLabel` | string | Name of the supplied minimum drawn as a floor line, such as Covenant minimum. |
| `minimumReturn` | number | Supplied lowest marginal return worth continuing, as outcome gained per unit of added spend in the same unit (1 is break-even). |
| `minute` | integer | Whole local clock minute since midnight in an observed demand record. |
| `mostLikely` | integer | Supplied modal elapsed finish in a three-point estimate. |
| `minOccurs` | integer | Inclusive minimum total permitted occurrences of a supplied grammar clause. |
| `messageId` | string | Exact reference to a supplied message. |
| `messages` | array | Messages between participants, in the order they are sent. |
| `measurement` | object | Label and optional shared unit for a quantitative value series. |
| `metric` | string | What a usage-priced quantity measures. |
| `metrics` | array | Stats of a stats layout, or the measured rows of a benchmark. |
| `metronomes` | array | Items drawn as pyramid metronomes on one shared tempo scale, each with its supplied rate in one unit and an optional target rate. |
| `milestones` | array | Dated points of a timeline or roadmap, or the ordered milestones of a team's track. |
| `model` | string | Supplied mathematical or statistical model assumption used for a calculation; it is declared by the author, not independently verified. |
| `month` | integer | Elapsed monthly observation index from a declared start. |
| `months` | array | Supplied named Gregorian months intersecting the displayed date range. |
| `meter` | string | Declared musical measure signature. |
| `module` | integer | Supplied gear tooth module, the pitch diameter per tooth in the declared length unit. |
| `movableTask` | object | One task whose placement varies between the supplied candidate schedules. |
| `movingPulleys` | integer | Supplied count of load-attached sheaves in a declared reeving family. |
| `name` | string | Proper name of something that exists on its own. |
| `need` | string | Exact reference to a supplied user or customer need in a value chain, relationship matrix, or Wardley map. |
| `negativeCount` | integer | Whole number of known negative outcomes at one supplied observation or score. |
| `negativeLabel` | string | Supplied name of the observed negative class in a binary classification. |
| `neither` | integer | Population outside both declared sets in a coverage snapshot. |
| `netAssetValue` | number | Closing residual value held in the fund on the investor reporting basis. |
| `netIncome` | number | Net income for the declared reporting period on the same accounting basis as revenue. |
| `newest` | object | The single most recent counted unit, drawn apart from the mix and counted in the segment its `group` names. |
| `newHolder` | string | Name of the holder receiving all the new units in the declared issuance. |
| `normalStressX` | number | Supplied signed normal stress on an orthogonal x face, under the declared tensor convention. |
| `normalStressY` | number | Supplied signed normal stress on an orthogonal y face, under the declared tensor convention. |
| `next` | string | Note under the next horizon. |
| `nodes` | array | Nodes of a graph, tree, or chart. |
| `nominal` | number | Supplied nominal dimension for a part or physical slot. |
| `motif` | object | Supplied source graphic geometry whose position and extents follow the declared transformation. |
| `matches` | array | Supplied complete contest results in a declared bracket format and source slot order. |
| `matchScores` | object | The pair of supplied scores for one contest result. |
| `loserScore` | string | The losing competitor's supplied result in one contest, shown as written. |
| `moves` | array | Supplied identified candidate destinations in a declared finite board-movement model. |
| `observations` | array | A supplied series of measured values or counts at declared observation coordinates, clock times, or dates. |
| `obstacleId` | string | Exact reference to an obstacle placed in a supplied plan. |
| `obstacles` | array | Supplied identified spatial regions under the declared collision convention. |
| `note` | object | A side note beside a step. |
| `notes` | object | Explanatory notes grouped by diagram section or direction. |
| `now` | string | Note under the now horizon. |
| `observationTime` | number | Supplied instant at which a complete event model's state is shown. |
| `observation` | string | Supplied observed condition or symptom distinguished from hypotheses about it. |
| `numerator` | integer | Supplied selected unit count within an exact share; explicit null means the selected count is unknown. |
| `objective` | object | Supplied named linear quantity to maximize over the continuous feasible domain. |
| `objectives` | array | Objectives of an OKR tree, each with a title. |
| `offers` | array | Supplied comparable price and lead-time offers for the same scope. |
| `offsetMinutes` | integer | Whole minutes added to UTC to obtain the site's supplied local offset. |
| `offset` | integer | Supplied signed local-clock displacement from exact time within a declared constant-offset phase. |
| `onwardDistance` | number | Supplied shared route distance from the transfer hub to the shipment destination. |
| `openPrice` | number | Supplied opening price of one observed session. |
| `operators` | array | Operators between terms, one fewer than the terms: plus, minus, times, or divide. |
| `operations` | array | Supplied source-ordered symbolic operations with exact source consumption or output emission semantics. |
| `opportunities` | object or array | The opportunities quadrant, or supplied identified opportunities to improve a named outcome. |
| `opportunity` | string | What could improve a journey stage. |
| `optionName` | string | Exact reference to one supplied decision option. |
| `options` | array | Choices being compared. |
| `orbitals` | array | Supplied orbital energy levels, identities and occupations. |
| `obstacle` | object | Supplied spatial barrier whose interior a route cannot enter. |
| `orderCost` | number | Fixed cost of placing one replenishment order. |
| `orders` | array | Supplied named order records with exact readiness on a common clock. |
| `orientation` | string | Horizontal or vertical placement of a fixed furniture footprint on a floor plan. |
| `origins` | array | Supplied source sites, each with a shipment count and the comparison distances. |
| `outages` | array | Supplied start and end times at which identified services were unavailable. |
| `outcome` | object | Where a flow ends. |
| `outcomeLabel` | string | Supplied label for a measured result or a defined counted success. |
| `outcomes` | array | Exhaustive chance outcomes with probabilities and payoffs for declared choices. |
| `outputs` | array | Results, products or deliverables produced by a transformation. |
| `outflows` | array | Supplied amounts leaving a loop's states to outside it, each naming its state, where it goes and how much. |
| `outCount` | integer | Supplied whole number that went out of a population during one period, such as leavers or customers churned. |
| `outLabel` | string | Name of what goes out of a population each period, such as Leavers, the counterpart of `inLabel`. |
| `outlet` | object | The supplied amount leaving a linear flow after its loops, with its label and description. |
| `outputsLabel` | string | Heading over a transformation's outputs. |
| `openingBacklog` | integer or number | Supplied work awaiting service at the start of a queue model. |
| `openingLabel` | string | Name of the column showing the supplied total before the first period, such as Plan or Start. |
| `opening` | object | Supplied dimension limits for a physical slot in a linear clearance check. |
| `openingStock` | integer or number | Supplied stock quantity at the beginning of a declared inventory cycle. |
| `otherCount` | integer | Supplied whole number of everyone outside the tracked group at one level. |
| `otherLabel` | string | Name of everyone outside the tracked group, the counterpart of `trackedLabel`. |
| `owners` | array | Supplied people or teams in reading order, each holding its own count of waiting items. |
| `outside` | boolean | Whether a group sits outside the boundary. |
| `overhangDepth` | number | Supplied horizontal projection of a shade overhang beyond the wall plane. |
| `overhangHeight` | number | Supplied height of a shade overhang's leading edge above the base of the shaded opening. |
| `overlap` | object | The shared part of two sets. |
| `overlaps` | object | Labels of the pairwise overlaps. |
| `overlapLabel` | string | Heading naming the derived common intersection of supplied intervals or regions. |
| `overallLabel` | string | Heading naming the derived, rounded share of a starting total kept at the last level of a cascade, such as OEE. |
| `overdueLabel` | string | Key caption for the cells derived as past their row's target age, such as Past SLA. |
| `overrides` | array | Exact settings replacements explicitly defined on a scope. |
| `owner` | string | Person or team accountable for an item. |
| `ownerLabel` | string | Heading over the owner column. |
| `ownershipPercent` | number | Percentage ownership on the fully converted equity basis. |
| `packColumns` | integer | Number of columns of unit positions per purchased case. |
| `packRows` | integer | Number of rows of unit positions per purchased case. |
| `painPoint` | string | What hurts at a journey stage. |
| `pages` | array | Complete supplied page contents in reader order, retaining their immutable ordinals. |
| `parcels` | array | Supplied named shipping parcels with exterior dimensions and actual mass. |
| `parent` | string | `id` of a node's or group's parent. |
| `partialLabel` | string | What a partial mark means, shown as its key: a feature table's partial cell or a partly aligned element. |
| `parents` | array | Exact references to the supplied parents of children. |
| `particles` | array | Supplied external particle states in their original order. |
| `pairs` | array | Matched observations with two measured values or two two-axis positions on the same basis. |
| `participants` | array | Parties that exchange messages in a sequence diagram, each with a lifeline. |
| `partitionX` | number | Horizontal position of a removable room divider from the footprint origin. |
| `parts` | array | Parts belonging to an assembly or a measured whole, with the fields appropriate to that relationship. |
| `partId` | string | Exact reference to a supplied stock or assembly part. |
| `partLabel` | string | Name of the one part singled out in every supplied whole, such as a company's slice of each period's market. |
| `pass` | string | Label of a check's passing path. |
| `passivesLabel` | string | Translated name of a Net Promoter Score's passives, who score 7 or 8. |
| `pattern` | string | Supplied Boolean implicant, preserving fixed bits and unconstrained positions in the declared variable order. |
| `payableDays` | number | Average days from purchase to supplier payment. |
| `payer` | string | Party liable for carriage charges on a supplied shipment leg. |
| `pieces` | array | Supplied identified chess pieces occupying a complete finite board position. |
| `pitchRadius` | number | Supplied distance from a mounting-pattern center to each hole center. |
| `placements` | array | Exact positioned parts in each stock layout or nominal fit arrangement. |
| `plannedCount` | integer | Whole quantity expected under the supplied plan. |
| `plannedLabel` | string | Name of the supplied planned or current quantity, shown beside its marker, such as May plan. |
| `plannedValue` | number | Cumulative budgeted value of work scheduled by the reporting date. |
| `platformDepth` | integer | Supplied second-axis depth of a rectangular platform. |
| `players` | array | Supplied identified participants and their declared eligible positional references. |
| `people` | array | Supplied people depicted by the design. |
| `period` | string | Billing period of a price or exact reference to a declared observation period. |
| `periods` | array | Time columns. |
| `periodCount` | integer | Supplied whole number of equal periods a derived series runs for. |
| `periodLabel` | string | Heading naming what ordered periods count, such as Years in service. |
| `phases` | array | Spans on a timeline. |
| `pillars` | array | Pillars of a framework. |
| `plan` | integer | Which plan is highlighted. |
| `plates` | array | Concurrent items each kept in motion, drawn as a spinning plate whose tilt shows its supplied value. |
| `platformLength` | integer | Absolute length of the platform from the declared left origin. |
| `plans` | array | Pricing plans. |
| `plugged` | boolean | Whether a supplied loss has been stopped, drawn as a patch with no outflow. |
| `points` | array | Short supporting phrases listed under an item. |
| `pointsLabel` | string | Heading over the `points` listed under each side, such as Open items. |
| `ports` | array | Declared order of discharge destinations. |
| `positiveCount` | integer | Whole number of known positive outcomes at one supplied observation or score. |
| `positiveLabel` | string | Supplied name of the observed positive class in a binary classification. |
| `power` | number | Supplied electrical demand in kW during a load interval. |
| `powerBudget` | number | Usable electrical load budget in watts. |
| `preference` | number | Contractual liquidation preference owed to the preferred equity class before common distribution. |
| `preferred` | object | The one desired outcome, with its title and description, singled out within a range of alternatives. |
| `priceUnit` | string | Supplied common monetary unit for prices and charges. |
| `probabilities` | array | Supplied probabilities in the same order as their associated outcomes; model assumptions are declared separately and not independently verified. |
| `probability` | number | Probability of the stated outcome expressed as a percentage. |
| `probe` | object | Supplied geometric coverage position in the declared spatial coordinate frame. |
| `paths` | array | Supplied identified geometric routes preserving their exact ordered waypoint references. |
| `polarizers` | array | Supplied identified ideal polarizing filters in propagation order, with declared transmission-axis rotations. |
| `postings` | array | Supplied complete debit or credit legs referencing exact journal entries and ledger accounts. |
| `pins` | array | Supplied ordered lower-pin and driver-pin pairs in a modeled cylinder. |
| `priors` | array | Supplied identified prior probabilities for one declared binary proposition. |
| `principal` | number | Supplied amount borrowed in the declared monetary unit, from which a repayment schedule is derived. |
| `primer` | object | Supplied RNA subinterval at a daughter strand's declared five-prime end. |
| `priority` | integer | Supplied ligand precedence, with one highest and four lowest; never inferred from label text. |
| `poles` | array | The three peer concepts at the corners of a triangle framework. |
| `position` | string | Where an item sits. |
| `positionUnit` | string | Exact common unit of supplied positions and distances. |
| `prefix` | string | Currency or marker before a number. |
| `preciseWithin` | number | Supplied largest spread of a group's observations around their average that still counts as precise, in the shared unit. |
| `preferenceModel` | string | Explicit supplied resource-preference rule applied to every declared party. |
| `primaryLabel` | string | Translated name of a value chain's primary activities group, given with translated block titles. |
| `primaryActivities` | array | A value chain's primary activities in the order value flows, each with its title and supplied share. |
| `price` | number or string | Price: a number when charted, text when shown as written. |
| `process` | object | The transformation connecting its input resources to its output results. |
| `profiles` | array | Named spatial alternatives to which exact ordered geometry sections belong. |
| `progress` | number | Supplied completion percentage at a checkpoint. |
| `progressPercent` | number | Exact supplied completion at a checkpoint in percentage points, where 1 represents 1%. |
| `processLabel` | string | Heading over the central transformation. |
| `product` | string | Exact product identity for an observed purchase. |
| `products` | array | Named product runs placed in an assortment or ordered in whole cartons. |
| `project` | string | Exact project to which a cash flow belongs. |
| `projectionLabel` | string | Name of a requested projection that extends a supplied average pace into later periods. |
| `producers` | array | Nodes that send into a hub. |
| `projects` | array | Competing capital projects on a common valuation basis. |
| `promotersLabel` | string | Translated name of a Net Promoter Score's promoters, who score 9 or 10. |
| `pros` | array | Points in favor. |
| `prosLabel` | string | Heading over the points in favor. |
| `purchases` | array | Observed memberships of purchased products in baskets. |
| `quadrant` | string | Which quadrant an item is in. |
| `quadrants` | array or object | The four quadrants of a matrix. |
| `quantity` | integer | Supplied whole units consumed or allocated under a declared pricing or indivisible-allocation model. |
| `question` | string | The question a check asks. |
| `queue` | integer | Supplied whole number of items waiting before a stage of an ordered process. |
| `quote` | string | The words a speaker said, quoted exactly. |
| `quotedQuantity` | integer | Supplied whole units in the quote for a matched invoice line. |
| `quotedUnitPrice` | number | Supplied price quoted per unit on a matched invoice line. |
| `quotes` | array | Quotations, each with its speaker. |
| `rampWidth` | integer | Supplied common second-axis width of a ramp's sections. |
| `ramps` | array | Supplied amounts joining or leaving a running flow, in order, each with its label, value and direction (in or out). |
| `racks` | array | Equipment cabinets side by side, each with a name, usable height in rack units and power budget. |
| `rank` | integer | Place in a ranking. |
| `ranking` | array | Supplied ordered exact references expressing one ballot's preferences. |
| `rate` | string | Conversion rate between funnel stages, as written. |
| `ratePercent` | number | Supplied interest rate per payment period in percentage points, where 1 represents 1%. |
| `rateLabel` | string | Heading naming a derived, rounded share each stage keeps from the previous one, such as Kept from the previous stage, rounded. |
| `ratings` | array | Scores of one criterion. |
| `reachRadius` | number | Supplied planar straight-line reach from an identified facility anchor. |
| `reasons` | array | Supplied arguments supporting a shared claim, with exact identified evidence. |
| `receivableDays` | number | Average days from sale to customer collection. |
| `receivedDate` | string | Supplied calendar date of receipt, used as the start of a countdown. |
| `recordedDate` | string | Supplied date on which an event or change was recorded in a register. |
| `relevantCount` | integer | Supplied whole number of relevant items within a searched pool. |
| `recoveredCount` | integer | Returned members subsequently cleared after rework. |
| `recovery` | array | Steps after a retry check fails. |
| `records` | array | Supplied ordered identity-bearing data records carried through a deterministic transformation. |
| `recoveryPointTarget` | number | Target maximum hours of data loss exposure before a disruption. |
| `recoveryTimeTarget` | number | Target maximum hours to restore the declared service level. |
| `referencePath` | array | Exact ordered waypoints on the reference route between shared route endpoints. |
| `regions` | array | Named bounded areas within a shared spatial field used to attribute observations. |
| `relation` | string | What the link between a node and the system says. |
| `relationKinds` | array | Declared kinds of relation between items, each with a label and an optional tone, that edges reference exactly. |
| `releaseDate` | string | First calendar day of a declared version's support. |
| `remainingLabel` | string | Heading naming a derived amount still left, such as capacity left unused or work still open against a scope. |
| `sourceLabel` | string | Name of the whole that enters a flow before its streams leave it. |
| `streams` | array | Supplied amounts leaving a flow along its length, in order, each with its label, value and direction. |
| `total` | integer or number | The supplied whole amount a flow starts with, that its parts are drawn against. |
| `towers` | array | Supplied efforts counted in whole units, each drawn as one tower built as far as its actual count toward its planned count. |
| `upCount` | integer | Supplied whole number that moved up into a level from the level directly below during one period, such as promotions, the counterpart of `inCount` from outside. |
| `upLabel` | string | Name of the supplied class of streams that leave a flow upward. |
| `removed` | array | Supplied work excluded when a plan or scope is revised. |
| `reachedLabel` | string | Key caption for the parts a serial chain reaches and finds working before its first failure, such as Responding. |
| `removedLabel` | string | Heading naming work excluded from a revised plan or scope. |
| `repeatEvery` | integer | Supplied positive interval between due times of a recurring routine. |
| `repeatLabel` | string | The supplied rule for how a repeating stage repeats, such as how often or until what condition. |
| `repeatStage` | string | Exact title of the one stage of a linear process that repeats before the process moves on. |
| `required` | integer | Supplied whole number of people a period needs, compared with the `count` present in it. |
| `requirements` | array | Supplied readiness checks attached to exact stage and workstream identities. |
| `response` | string | Supplied reply to a specific objection or challenge. |
| `responseScale` | number | Spend scale parameter of an exponential response curve. |
| `restrainingForces` | array | Explicitly supplied qualitative factors holding back a proposed change. |
| `restsOn` | array | Exact names of the supplied parts directly below that a part stands on. |
| `responses` | array | Supplied integer count of answers for each score of a fixed rating scale, in score order. |
| `retained` | array | Supplied work continuing from a prior plan or scope into its revision. |
| `retention` | number | Supplied amount retained on each event before per-event coverage is applied. |
| `retentionTiers` | array | Tiers of a keep schedule in order of growing interval, each keeping a supplied whole number of copies a fixed number of days apart. |
| `retainedLabel` | string | Heading naming work continuing into a revised plan or scope. |
| `retryLabel` | string | Label of the loop-back arrow. |
| `retryTo` | string | `id` of the step a retry returns to. |
| `residual` | object | Supplied cell an entry is expected to occupy after treatment, by `row` and `column`. |
| `resources` | array | Loaded resources, each with a supplied current load and the capacity it can carry. |
| `result` | object | What an equation's terms produce. |
| `reactance` | number | Supplied signed imaginary component of an electrical load impedance. |
| `revisions` | array | Supplied successive values of one target, oldest first, each with its date and reason; the last is current. |
| `reference` | object | A supplied comparison series repeated beside every compared series, such as an overall average or plan. |
| `referenceLine` | object | A supplied comparison or threshold drawn as a labeled line; a classified chart also supplies the key labels for marks at or below and above it. |
| `rejectedCount` | integer | Count of units removed from the arriving cohort at a specified inspection gate. |
| `receiptQuantity` | integer or number | Supplied quantity received in an inventory replenishment. |
| `reorderPoint` | integer or number | Supplied stock level at or below which a replenishment order is placed in a declared inventory model. |
| `referenceResistance` | number | Supplied positive real electrical reference resistance used to normalize load impedances. |
| `radius` | integer or number | Supplied circular extent from a declared center in the common spatial unit. |
| `recipients` | array | Supplied identified recipients and relative weights under a declared allocation rule. |
| `relationships` | array | Complete supplied customer-need to technical-characteristic relationships with known strengths. |
| `resistance` | number | Supplied real component of an electrical load impedance. |
| `resizedSize` | object | Supplied target dimensions of the same source graphic under the declared resize model. |
| `returnedCount` | integer | Original cohort members sent to one round of rework. |
| `revenue` | number | Supplied recognized revenue on the stated period and currency basis. |
| `reviewDates` | array | Chronological dates when milestone forecasts were recorded. |
| `reviewMonth` | integer | Elapsed month at which an aggregate schedule is reviewed. |
| `right` | object or integer or number | The right side, or a supplied right-boundary inset in the declared coordinate unit. |
| `rightLabel` | string | Name of the second or right side of a paired comparison. |
| `rightSampleCount` | integer | Measured sample count on the right side of one paired segment. |
| `rightSuccessCount` | integer | Count of measured successes on the right side of one paired segment. |
| `rightSupport` | integer | Horizontal position of the right support relative to the platform origin. |
| `riserCount` | integer | Supplied number of vertical rises in the declared uniform straight stair flight. |
| `riserHeight` | integer or number | Supplied vertical extent of each uniform stair rise. |
| `ring` | integer | Which ring an item sits on. |
| `rings` | array | Rings around a hub, or concentric bands widening from an origin or center. |
| `riskHolder` | string | Party bearing cargo risk during a supplied movement. |
| `role` | string | Declared contextual function of a person, supplied external state or argument component. |
| `roomDepth` | integer | Supplied depth of a room's rectangular plan in its declared length unit. |
| `roomWidth` | integer | Supplied width of a room's rectangular plan in its declared length unit. |
| `rotation` | integer or number | Supplied signed rotation under an explicitly declared angle unit and orientation convention. |
| `roof` | object | The top over pillars. |
| `rootLabel` | string | Name of the hidden investment measure drawn as depth below a ground line, such as Capital invested to date. |
| `rootValue` | number | A stage's hidden investment, drawn to scale as depth below a ground line beside its visible `value`. |
| `rounds` | array | Successive passes through the same repeating stages, in order. |
| `roundLabels` | array | One heading per round of an elimination bracket, from the first round to the final. |
| `routeId` | string | Exact reference to a supplied named continuous route. |
| `routes` | array | Supplied named service or physical routes preserving their ordered sections, or alternate routes belonging to exact reliability stages. |
| `routines` | array | Named recurring activities with their supplied first due times and recurrence intervals. |
| `row` | integer or string | Cell row: a zero-based index or exact supplied row identity, as declared by the contract. |
| `rotated` | boolean | Supplied quarter-turn placement which swaps a rectangular part's two dimensions. |
| `rowAxis` | string | Label of the row axis. |
| `rows` | array | Rows of a table or grid. |
| `ruleRegions` | array | Supplied independently evaluated rectangular rule bounds on two declared numeric axes. |
| `runtimeVersion` | string | Exact supplied runtime version reference in a simultaneous compatibility combination. |
| `runtimeVersions` | array | Supplied complete labels on the runtime version axis. |
| `satellites` | array | Items around a hub. |
| `scale` | string | Whether a chart rates by levels or scores. |
| `scenarioName` | string | Exact reference to one supplied scenario. |
| `scopeId` | string | Exact reference to a scope in a setting inheritance tree. |
| `scoreMax` | integer or number | The highest possible score. |
| `seats` | integer | Actual number of chairs assigned to one table in a supplied layout. |
| `secondOnly` | integer | Exclusive population belonging only to the second set in a coverage snapshot. |
| `selectedAdapter` | string | Exact adapter version being compared across runtimes. |
| `selectedClient` | string | Exact client version being compared across runtimes. |
| `selectedId` | string | Exact identifier of the supplied record whose measured relationship is emphasized. |
| `selectedLabel` | string | Heading over the statement attached to the selected record. |
| `serviceDepth` | number | Supplied straight projection of a service zone outward from a footprint face. |
| `settingId` | string | Exact reference to one supplied setting. |
| `settings` | array | Identified settings with their supplied defaults at the root scope. |
| `settlementUnit` | string | Exact name of the domestic currency used to compare settlement costs. |
| `sharePercent` | number | Supplied percentage share of one part in a whole, where 1 represents 1%. |
| `shares` | integer | Supplied whole units of an identified holder's ownership class. |
| `sizeUnit` | string | Supplied common unit of item sizes. |
| `shelf` | string | Exact shelf label receiving a product run. |
| `shelves` | array | Ordered shelf levels in a retail planogram. |
| `sideSeats` | integer | Number of seats in each of a row’s two side blocks. |
| `slabThickness` | integer | Supplied vertical thickness of a section's drawn material. |
| `slackLabel` | string | Word for the derived time a parallel workstream could slip without moving the finish, such as Slack or Float. |
| `spend` | number | Amount spent on the common monetary basis. |
| `spotRate` | number | Supplied domestic amount per foreign unit for one spot scenario. |
| `stack` | integer | One-based lateral stack position in a stowage bay. |
| `stacks` | integer | Number of stack positions across a container bay. |
| `stops` | array | Ordered stops in a supplied travel itinerary. |
| `strands` | array | Supplied distinct continuous braid identities in initial order. |
| `sheet` | object | Supplied original planar sheet dimensions and exact common spatial unit. |
| `scores` | array | A candidate's scores. |
| `scenarios` | array | Supplied named operating conditions or alternative forecast series in their declared order. |
| `scope` | array | Supplied cumulative total to reach at the end of each period of a burn-up, which may change between periods. |
| `scopeLabel` | string | Heading naming the cumulative total a burn-up's completed work moves toward. |
| `samples` | array | Supplied identified raw numeric observations with exact group membership. |
| `sampleSize` | integer | Number of independent observations evaluated under one acceptance-sampling rule. |
| `section` | string | The section a task belongs to. |
| `sections` | array | Ordered sections within a document or physical profile, with their purpose, content, or measured geometry. |
| `setupDuration` | integer or number | Supplied duration of each setup in a declared repeated-work model. |
| `segment` | integer | Which fixed segment of a named model is highlighted. |
| `segments` | array | Slices of a donut, peer sectors of a schematic wheel, segments of an additive contribution or paired count/value mix, or the fixed population segments of an adoption curve. |
| `selectedIndex` | integer | Supplied discrete output or coverage-sample index whose calculation is highlighted. |
| `sensitivities` | array | Uncertain inputs of a one-at-a-time sensitivity analysis, each with its tested low and high settings and outcomes. |
| `series` | array | Named value sequences of a chart, one value per category. |
| `sequences` | array | Supplied identified complete symbol sequences with declared roles and source offsets. |
| `sequence` | string | Exact supplied ordered symbols of one declared sequence. |
| `shearStress` | number | Supplied signed symmetric shear-stress component under the declared orthogonal-face convention. |
| `shearHeight` | integer | Supplied common plug/shell boundary height above the declared key-support baseline. |
| `serviceId` | string | Exact reference to a supplied service. |
| `services` | array | Services depicted as cards or identified on outage lanes. |
| `sessionCount` | integer | Whole count of measured sessions entering the page at its top. |
| `sets` | array | Named sets, drawn as membership boundaries or keyed membership rows. |
| `sides` | array | The sides of a comparison. |
| `sites` | array | Supplied located sites with attributes such as measured volumes or exact working windows and UTC offsets. |
| `side` | string | Supplied chess-piece ownership in the declared board position, or the side of a paired comparison an item belongs to. |
| `slopes` | array | Accumulating stores drawn as slopes of one hillside, each with one amount added per period and its critical depth. |
| `slots` | array | Time slots down the side of a calendar grid. |
| `softLabel` | string | Heading naming the soft elements of a framework that splits its elements into hard and soft groups. |
| `solutions` | array | Supplied proposed solutions attached to exact opportunities. |
| `species` | string | Supplied supported particle identity. |
| `span` | object | A supplied sub-range of ordered periods, as the exact names of its `start` and `end`. |
| `standingPercent` | integer | Supplied whole-number percentage of an item's intact state still standing, where 100 means intact. |
| `spins` | array | Supplied conventional spin occupations of an orbital. |
| `spools` | array | Line items drawn as thread spools, each with its supplied original amount and the amount left. |
| `standard` | string | The named standard, rule or practice that holds an improvement's gain in place. |
| `stage` | string | The stage an item sits in. |
| `stages` | array | Stages of a process, cycle, funnel, or journey. |
| `stageNames` | array | Supplied translated headings for a framework's fixed stages, in stage order. |
| `stations` | array | Supplied named schematic travel stations, or exact station references in route traversal order. |
| `stackLabel` | string | What a searched pool drawn as a haystack holds, such as Card payments screened. |
| `stitchCount` | integer | Supplied number of cropped loop positions in each declared yarn course. |
| `start` | integer or number or string | Start of a range: a date as written, a numeric bound, or an integer slot index. |
| `startCount` | integer | Count of original units arriving at the first inspection gate in a closed cohort. |
| `startLabel` | string | Name of where a route begins, the counterpart of the `outcome` it reaches. |
| `stateCode` | string | Exact two-letter state key in the declared geographic atlas. |
| `startMinute` | integer | Local minute from midnight when a recurring working window opens. |
| `startPercent` | number | Starting value of a supplied boundary in percentage points, where 1 represents 1%. |
| `states` | array | Declared states in a state machine or a paired-classification cohort. |
| `stats` | array | Supporting stats. |
| `status` | string | Status text. |
| `statusLabel` | string | Heading over the status column. |
| `staves` | array | Scored factors drawn as a barrel's staves, each as tall as its score, so the shortest sets the level the barrel holds. |
| `steps` | array | Steps of a process. |
| `systems` | array | Systems, resources or responsibilities that people hold access to, each with the supplied whole number of holders. |
| `stones` | array | Supplied identified black or white stones at exact intersections of a complete finite board. |
| `strategies` | array | Proposed actions with exact references to the factors they combine. |
| `safetyStock` | integer or number | Supplied reserve quantity maintained at receipt in a declared inventory model. |
| `strengths` | object | The strengths quadrant. |
| `strings` | array | Complete ordered instrument strings with supplied stopped, open or muted states. |
| `submittedCount` | integer | Size of the original cohort entering a supplied review process. |
| `sunElevation` | number | Supplied sun angle in degrees above the horizon in the plane perpendicular to the wall. |
| `supplier` | string | Exact supplier identity shared across spend categories. |
| `supplierId` | string | Exact reference to the supplier originally assigned to a task. |
| `suppliers` | array | Supplied identified suppliers in a declared one-to-one coverage model. |
| `supportedCombinations` | array | Complete supplied allowlist of simultaneous exact version combinations. |
| `swingLength` | integer | Supplied radial reach of a hinged panel across a declared sweep. |
| `tables` | array | Tables at exact coordinates with footprints and chair counts in a declared room layout. |
| `taktSeconds` | number | Available production seconds per required unit. |
| `targetDate` | string | Supplied goal date for the independent milestone target. |
| `tariffPeriods` | array | Contiguous time intervals with exact supplied unit prices on one daily clock. |
| `thickness` | number | Supplied material thickness or radial construction depth in the declared spatial unit. |
| `threshold` | integer | Supplied numeric cutoff defining a distribution or approval boundary. |
| `timing` | object | Complete elapsed durations and their shared unit. |
| `thresholds` | array | Ordered policy boundaries supplied for classifying measured states. |
| `tiersHigh` | integer | Maximum number of vertically supported container tiers. |
| `time` | number | Observation or event time on a common explicitly declared timeline. |
| `tooCheap` | number | Share of survey respondents who consider a given price too cheap. |
| `tooExpensive` | number | Share of survey respondents who consider a given price too expensive. |
| `topHeight` | integer | Supplied top height of a vertical display. |
| `tradedUnits` | integer | Supplied volume transacted in an observed market session. |
| `transientRate` | number | Net contribution per room sold to transient demand. |
| `turns` | integer | Supplied count of complete rotations in a geometric model. |
| `variantCount` | integer | Total observed variant-arm subjects in an experiment. |
| `variantSuccesses` | integer | Observed conversions in the variant arm. |
| `versions` | array | Supplied hardware or software versions with exact support boundaries. |
| `verticalRise` | integer | Supplied vertical height gained along one ramp section. |
| `viewpoints` | array | Supplied observation positions in a sightline section. |
| `volatility` | number | Return standard deviation in percent on the same horizon. |
| `volumeDivisor` | number | Supplied parcel volume per unit of dimensional mass under a declared shipping rule. |
| `voteWeight` | integer | Whole voting weight controlled by a named approver. |
| `walkSeconds` | number | Operator travel time in seconds after the current step. |
| `warpEnds` | array | Ordered identified longitudinal yarns in a supplied local interlacement plan. |
| `watts` | number | Declared electrical planning load in watts. |
| `weftPicks` | array | Ordered identified transverse yarn passes in a supplied local interlacement plan. |
| `subcauses` | array | Contributing factors one level below a cause in a cause-and-effect analysis, each explaining why that cause occurs. |
| `subject` | object | What is being described or judged. |
| `subjectLabel` | string | Heading over the shared subject. |
| `peerLabel` | string | Name of the peer group a subject is benchmarked against. |
| `subtext` | string | Line under the diagram title. |
| `suffix` | string | Unit or magnitude after a number. |
| `support` | string | A journey stage's internal process or system supporting service delivery. |
| `supportEnd` | string | Exclusive calendar end of declared support for a version. |
| `supportLabel` | string | Translated name of a value chain's support activities group, given with translated block titles. |
| `supports` | array | Named sources one subject depends on, each with a supplied amount and whether it still holds, is at risk or is lost. |
| `supportActivities` | array | A value chain's support activities from the top of the stack down, each with its title and supplied share. |
| `symbols` | array | Exact supplied literal-token or opaque nonterminal-reference definitions of a token grammar. |
| `targetLabel` | string | Name of the supplied target or plan values, such as beside a gauge's target or over a plan column. |
| `targetLevel` | string | Exact name of the supplied level an item aims for. |
| `targetPeriod` | string | Exact supplied category by which the work is due, marked across a chart. |
| `system` | object | The system a context diagram is about. |
| `target` | integer or number | Supplied reference quantity for a measured value. |
| `targetPercent` | number | Supplied target percentage of a time window, where 99.9 means 99.9%; what is left below 100 is the allowance. |
| `tieBreak` | string | Explicit policy for precedence between exactly equal derived allocation remainders. |
| `teeth` | integer | Supplied actual tooth count of a gear. |
| `tags` | array | Tag pills on an item. |
| `takeaways` | array | Numbered takeaways. |
| `tasks` | array | Tasks of a checklist, matrix, or schedule, or named workstreams with supplied finish-time estimates. |
| `terms` | array | Parts of a supplied expression or equation, in source reading order. |
| `text` | string | Text of a cell or note. |
| `thought` | string | What the person thinks at a journey stage. |
| `threats` | object | The threats quadrant. |
| `tier` | integer | Which tier is highlighted. |
| `tierName` | string | Name of the supplied lineup tier an offer belongs to. |
| `timeUnit` | string | Named common time unit for quantities in a temporal model. |
| `timeToPlateau` | string | Supplied time until an entry reaches mainstream productivity, from a fixed scale. |
| `timeToPlateauLabel` | string | Supplied translated heading of the time-to-plateau key, given with translated stage names. |
| `timeReference` | string | Supplied common time-coordinate reference for measured events or observation spans. |
| `timeRange` | object | Supplied time interval selected within a declared common time axis; start and end use that axis's numeric coordinates or exact calendar dates. |
| `timers` | array | Supplied timer intervals attached to exact message references. |
| `tiers` | array | Pricing tiers. |
| `tiles` | array | Area-proportional parts of a treemap, each naming its group. |
| `title` | string | Heading of a card, block, or the whole diagram. |
| `to` | string | Exact identifier of the target record for a relation or declared operation. |
| `todayDoor` | integer | One-based number of the countdown slot for the current day. |
| `toCardinality` | string | How many of the `to` entity take part in a relationship. |
| `tone` | string | Semantic color of an item. |
| `topLeft` | string | Label of the top-left quadrant. |
| `topRight` | string | Label of the top-right quadrant. |
| `tools` | array | Capabilities drawn as the tools of one multitool, each opened to its supplied adoption. |
| `topic` | string | The central topic of a mind map. |
| `topic` | string | The channel a producer publishes to or a consumer reads from, shown on its link. |
| `totalCount` | integer | Supplied whole number of items in a searched pool. |
| `totalLabel` | string | Label of a derived total. |
| `touchpoints` | array | Where the person meets the product at a journey stage. |
| `tracks` | array | Parallel tracks of steps. |
| `trackedCount` | integer | Supplied whole number of the tracked group at one level. |
| `trackedLabel` | string | Name of the group whose share is followed across levels. |
| `traits` | array | Traits listed for a side. |
| `turn` | string | Supplied side to move in the declared finite board position. |
| `turnLabel` | string | Heading naming the supplied `turn`, the side whose clock or move is running now, such as Their move. |
| `transitions` | array | Moves between states, each from one exact state id to another, with counts for a matched cohort. |
| `unalignedLabel` | string | What an unaligned (misaligned) mark means, shown as its key, such as Misaligned in the request's language. |
| `unavailable` | integer | Supplied whole units of a member's `capacity` that cannot be used in the period, such as leave days. |
| `unavailableLabel` | string | Heading naming the units of capacity that cannot be used, such as Leave. |
| `uncapturedLabel` | string | Caption for counted observations below the lowest supplied price or threshold, which no tier captures, such as Priced out. |
| `unknownLabel` | string | Display label for unavailable or unspecified observations, distinct from known zero. |
| `unions` | array | Supplied parent partnerships with their exact child memberships. |
| `unit` | string | Unit of the values. |
| `uniformLoad` | number | Supplied positive magnitude of a load acting uniformly over a modeled span. |
| `unitDuration` | integer or number | Supplied processing duration per whole unit in a declared work model. |
| `unitValue` | number | Supplied amount one counted unit mark (a chip, token or block) stands for, in the same prefix and magnitude as the values it divides exactly. |
| `utilizationLabel` | string | Heading of a derived, rounded share of a supplied capacity that is in use or online, such as Running, rounded. |
| `unitPrice` | integer or number | Supplied nonnegative monetary amount charged per unit within a usage band or a linear cost model. |
| `variableCost` | integer | Supplied nonnegative variable cost per unit in whole monetary subunits for a declared cost model. |
| `value` | integer or number or string | The quantity: a number or whole-unit count when drawn to scale, text when shown as written. |
| `viewportHeight` | integer | Supplied initial viewport height in pixels above the page fold. |
| `valueLabel` | string | Heading over the values, such as what a bubble's size shows or the actual span of a forecast. |
| `values` | array | One value per column, option, category or indexed sample. |
| `variables` | array | Ordered supplied Boolean input definitions. |
| `verdict` | string | The conclusion of a judgment. |
| `vertices` | array | Supplied ordered planar polygon corners in the declared coordinate frame. |
| `via` | string | How a request reaches a hop from the one before it: a protocol or a time, shown on its link. |
| `vitalStatus` | string | Supplied living or deceased status of a person, independent of unknown dates. |
| `wait` | integer or number | Supplied waiting time between the previous activity's end and this one's start, in the activities' common unit. |
| `wholeLabel` | string | Heading naming a supplied whole amount drawn against something smaller, such as All data sources. |
| `weakPeriod` | string | Exact name of the supplied period whose added layer is fragile, marked inside an accumulation. |
| `weaknesses` | object | The weaknesses quadrant. |
| `weight` | integer | Supplied whole-number percentage share of a criterion in a weighted total. |
| `weights` | array | Named amounts placed at supplied positions on a two-axis plane, each pulling a derived weighted centre in proportion to its amount. |
| `weekdays` | array | Seven supplied weekday display names in Monday-to-Sunday order. |
| `weekdayIndex` | integer | Index zero through six in the declared Monday-to-Sunday sequence. |
| `words` | array | Exact supplied word occurrences in source order; declared grammatical roles and attachment references are present only when the model uses them. |
| `winner` | string | Exact competitor reference for a supplied contest result. |
| `winnerScore` | string | The winner's supplied result in one contest, shown as written. |
| `workingDaysDue` | integer | Supplied number of eligible days to count after receipt. |
| `workingWeekdays` | array | Supplied ordinal weekdays on which a calendar normally counts work. |
| `workstreamId` | string | Exact reference to a supplied workstream. |
| `x` | integer or number or string | Position or displacement component on the horizontal axis: a named level, or a number when drawn to scale. |
| `voltage` | integer or number | Supplied electric potential difference in declared volts. |
| `width` | integer or number | Supplied horizontal extent of a spatial shape or rendered line box in its declared coordinate unit. |
| `workstreams` | array | Identified parallel efforts with a supplied schedule through ordered locations. |
| `xLower` | integer | Supplied lower horizontal bound of a two-axis rule region. |
| `xUpper` | integer | Supplied upper horizontal bound of a two-axis rule region. |
| `yearIndex` | integer | One-based elapsed year from the investment date. |
| `yLower` | integer | Supplied lower vertical bound of a two-axis rule region. |
| `yUpper` | integer | Supplied upper vertical bound of a two-axis rule region. |
| `zIndex` | integer | Supplied non-auto integer CSS stack level within a positioned box's parent stacking context. |
| `treadDepth` | integer or number | Supplied horizontal going of each individual tread in the declared stair flight. |
| `top` | integer or number | Supplied inset from the upper source boundary in the declared coordinate unit. |
| `waypoints` | array | Supplied identified spatial coordinates, or ordered exact references to those coordinates under the declared route contract. |
| `xAxis` | object | The horizontal axis. |
| `xReversed` | boolean | The horizontal axis increases to the left, as in the classic growth-share matrix; the data and its meaning stay the same. |
| `xSplit` | number | Where a dividing line crosses the horizontal axis, in the axis's own numbers. |
| `y` | integer or number or string | Position or displacement component on the vertical axis: a named level, or a number when drawn to scale. |
| `yAxis` | object | The vertical axis. |
| `zones` | array | Supplied named ranges shaded across a numeric scale. |
| `zone` | object | The one supplied right range of a numeric scale, neither too low nor too high: its label and `start` and `end` bounds. |
| `ySplit` | number | Where a dividing line crosses the vertical axis, in the axis's own numbers. |
| `lowerQuartile` | number | Supplied 25th percentile of a distribution. |
| `median` | number | Supplied middle value of a distribution. |
| `upperQuartile` | number | Supplied 75th percentile of a distribution. |
| `upperMultiple` | number | Supplied highest value of an estimate range at a milestone, as a multiple of the final or reference value. |
| `lowerMultiple` | number | Supplied lowest value of an estimate range at a milestone, as a multiple of the final or reference value. |
| `estimateMultiple` | number | Supplied estimate made at a milestone, as a multiple of the final or reference value. |
| `conditions` | array | Ordered boolean condition names. |
| `rules` | array | Non-overlapping decision cases with tests and a supplied action. |
| `tests` | array | One yes/no/any requirement per ordered boolean condition. |
| `sources` | array | Ordered names of measured flow origins. |
| `destinations` | array | Ordered names of measured flow destinations. |
| `year` | string | The year of an entry. |
| `roles` | array | Named responsibility roles in a RACI matrix. |
| `assignments` | array | Supplied responsibility letters in declared role order, or supplied Boolean outputs assigned to exact input-bit combinations. |
| `operator` | string | One supplied operation: a boolean gate, or how a driver tree node combines its drivers (times, plus, minus, divide; none for a leaf). |
| `outputLabel` | string | Name of a boolean gate's calculated output. |
| `axes` | array | Ordered numeric dimensions with their supplied scales. |
| `driving` | array | Supplied forces supporting a stated change. |
| `restraining` | array | Supplied forces opposing a stated change. |
| `drivingLabel` | string | Heading naming the side of forces supporting a stated change. |
| `restrainingLabel` | string | Heading naming the side of forces opposing a stated change. |
| `strength` | integer | Supplied whole-number strength of a force or relation on a declared ordinal scale. |
| `strengthLevels` | array | Supplied names of the ordinal strengths, weakest first. |
| `placed` | boolean | Whether a supplied part of a whole is in place rather than missing. |
| `placedLabel` | string | Name of the state of parts that are in place, shown in the key. |
| `missingLabel` | string | Name of the state of parts that are missing, shown in the key. |
| `placedCount` | integer | Supplied whole number of a group's items that are in place. |
| `missingCount` | integer | Supplied whole number of a group's items still missing. |
| `missed` | integer | Supplied whole number of a group's items left behind at a cut-off. |
| `missedLabel` | string | Name of the state of items left behind at a cut-off, such as Missed the boat. |
| `shipped` | integer | Supplied whole number of a group's items that made a cut-off. |
| `shippedLabel` | string | Name of the state of items that made a cut-off, such as In the release. |
| `doneLabel` | string | Name of the state of steps that are done, shown in the key. |
| `pendingLabel` | string | Name of the state of steps still open, shown in the key. |
| `currentMember` | string | Exact name of the supplied member whose turn in a rotation it is now. |
| `availableLabel` | string | Name of the state of members available to take their turn, shown in the key. |
| `awayLabel` | string | Name of the state of members away from their turn, shown in the key. |
| `threat` | string | The supplied hazard that sets out against a series of defences. |
| `loss` | string | The supplied harm that results once a hazard passes every defence. |
| `lostLabel` | string | Heading naming the units a funnel drops between stages, collected in one place, such as Filtered out or Not hired. |
| `lossAmount` | number | Supplied monetary or comparable loss associated with a single event. |
| `hazard` | object | The supplied source of potential harm in a bow-tie analysis. |
| `topEvent` | object | The supplied loss of control over a hazard, distinct from its eventual consequences. |
| `consequences` | array | Supplied potential outcomes of a loss-of-control event. |
| `barriers` | array | Supplied prevention or recovery controls assigned to exact causal or consequence paths. |
| `path` | string | Exact identifier of the causal or consequence path a barrier belongs to. |
| `times` | array | Strictly increasing supplied time boundaries; adjacent boundaries delimit each signal observation interval. |
| `trajectories` | array | Supplied complete cohort paths through every named stage, retaining exact node membership and count across the whole path. |
| `vectors` | array | Supplied named signed Cartesian components of one common quantity, drawn with one Euclidean scale. |
| `flows` | array | Supplied material transfers between accumulation stocks and explicit model boundaries, each identified by its rate valve. |
| `polarity` | string | Supplied positive or negative causal influence: the target changes in the same or opposite direction when the source changes, with other influences held fixed. |
| `windowSize` | integer | Supplied count of consecutive observations in a trailing calculation. |
| `window` | string | Shared supplied observation scope or time window for measured peer exchanges. |
| `windowDays` | integer | Supplied whole length in days of the time window a target or allowance applies to. |
| `terminals` | array | Supplied named electrical endpoints of a resistor network. |
| `triangles` | array | Supplied triangular mesh memberships, each containing three exact node references. |
| `resistors` | array | Supplied identified positive resistance components and their declared supported network roles. |
| `focalLength` | integer or number | Supplied focal or projection-plane distance in a declared ideal optical model and common spatial unit. |
| `objectDistance` | number | Supplied object distance from the optical plane of an ideal thin lens. |
| `objectHeight` | number | Supplied object height above the optical axis in the lens model's common spatial unit. |
| `exons` | array | Supplied genomic exon intervals, or a transcript's exact ordered references to those intervals. |
| `transcripts` | array | Supplied complete isoforms with exact ordered exon membership. |
| `strand` | string | Supplied genomic transcription direction, plus or minus, within an explicitly declared coordinate convention. |

| `pressure` | integer or number | Supplied thermodynamic state pressure. |
| `pressureUnit` | string | Exact declared state pressure unit. |
| `volume` | integer or number | Supplied physical volume. |
| `volumeUnit` | string | Exact declared physical volume unit. |
| `compressionRatio` | integer or number | Supplied initial-to-final gas-volume ratio during compression. |
| `heatPressureRatio` | integer or number | Supplied pressure ratio across a declared constant-volume heat addition. |
| `policies` | array | Supplied alternative process-policy fragments. |
| `activity` | object | Supplied single active task. |
| `completion` | object | Supplied normal follow-on task. |
| `handler` | object | Supplied conditional event-handling task. |
| `cancelActivity` | boolean | Whether a declared attached event terminates its activity. |
| `pallet` | object | Supplied rectangular usable support footprint. |
| `cartons` | array | Supplied identified single-layer rectangular packages with original dimensions, planar placement and orientation. |
| `parameter` | number | Supplied dimensionless parameter of a declared curve construction. |
| `samplingRate` | integer or number | Supplied uniform sample count per unit time. |
| `frequency` | integer or number | Supplied cycle count per unit time. |
| `signals` | array | Supplied identified analytic signal models. |

| `density` | integer or number | Supplied mass per volume of a declared homogeneous material. |
| `densityUnit` | string | Exact declared mass-per-volume unit. |
| `baseline` | integer or number | Supplied separation between camera optical centers in a declared stereo model. |
| `backlog` | object | Supplied stage where items wait before a constraint: its label and the whole number of items waiting. |
| `constraint` | object | Supplied constraint a queue passes through: its label and its capacity per declared time unit. |
| `passed` | object | Supplied stage items reach after a constraint: its label and the whole number that have passed through. |
| `closed` | boolean | Whether a supplied channel passes nothing now, so it has no rate. |
| `tubes` | array | Vessels of one rack, each filled to its supplied value against its own target. |
| `concluded` | boolean | Whether a supplied trial or programme has ended rather than still running. |
| `concludedLabel` | string | Name of the concluded state in the request's terms, given when any item is concluded. |
| `controls` | array | Named safeguards that hold up one subject, each with whether it is intact or cut. |

## Options

| Name | Type | Meaning |
| --- | --- | --- |
| `accent` | color | The one accent; the theme fills it. |
| `accents` | colors | One accent per side or series; the theme fills them. |
| `alignment` | choice | Shared: text alignment. |
| `avatarShape` | choice | Shared: avatar shape. |
| `borderWeight` | choice | Shared: card border weight. |
| `cardFill` | choice | Shared: card fill. |
| `cardShape` | choice | Shared: card corner radius. |
| `colors` | choice | Shared: one accent or a color per item. |
| `columns` | number | Shared: grid column count. |
| `finish` | choice | Shared: material. |
| `iconPaint` | choice | Shared: icon fill. |
| `iconShape` | choice | Shared: icon badge shape. |
| `iconShell` | boolean | Shared: white carrier around the icon badge. |
| `iconSize` | choice | Shared: icon badge size. |
| `lineStyle` | choice | Shared: connector dash. |
| `lineWeight` | choice | Shared: line weight. |
| `markerKind` | choice | Shared: milestone marker. |
| `markerSize` | choice | Shared: milestone marker size. |
| `palette` | colors | Shared: style palette. |
| `shadow` | choice | Shared: card shadow. |
| `spacing` | choice | Shared: spacing. |
| `totals` | boolean | Whether derived totals are shown. |
| `typography` | choice | Shared: type scale. |
